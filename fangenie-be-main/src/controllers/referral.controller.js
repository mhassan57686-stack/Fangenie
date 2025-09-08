const ReferralLink = require("../models/ReferralLink");
const { nanoid } = require("nanoid");
const config = require("@config");
const QRCode = require("qrcode");
const { sendReferralEmail } = require("../utils/email");
const Event = require("../models/Event");
const ReferralCommission = require("@/models/ReferralCommission");
const Wallet = require("@/models/Wallet");
const TransferLogs = require("../models/TransferLogs");
const { default: mongoose } = require("mongoose");
const { generateEventUrl } = require("../utils/url");

// Generate a unique referral code for an event
exports.generateReferralLink = async (req, res) => {
  try {
    const { eventId } = req.body;
    const userId = req.user.id;
    const event = await Event.findById(eventId).populate("venueId", "name");
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    // Check if user already has a referral link for this event
    let existingLink = await ReferralLink.findOne({ userId, eventId });

    if (existingLink) {
      return res.status(200).json({
        success: true,
        message: "Referral link already exists",
        data: existingLink,
      });
    }
    // Generate unique referral code
    const referralCode = nanoid(8); // 8 character unique code
    const link = `${config.FRONTEND_URL}${generateEventUrl(
      event.venueId.name,
      event.name,
      event.slug
    )}?ref=${referralCode}`;

    const qrCode = await QRCode.toDataURL(link);
    // Create new referral link
    const referralLink = await ReferralLink.create({
      userId,
      eventId,
      referralCode,
      link,
      qrCode,
    });

    res.status(201).json({
      success: true,
      message: "Referral link generated successfully",
      data: referralLink,
    });
  } catch (error) {
    console.error("Error generating referral link:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate referral link",
      error: error.message,
    });
  }
};

// Get all referral links for a user
exports.getUserReferralLinks = async (req, res) => {
  try {
    const userId = req.user.id;
    const referralLinks = await ReferralLink.find({ userId })
      .populate("eventId", "name date")
      .sort("-createdAt");

    res.status(200).json({
      success: true,
      data: referralLinks,
    });
  } catch (error) {
    console.error("Error fetching referral links:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch referral links",
      error: error.message,
    });
  }
};

// Get referral link for specific event
exports.getEventReferralLink = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    const referralLink = await ReferralLink.findOne({
      userId,
      eventId,
    }).populate("eventId", "name date");

    if (!referralLink) {
      return res.status(404).json({
        success: false,
        message: "No referral link found for this event",
      });
    }

    res.status(200).json({
      success: true,
      data: referralLink,
    });
  } catch (error) {
    console.error("Error fetching event referral link:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch referral link",
      error: error.message,
    });
  }
};

// Send referral link via email
exports.sendReferralEmail = async (req, res) => {
  try {
    const { eventId, email } = req.body;
    const userId = req.user.id;

    // Validate email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // Get referral link
    const referralLink = await ReferralLink.findOne({ userId, eventId });
    if (!referralLink) {
      return res.status(404).json({
        success: false,
        message: "No referral link found for this event",
      });
    }

    // Get event details
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Send email
    await sendReferralEmail(
      email,
      event,
      referralLink.link,
      referralLink.qrCode
    );

    res.status(200).json({
      success: true,
      message: "Referral email sent successfully",
    });
  } catch (error) {
    console.error("Error sending referral email:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send referral email",
      error: error.message,
    });
  }
};

exports.getUserCommissions = async (req, res) => {
  try {
    const userId = req.user.id;
    const referralCommissions = await ReferralCommission.find({
      referrerId: userId,
    })
      .populate({
        path: "eventId",
        select: "name commissionRate venueId",
        populate: {
          path: "venueId",
          select: "name",
        },
      })
      .populate({
        path: "bookingId",
        select: "selectedSeats",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      commissions: referralCommissions,
    });
  } catch (error) {
    console.error("Error fetching referral commissions:", error);
    return res.status(500).json({ error: "Failed to fetch commissions" });
  }
};

exports.getUserWallet = async (req, res) => {
  const userId = req.user.id;
  const wallet = await Wallet.findOne({ userId }).select("referralBalance");
  if (!wallet) {
    return res.status(404).json({
      success: false,
      message: "Wallet not found",
    });
  }
  return res.status(200).json({
    success: true,
    referralBalance: wallet.referralBalance,
  });
};

exports.getUserWithdrawalLogs = async (req, res) => {
  try {
    const userId = req.user.id;

    const wallet = await Wallet.findOne({ userId }).select("_id");
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }
    const withdrawalLogs = await TransferLogs.find({ walletId: wallet._id })
      .select("payoutItemStatus amount email createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      withdrawalLogs,
    });
  } catch (error) {
    console.error("Error fetching withdrawal logs:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch withdrawal logs",
    });
  }
};

// Helper function to convert JSON to CSV
const convertToCSV = (data, fields) => {
  const header = fields.join(",");
  const rows = data.map((item) =>
    fields
      .map((field) => {
        let value = field.split(".").reduce((obj, key) => obj?.[key], item);
        // Handle null/undefined values
        if (value === null || value === undefined) value = "";
        // Escape commas and quotes in CSV
        if (
          typeof value === "string" &&
          (value.includes(",") || value.includes('"'))
        ) {
          value = `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      })
      .join(",")
  );
  return [header, ...rows].join("\n");
};

exports.getAffiliateCommissionsReportCSV = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "User ID missing from request" });
    }

    const commissionsReport = await ReferralCommission.aggregate([
      {
        $match: {
          referrerId: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      { $unwind: "$event" },
      {
        $lookup: {
          from: "users",
          localField: "referredUserEmail",
          foreignField: "email",
          as: "referredUser",
        },
      },
      {
        $project: {
          // date: { $dateToString: { format: "%Y-%m-%d", date: "$event.date" } },
          event: "$event.name",
          totalPaidAmount: { $round: ["$totalPaidAmount", 2] },
          commissionEarned: { $round: ["$commissionEarned", 2] },
          dateTime: { $dateToString: { date: "$createdAt" } },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    const fields = [
      "event",
      // "date",
      "totalPaidAmount",
      "commissionEarned",
      "dateTime",
    ];

    const csv = convertToCSV(commissionsReport, fields);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="affiliate-commissions-report-${
        new Date().toISOString().split("T")[0]
      }.csv"`
    );
    res.status(200).send(csv);
  } catch (error) {
    console.error("Error generating affiliate commissions report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 2. Withdrawal Logs Report CSV
exports.getWithdrawalLogsReportCSV = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's wallet
    const wallet = await Wallet.findOne({ userId }).select("_id");
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    const withdrawalLogsReport = await TransferLogs.aggregate([
      {
        $match: {
          walletId: wallet._id,
        },
      },
      {
        $project: {
          email: 1,
          amount: { $round: ["$amount", 2] },
          payoutItemStatus: 1,
          withdrawalDate: "$createdAt",
          processedAt: "$updatedAt",
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    const fields = [
      "email",
      "amount",
      "payoutItemStatus",
      "withdrawalDate",
      "processedAt",
    ];

    const csv = convertToCSV(withdrawalLogsReport, fields);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="withdrawal-logs-report-${
        new Date().toISOString().split("T")[0]
      }.csv"`
    );
    res.status(200).send(csv);
  } catch (error) {
    console.error("Error generating withdrawal logs report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
