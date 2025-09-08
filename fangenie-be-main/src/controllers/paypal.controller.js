const axios = require("axios");
const qs = require("querystring");
const ReferralCommission = require("../models/ReferralCommission");
const config = require("../config");
const Wallet = require("../models/Wallet");
const TransferLogs = require("../models/TransferLogs");

let paypalToken = {
  token: null,
  expiresAt: 0,
};

async function getPaypalAccessToken() {
  const now = Date.now();
  if (paypalToken.token && now < paypalToken.expiresAt) {
    return paypalToken.token;
  }
  const auth = Buffer.from(
    `${config.PAYPAL_CLIENT_ID}:${config.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  try {
    const response = await axios.post(
      `${config.PAYPAL_BASE_URL}/v1/oauth2/token`,
      qs.stringify({ grant_type: "client_credentials" }),
      {
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );
    paypalToken.token = response.data.access_token;
    paypalToken.expiresAt = now + (response.data.expires_in - 60) * 1000; // 60s buffer
    return paypalToken.token;
  } catch (error) {
    console.log("Error while generating access token", error);
  }
}

// Withdraw (payout) endpoint
exports.withdraw = async (req, res) => {
  const userId = req.user.id;
  const { paypalEmail, withdrawAmount } = req.body;

  try {
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      return res.status(404).json({
        status: "error",
        message: "Wallet not found",
      });
    }
    if (wallet.referralBalance < withdrawAmount) {
      return res.status(400).json({
        status: "error",
        message: "Insufficient balance",
      });
    }
    //MINUS THE AMOUNT IN BATCH CREATION WEBHOOK
    const accessToken = await getPaypalAccessToken();
    console.log("accessToken", accessToken);
    const response = await axios.post(
      `${config.PAYPAL_BASE_URL}/v1/payments/payouts`,
      {
        sender_batch_header: {
          sender_batch_id: `${wallet._id}_${Date.now()}`,
          email_subject: "You have a payout!",
          email_message:
            "You have received a payout! Thanks for using our service!",
        },
        items: [
          {
            recipient_type: "EMAIL",
            amount: {
              value: withdrawAmount,
              currency: "USD",
            },
            receiver: paypalEmail,
            recipient_wallet: "PAYPAL",
            sender_item_id: `${wallet._id}`,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );
    console.log("response", response);
    if (response.status === 201) {
      await Wallet.findOneAndUpdate(
        { _id: wallet._id },
        {
          $inc: {
            referralBalance: -withdrawAmount,
            pendingReferralBalance: withdrawAmount,
          },
        }
      );

      await TransferLogs.create({
        walletId: wallet._id,
        senderBatchId: response.data.batch_header.sender_batch_header.sender_batch_id,
        email: paypalEmail,
        amount: withdrawAmount,
        currency: "USD",
        payoutBatchStatus: "REQUESTED",
      });

    }
    res.status(201).json({
      status: true,
      message: "Withdrawl request submitted successfully",
      response: response.data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

const verifyPaypalSignature = async ({
  transmissionId,
  transmissionTime,
  certUrl,
  authAlgo,
  transmissionSig,
  webhookId,
  webhookEvent,
}) => {
  const accessToken = await getPaypalAccessToken();

  try {
    const res = await axios.post(
      `${config.PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`,
      {
        transmission_id: transmissionId,
        transmission_time: transmissionTime,
        cert_url: certUrl,
        auth_algo: authAlgo,
        transmission_sig: transmissionSig,
        webhook_id: webhookId,
        webhook_event: JSON.parse(webhookEvent),
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );
    return res.data.verification_status === "SUCCESS";
  } catch (error) {
    console.log("Error verifying webhook signature", error);
  }
};

// Webhook handler (/api/v1/paypal/webhook)
exports.handlePaypalWebhook = async (req, res) => {
  try {
    const webhookId = config.PAYPAL_WEBHOOK_ID;
    const rawBody = req.body.toString("utf8");
    const headers = req.headers;

    const isValid = await verifyPaypalSignature({
      transmissionId: headers["paypal-transmission-id"],
      transmissionTime: headers["paypal-transmission-time"],
      certUrl: headers["paypal-cert-url"],
      authAlgo: headers["paypal-auth-algo"],
      transmissionSig: headers["paypal-transmission-sig"],
      webhookId,
      webhookEvent: rawBody,
    });

    if (!isValid) {
      console.warn("Invalid PayPal webhook signature");
      return res.status(400).jspn({
        status: "error",
        message: "Invalid signature",
      });
    }

    const event = JSON.parse(rawBody);

    // batch processing , item success , batch success (if registered)
    // batch processing , item unclaimed , batch success (if not registered)
    // Handle different payout events
    switch (event.event_type) {
      case "PAYMENT.PAYOUTSBATCH.PROCESSING":
        console.log("PAYMENT.PAYOUTSBATCH.PROCESSING", event);
        await handlePayoutBatchProcessing(event);
        break;

      case "PAYMENT.PAYOUTS-ITEM.SUCCEEDED":
        console.log("PAYMENT.PAYOUTS-ITEM.SUCCEEDED", event);
        await handlePayoutItemSucceeded(event);
        break;

      case "PAYMENT.PAYOUTS-ITEM.FAILED":
        console.log("PAYMENT.PAYOUTS-ITEM.FAILED", event);
        await handlePayoutItemFailed(event);
        break;

      case "PAYMENT.PAYOUTS-ITEM.UNCLAIMED":
        console.log("PAYMENT.PAYOUTS-ITEM.UNCLAIMED", event);
        await handlePayoutItemUnclaimed(event);
        break;

      case "PAYMENT.PAYOUTSBATCH.SUCCESS":
        console.log("PAYMENT.PAYOUTSBATCH.SUCCESS", event);
        await handlePayoutBatchSuccess(event);
        break;

      default:
        console.log(`Unhandled webhook event: ${event.event_type}`);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error("PayPal webhook error:", error);
    // Still respond with 200 to prevent PayPal retries for application errors
    res.status(200).json({
      received: true,
      error: "Processing error logged",
    });
  }
};

const handlePayoutBatchProcessing = async (event) => {
  try {
    const resource = event.resource;
    const eventType = event.event_type;
    const senderBatchId = resource.batch_header.sender_batch_header.sender_batch_id;

    await TransferLogs.findOneAndUpdate(
      { senderBatchId },
      {
        payoutBatchStatus: "PROCESSING",
        payoutBatchId: resource.batch_header.payout_batch_id,
        $push: { events: { type: eventType, raw: resource } },
      },
    );
  } catch (error) {
    console.error("Error in handlePayoutBatchProcessing:", error);
  }
};

const handlePayoutBatchSuccess = async (event) => {
  try {
    const resource = event.resource;
    const eventType = event.event_type;

    const senderBatchId =
      resource.batch_header.sender_batch_header.sender_batch_id;

    await TransferLogs.findOneAndUpdate(
      { senderBatchId },
      {
        payoutBatchStatus: "SUCCESS",
        $push: { events: { type: eventType, raw: resource } },
      },
    );
  } catch (error) {
    console.error("Error in handlePayoutBatchSuccess:", error);
  }
};

const handlePayoutItemSucceeded = async (event) => {
  try {
    const resource = event.resource;
    const eventType = event.event_type;
    const senderBatchId = resource.sender_batch_id;
    const amount = resource.payout_item.amount.value;

    const walletId = senderBatchId.split("_")[0];
    await Wallet.findOneAndUpdate(
      { _id: walletId },
      {
        $inc: {
          pendingReferralBalance: -amount,
        },
      }
    );
    await TransferLogs.findOneAndUpdate(
      { senderBatchId },
      {
        payoutItemStatus: "SUCCEEDED",
        payoutItemId: resource.payout_item_id,
        $push: { events: { type: eventType, raw: resource } },
      },
    );
  } catch (error) {
    console.error("Error in handlePayoutItemSuccess:", error);
  }
};

const handlePayoutItemFailed = async (event) => {
  try {
    const resource = event.resource;
    const senderItemId = resource.sender_item_id; // Format: item_<userId>_<walletId>
    const amount = parseFloat(resource.amount.value);

    const walletId = senderItemId.replace("item_", "");

    await Wallet.findOneAndUpdate(
      { _id: walletId },
      {
        $inc: {
          referralBalance: amount,
          pendingReferralBalance: -amount,
        },
      }
    );

    await TransferLogs.findOneAndUpdate(
      { senderBatchId },
      {
        payoutItemStatus: "FAILED",
        payoutItemId: resource.payout_item_id,
        $push: { events: { type: eventType, raw: resource } },
      },
      { upsert: true }
    );
  } catch (error) {
    console.error("Error in handlePayoutItemFailed:", error);
  }
};

const handlePayoutItemUnclaimed = async (event) => {
  try {
    const resource = event.resource;
    const eventType = event.event_type;

    const senderBatchId = resource.sender_batch_id;

    await TransferLogs.findOneAndUpdate(
      { senderBatchId },
      {
        payoutItemStatus: "UNCLAIMED",
        payoutItemId: resource.payout_item_id,
        $push: { events: { type: eventType, raw: resource } },
      },
      { upsert: true }
    );

    // No wallet balance update yet, wait until refund?
  } catch (error) {
    console.error("Error in handlePayoutItemUnclaimed:", error);
  }
};

