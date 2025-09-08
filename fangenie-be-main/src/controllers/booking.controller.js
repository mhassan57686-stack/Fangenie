const Booking = require("@/models/Booking");
const Event = require("@/models/Event");
const Transaction = require("@/models/Transaction");
const { sendTicketEmail } = require("@/utils/email");
const redisService = require("@/services/redis.service");
const dotenv = require("dotenv");
dotenv.config();
const Stripe = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const PDFGenerator = require("@/utils/pdfGenerator");
const fs = require("fs");
const User = require("@/models/User");
const DiscountCode = require("@/models/DiscountCode");
const Wallet = require("@/models/Wallet");
const RefundRequest = require("@/models/RefundRequest");
const ReferralLink = require("@/models/ReferralLink");
const ReferralCommission = require("@/models/ReferralCommission");
const notificationService = require("@/services/notification.service");
const { generateSlug } = require("@/utils/url");
const config = require("@/config");

exports.getBookingById = async (req, res) => {
  const { bookingId } = req.params;
  try {
    const booking = await Booking.findById(bookingId).populate({
      path: "eventId",
      populate: {
        path: "venueId",
        select: "name",
      },
    });

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    } else {
      return res.status(200).json({
        status: "success",
        booking: {
          ...booking._doc,
          fees: booking.eventId.fees,
          taxes: booking.eventId.taxes,
        },
      });
    }
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getBookingBySlug = async (req, res) => {
  const { slug } = req.params;
  try {
    const booking = await Booking.findOne({ slug }).populate({
      path: "eventId",
      populate: {
        path: "venueId",
        select: "name",
      },
    });

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    } else {
      return res.status(200).json({
        status: "success",
        booking: {
          ...booking._doc,
          fees: booking.eventId.fees,
          taxes: booking.eventId.taxes,
        },
      });
    }
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.createCheckoutSession = async (req, res) => {
  const { bookingId } = req.params;
  const { discountId, feesData, walletAmount, referralCode, taxesData } = req.body;

  try {
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found or expired",
      });
    }
    //write a function that check if the same user has another booking that is not completed and it has the walletAmount
    if (booking.userId) {
      const userBookings = await Booking.find({
        userId: booking.userId,
        status: { $ne: "completed" },
        _id: { $ne: booking._id },
        walletAmountUsed: { $gt: 0 },
      });
      console.log("userBookings", userBookings);
      if (userBookings.length > 0) {
        return res.status(400).json({
          status: "error",
          message:
            "You have another booking with wallet amount already applied. Please complete that booking first.",
        });
      }
    }
    if (booking.status === "completed" || booking.status === "expired") {
      return res.status(400).json({
        status: "error",
        message: "Booking already completed or expired",
      });
    }

    // Calculate total seat price (base price)
    const totalSeatPrice = booking.selectedSeats.reduce(
      (sum, seat) => sum + seat.blockPrice,
      0
    );

    // Calculate total fees
    const totalFees = feesData
      ? feesData.reduce((sum, fee) => sum + fee.amount * fee.quantity, 0)
      : 0;

    // Calculate total taxes
    const totalTaxes = taxesData
      ? taxesData.reduce((sum, tax) => sum + (tax.percentage / 100) * booking.price, 0)
      : 0;

    // Calculate discount - apply only on base price (selected seats), not on fees and taxes
    let finalPrice = totalSeatPrice + totalFees + totalTaxes;
    let discountValue = 0;
    if (discountId) {
      const discount = await DiscountCode.findById(discountId);
      if (discount && discount.isActive) {
        if (discount.type === "percentage") {
          discountValue = (totalSeatPrice * discount.value) / 100;
        } else if (discount.type === "fixed") {
          discountValue = Math.min(discount.value, totalSeatPrice);
        }
        finalPrice = totalSeatPrice - discountValue + totalFees + totalTaxes;
        // Update booking to store discountId
        if (!booking.discountId) {
          booking.discountId = discountId;
          await booking.save();
        }
      }
    }

    // Apply wallet balance deduction
    let walletDeduction = 0;
    if (walletAmount && walletAmount > 0) {
      walletDeduction = Math.min(walletAmount, finalPrice);
      finalPrice = Math.max(0, finalPrice - walletDeduction);
    }
    const wallet = await Wallet.findOne({ userId: booking.userId });
    if (booking.userId && !wallet) {
      return res.status(400).json({
        status: "error",
        message: "Wallet not found for user",
      });
    }
    if (wallet && wallet.balance < walletDeduction) {
      return res.status(400).json({
        status: "error",
        message: "Insufficient wallet balance",
      });
    }
    console.log("Pricing:", {
      totalSeatPrice,
      totalFees,
      totalTaxes,
      discountValue,
      finalPrice,
      walletDeduction,
    });

    booking.walletAmountUsed = walletDeduction;
    await booking.save();

    // Create a single combined coupon for both discount and wallet deduction
    let combinedCoupon = null;
    const totalDeduction = discountValue + walletDeduction;

    if (totalDeduction > 0) {
      // Create coupon name based on what's being applied
      let couponName = "";
      if (discountValue > 0 && walletDeduction > 0) {
        const discount = await DiscountCode.findById(discountId);
        couponName = `Discount Code + Wallet Credit`;
      } else if (discountValue > 0) {
        const discount = await DiscountCode.findById(discountId);
        couponName = `Discount Code: ${discount.code || "Applied"}`;
      } else if (walletDeduction > 0) {
        couponName = "Wallet Credit Applied";
      }

      combinedCoupon = await stripe.coupons.create({
        amount_off: Math.round(totalDeduction * 100),
        currency: "usd",
        duration: "once",
        name: couponName,
      });
    }

    // Prepare line items for Stripe
    const lineItems = [];

    // Add seat line items

    booking.selectedSeats.forEach((seat) => {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            //dont show seatName if block type is general admission
            name: `${seat.blockName} - ${seat.blockType === "general-admission" ? "Seat" : seat.seatName
              }`,
            //if block type is general admission , then dont show seatName
            description: `${seat.blockType === "general-admission" ? "Seat" : seat.seatName
              } in ${seat.blockName}`,
          },
          unit_amount: seat.blockPrice * 100,
        },
        quantity: 1,
      });
    });

    // Add fees line items
    if (feesData && feesData.length > 0) {
      feesData.forEach((fee) => {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: fee.name,
              description: `${fee.name} (per seat)`,
            },
            unit_amount: Math.round(fee.amount * 100),
          },
          quantity: fee.quantity,
        });
      });
    }
    //percentage taxes
    if (taxesData && taxesData.length > 0) {
      taxesData.forEach((tax) => {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: tax.name,
              description: `${tax.name} (per seat)`,
            },
            unit_amount: Math.round((tax.percentage / 100) * booking.price * 100),
          },
          quantity: tax.quantity,
        });
      });
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/checkout/${booking.slug}`,
      ...(combinedCoupon ? { discounts: [{ coupon: combinedCoupon.id }] } : {}),
      metadata: {
        bookingId: bookingId,
        ...(discountId && { discountId }),
        originalAmount: (totalSeatPrice + totalFees + totalTaxes).toFixed(2),
        paidAmount: finalPrice.toFixed(2),
        discountedAmount: discountValue.toFixed(2),
        totalFees: totalFees.toFixed(2),
        totalTaxes: totalTaxes.toFixed(2),
        walletDeduction: walletDeduction.toFixed(2),
        feesData: JSON.stringify(feesData || []),
        taxesData: JSON.stringify(taxesData || []),
        totalTaxes: totalTaxes.toFixed(2),
        referralCode: referralCode,
      },
      payment_intent_data: {
        metadata: {
          bookingId,
          ...(discountId && { discountId }),
          originalAmount: (totalSeatPrice + totalFees + totalTaxes).toFixed(2),
          paidAmount: finalPrice.toFixed(2),
          discountedAmount: discountValue.toFixed(2),
          totalFees: totalFees.toFixed(2),
          totalTaxes: totalTaxes.toFixed(2),
          walletDeduction: walletDeduction.toFixed(2),
          feesData: JSON.stringify(feesData || []),
          taxesData: JSON.stringify(taxesData || []),
          referralCode: referralCode,
        },
      },
    });
    if (booking.stripeSessionId) {
      await stripe.checkout.sessions.expire(booking.stripeSessionId);
      console.log(
        `✅ Expired previous stripe session : ${booking.stripeSessionId}`
      );
    }
    // Store stripe session id in booking
    booking.stripeSessionId = session.id;
    await booking.save();

    return res.status(200).json({
      status: "success",
      url: session.url,
      id: session.id,
    });
  } catch (error) {
    console.error("Stripe session creation error:", error);
    return res.status(500).json({
      status: "error",
      message: "Error creating checkout session",
      error: error.message,
    });
  }
};

const handleReferralCommission = async (session, booking) => {
  try {
    const referralCode = session.metadata.referralCode;
    const referral = await ReferralLink.findOne({ referralCode });

    if (!referral) {
      console.log("Invalid referral code.");
      return;
    }

    // 1. Check that referral belongs to the same event
    if (referral.eventId.toString() !== booking.eventId._id.toString()) {
      console.log("Referral code does not belong to this event.");
      return;
    }

    // 2. Check if the event is expired
    const currentDate = new Date();
    const event = booking.eventId; // Already populated in your controller
    if (new Date(event.date) < currentDate) {
      console.log("Event is already expired.");
      return;
    }

    // 3. Prevent self-referral
    if (referral.userId) {
      const user = await User.findById(referral.userId);
      if (user.email === session.customer_details.email) {
        console.log("User cannot refer themselves.");
        return;
      }
    }
    if (
      booking.userId &&
      referral.userId.toString() === booking.userId.toString()
    ) {
      console.log("User cannot refer themselves.");
      return;
    }

    const commissionEarned =
      event.commissionRate * booking.selectedSeats?.length;
    const wallet = await Wallet.findOne({ userId: referral.userId });
    if (!wallet) {
      console.log("Wallet not found for user");
      return;
    }
    wallet.referralBalance += commissionEarned;
    await wallet.save();

    // 5. Save referral commission
    const referredUserEmail = session.customer_details.email || "guest";
    const referralCommission = new ReferralCommission({
      referrerId: referral.userId,
      referredUserEmail: referredUserEmail,
      eventId: event._id,
      bookingId: booking._id,
      commissionRate: event.commissionRate,
      referralCode,
      totalPaidAmount: parseFloat(session.metadata.paidAmount),
      commissionEarned: commissionEarned,
    });

    await referralCommission.save();
    console.log("Referral commission created successfully.");
  } catch (err) {
    console.error("Referral logic failed:", err.message);
  }
};

exports.handleStripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    // Handle the event
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const bookingId = session.metadata.bookingId;
        // console.log("bookingId", bookingId);
        try {
          // Find booking once and update it
          const booking = await Booking.findById(bookingId).populate("eventId");
          if (
            !booking ||
            booking.status === "completed" ||
            booking.status === "expired"
          ) {
            // Already processed (maybe via frontend recovery)
            return res.status(200).json({ received: true });
          }

          if (session.metadata.referralCode) {
            await handleReferralCommission(session, booking);
          }

          // Create transaction record
          const transaction = new Transaction({
            bookingId,
            userId: booking?.userId,
            stripePaymentIntentId: session.payment_intent,
            stripeSessionId: session.id,
            // amount: session.amount_total / 100, // Convert from cents
            currency: session.currency,
            status: "succeeded",
            paymentMethod: session.payment_method_types[0],
            receiptUrl: session.receipt_url,
            customerEmail: session.customer_details.email,
            originalAmount: parseFloat(session.metadata.originalAmount),
            paidAmount: parseFloat(session.metadata.paidAmount),
            discountedAmount: parseFloat(session.metadata.discountedAmount),
            walletDeduction: parseFloat(session.metadata.walletDeduction || 0),
            // Add discount information if discount was applied
            ...(session.metadata.discountId && {
              discountId: session.metadata.discountId,
            }),
            // Add fees information
            ...(session.metadata.feesData && {
              feesData: session.metadata.feesData,
              totalFees: parseFloat(session.metadata.totalFees || 0),
            }),
            // Add taxes information
            ...(session.metadata.taxesData && {
              taxesData: session.metadata.taxesData,
              totalTaxes: parseFloat(session.metadata.totalTaxes || 0),
            }),
          });

          await transaction.save();

          // Deduct wallet balance if wallet amount was used
          if (
            parseFloat(session.metadata.walletDeduction || 0) > 0 &&
            booking.userId
          ) {
            try {
              let wallet = await Wallet.findOne({ userId: booking.userId });
              if (!wallet) {
                console.log(
                  `No wallet found for user ${booking.userId}, skipping deduction`
                );
              } else {
                const walletDeduction = parseFloat(
                  session.metadata.walletDeduction
                );
                if (wallet.balance >= walletDeduction) {
                  wallet.balance -= walletDeduction;
                  await wallet.save();
                  console.log(
                    `Wallet balance deducted: $${walletDeduction} from user ${booking.userId}`
                  );
                } else {
                  console.error(
                    `Insufficient wallet balance for user ${booking.userId}`
                  );
                }
              }
            } catch (walletError) {
              console.error("Error deducting wallet balance:", walletError);
            }
          }

          // Update booking status and selectedSeats
          const updatedSelectedSeats = booking.selectedSeats.map((seat) => ({
            ...seat,
            status: "sold",
            verified: false,
          }));
          booking.price = parseFloat(session.metadata.paidAmount);
          booking.status = "completed";
          booking.selectedSeats = updatedSelectedSeats;
          await booking.save();

          // Remove from Redis and emit booking completed event
          await redisService.removeBookingExpiry(booking._id.toString());
          // socketService.emitBookingCompleted(booking._id.toString());

          // Update event seatmap
          const event = await Event.findById(booking.eventId).populate(
            "venueId",
            "name"
          );
          if (event && event.selectedSeatMap) {
            event.selectedSeatMap.json.blocks.forEach((block) => {
              block.seats.forEach((seat) => {
                if (
                  booking.selectedSeats.some(
                    (selectedSeat) => selectedSeat.id === seat.id
                  )
                ) {
                  seat.status = "sold";
                }
              });
            });

            // Mark the selectedSeatMap as modified
            event.markModified("selectedSeatMap");
            event.markModified("selectedSeatMap.json");
            event.markModified("selectedSeatMap.json.blocks");

            await event.save();
          }
          console.log("event", event);

          // Send ticket email with the transaction we just created
          try {
            await sendTicketEmail(
              booking,
              event,
              session.customer_details.email,
              transaction
            );
          } catch (emailError) {
            console.error("Error sending ticket email:", emailError);
          }

          if (booking.userId) {
            await notificationService.createPaymentSuccessNotification(
              booking.userId,
              {
                _id: booking._id,
                eventId: booking.eventId,
                price: parseFloat(session.metadata.paidAmount),
                eventName: event?.name || "Event",
              }
            );
          }

          return res.json({ received: true });
        } catch (error) {
          console.error("Error processing checkout.session.completed:", error);
          return res.status(500).json({
            error: "Error processing webhook",
            details: error.message,
          });
        }
      }
      //  payment_intent.payment_failed (just log the transaction)
      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        const bookingId = paymentIntent.metadata?.bookingId;
        const booking = await Booking.findById(bookingId).populate("eventId");
        if (!booking) {
          console.error("Booking not found:", bookingId);
          return res.status(404).json({ error: "Booking not found" });
        }
        // log the failed transaction
        const transaction = new Transaction({
          bookingId,
          userId: booking?.userId,
          currency: paymentIntent.currency,
          status: "failed",
          paymentMethod: paymentIntent.payment_method_types?.[0] || "unknown",
          receiptUrl: paymentIntent.charges?.data?.[0]?.receipt_url || null,
          customerEmail: paymentIntent.customer_email || null,
          originalAmount: parseFloat(
            paymentIntent.metadata?.originalAmount || 0
          ),
          paidAmount: 0,
          discountedAmount: 0,
          walletDeduction: 0,

          // Include discountId if available
          ...(paymentIntent.metadata?.discountId && {
            discountId: paymentIntent.metadata.discountId,
          }),

          // Include feesData and totalFees if available
          ...(paymentIntent.metadata?.feesData && {
            feesData: paymentIntent.metadata.feesData,
            totalFees: parseFloat(paymentIntent.metadata.totalFees || 0),
          }),
        });

        await transaction.save();
        if (booking.userId) {
          await notificationService.createPaymentFailedNotification(
            booking.userId,
            {
              _id: booking._id,
              eventId: booking.eventId,
              price: parseFloat(paymentIntent.metadata?.originalAmount || 0),
              eventName: booking.eventId?.name || "Event",
            }
          );
        }

        return res.json({ received: true });
      }

      default: {
        return res.json({ received: true });
      }
    }

    // res.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    res.status(500).json({ error: "Error processing webhook" });
  }
};

//this controller is used to delete an booking and set the selectedSeats status to active in the event seatmap
exports.deleteBooking = async (req, res) => {
  const { bookingId } = req.params;
  try {
    //release only the seats that are in the booking from the event seatmap
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res
        .status(404)
        .json({ status: "error", message: "Booking not found" });
    }
    const event = await Event.findById(booking.eventId);
    if (event && event.selectedSeatMap) {
      event.selectedSeatMap.json.blocks.forEach((block) => {
        block.seats.forEach((seat) => {
          if (
            booking.selectedSeats.some(
              (selectedSeat) => selectedSeat.id === seat.id
            )
          ) {
            //if block is hidden , then decrement the utilizedSeats
            if (block.isHidden) {
              block.utilizedSeats = Math.max(0, block.utilizedSeats - 1);
            }
            seat.status = "active";
          }
        });
      });
      event.markModified("selectedSeatMap");
      event.markModified("selectedSeatMap.json");
      event.markModified("selectedSeatMap.json.blocks");
      await event.save();
    }

    if (booking.discountId) {
      const discount = await DiscountCode.findById(booking.discountId);
      if (discount) {
        // Find the user in usedBy
        const userIndex = discount.usedBy.findIndex(
          (usage) => usage.user.toString() === booking.userId.toString()
        );
        if (userIndex !== -1) {
          if (discount.usedBy[userIndex].usageCount > 1) {
            discount.usedBy[userIndex].usageCount -= 1;
          } else {
            discount.usedBy.splice(userIndex, 1);
          }
          await discount.save();
        }
      }
    }

    await Booking.findByIdAndDelete(bookingId);

    // Clean up Redis key when booking is manually deleted
    await redisService.removeBookingExpiry(bookingId);

    return res
      .status(200)
      .json({ status: "success", message: "Booking deleted successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ status: "error", message: "Error deleting booking" });
  }
};

//this controller is used to release a seat from a booking selectedSeats array and update the event selectedSeatMap seat status to active
exports.releaseSeat = async (req, res) => {
  const { bookingId, seatId } = req.params;
  console.log(bookingId, seatId);
  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res
        .status(404)
        .json({ status: "error", message: "Booking not found" });
    }

    //remove the seat from the booking
    booking.selectedSeats = booking.selectedSeats.filter(
      (seat) => seat.id !== seatId
    );
    //update the booking price
    booking.price = booking.selectedSeats.reduce(
      (acc, seat) => acc + seat.blockPrice,
      0
    );
    await booking.save();

    const event = await Event.findById(booking.eventId);
    if (!event) {
      return res
        .status(404)
        .json({ status: "error", message: "Event not found" });
    }
    event.selectedSeatMap.json.blocks.forEach((block) => {
      block.seats.forEach((seat) => {
        if (seat.id === seatId) {
          //if block is hidden , then decrement the utilizedSeats
          if (block.isHidden) {
            block.utilizedSeats = Math.max(0, block.utilizedSeats - 1);
          }
          seat.status = "active";
        }
      });
    });
    event.markModified("selectedSeatMap");
    event.markModified("selectedSeatMap.json");
    event.markModified("selectedSeatMap.json.blocks");
    await event.save();

    return res
      .status(200)
      .json({ status: "success", message: "Seat released successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ status: "error", message: "Error releasing seat" });
  }
};

exports.getCompletedBookings = async (req, res) => {
  const { userId } = req.params;
  try {
    const bookings = await Booking.find({
      userId,
      status: "completed",
    })
      .populate({
        path: "eventId",
        select: "name date city address galleryImages slug",
        populate: {
          path: "venueId",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });
    return res.status(200).json({
      status: "success",
      data: bookings,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getUserTransactions = async (req, res) => {
  const { userId } = req.params;
  try {
    const transactions = await Transaction.find({ userId })
      .populate("bookingId")
      .sort({ createdAt: -1 });

    const populatedTransactions = await Transaction.populate(transactions, {
      path: "bookingId",
      populate: { path: "eventId" },
    });

    const formattedTransactions = populatedTransactions.map((transaction) => {
      // Handle cases where bookingId or eventId might be null
      const eventName =
        transaction.bookingId?.eventId?.name || "Event not found";

      return {
        id: transaction._id,
        date: transaction.createdAt,
        eventName,
        originalAmount: transaction.originalAmount,
        amount: transaction.paidAmount,
        discountedAmount: transaction.discountedAmount,
        status: transaction.status,
        paymentMethod: transaction.paymentMethod,
        receiptUrl: transaction.receiptUrl,
      };
    });

    return res.status(200).json({
      status: "success",
      data: formattedTransactions,
    });
  } catch (error) {
    console.error("Error in getUserTransactions:", error);
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.createPaymentIntentMobile = async (req, res) => {
  const { bookingId } = req.params;
  const { discountId, feesData, walletAmount, taxesData } = req.body;

  console.log("🚀 Mobile Payment Intent Request:", {
    bookingId,
    discountId,
    walletAmount,
    feesData: feesData?.length || 0,
    taxesData: taxesData?.length || 0,
  });

  try {
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found or expired",
      });
    }

    // Check if the same user has another booking that is not completed and it has the walletAmount
    if (booking.userId) {
      const userBookings = await Booking.find({
        userId: booking.userId,
        status: { $ne: "completed" },
        _id: { $ne: booking._id },
        walletAmountUsed: { $gt: 0 },
      });
      console.log("userBookings", userBookings);
      if (userBookings.length > 0) {
        return res.status(400).json({
          status: "error",
          message:
            "You have another booking with wallet amount already applied. Please complete that booking first.",
        });
      }
    }

    if (booking.status === "completed") {
      return res.status(400).json({
        status: "error",
        message: "Booking already completed",
      });
    }

    // DEBUG: Log booking details
    console.log("📋 Booking Details:", {
      bookingId,
      selectedSeats: booking.selectedSeats?.length || 0,
      seatPrices:
        booking.selectedSeats?.map((seat) => ({
          id: seat.id,
          price: seat.blockPrice,
        })) || [],
    });

    // Calculate total seat price (base price) with validation
    const totalSeatPrice = booking.selectedSeats.reduce((sum, seat) => {
      const seatPrice = parseFloat(seat.blockPrice) || 0;
      console.log(`💺 Seat ${seat.id}: $${seatPrice}`);
      return sum + seatPrice;
    }, 0);

    console.log("💰 Total Seat Price:", totalSeatPrice);

    // Calculate total fees with validation
    let totalFees = 0;
    if (feesData && Array.isArray(feesData)) {
      totalFees = feesData.reduce((sum, fee) => {
        const feeAmount = parseFloat(fee.amount) || 0;
        const feeQuantity = parseInt(fee.quantity) || 1;
        const feeTotal = feeAmount * feeQuantity;
        console.log(
          `🎫 Fee ${fee.name}: $${feeAmount} × ${feeQuantity} = $${feeTotal}`
        );
        return sum + feeTotal;
      }, 0);
    }

    console.log("💰 Total Fees:", totalFees);

    // Calculate total taxes with validation (matching web version logic)
    let totalTaxes = 0;
    if (taxesData && Array.isArray(taxesData)) {
      totalTaxes = taxesData.reduce((sum, tax) => {
        const taxPercentage = parseFloat(tax.percentage) || 0;
        const taxQuantity = parseInt(tax.quantity) || 1;
        // Calculate tax based on seat price (same as web version)
        const taxAmount = (taxPercentage / 100) * totalSeatPrice * taxQuantity;
        console.log(
          `💰 Tax ${tax.name}: ${taxPercentage}% × $${totalSeatPrice} × ${taxQuantity} = $${taxAmount.toFixed(2)}`
        );
        return sum + taxAmount;
      }, 0);
    }

    console.log("💰 Total Taxes:", totalTaxes);

    // Validate calculated prices
    if (isNaN(totalSeatPrice) || totalSeatPrice < 0) {
      console.error("❌ Invalid totalSeatPrice:", totalSeatPrice);
      return res.status(400).json({
        status: "error",
        message: "Invalid seat prices in booking",
      });
    }

    if (isNaN(totalFees) || totalFees < 0) {
      console.error("❌ Invalid totalFees:", totalFees);
      return res.status(400).json({
        status: "error",
        message: "Invalid fees data",
      });
    }

    if (isNaN(totalTaxes) || totalTaxes < 0) {
      console.error("❌ Invalid totalTaxes:", totalTaxes);
      return res.status(400).json({
        status: "error",
        message: "Invalid taxes data",
      });
    }

    // Calculate discount - apply only on base price (selected seats), not on fees and taxes
    let finalPrice = totalSeatPrice + totalFees + totalTaxes;
    let discountValue = 0;
    let discountApplied = false;

    if (discountId) {
      try {
        const discount = await DiscountCode.findById(discountId);
        console.log("🎟️ Found discount:", discount);

        if (!discount) {
          return res.status(400).json({
            status: "error",
            message: "Invalid discount code",
          });
        }

        if (!discount.isActive) {
          return res.status(400).json({
            status: "error",
            message: "Discount code is not active",
          });
        }

        // Check if discount has expired
        if (discount.expiryDate && new Date() > new Date(discount.expiryDate)) {
          return res.status(400).json({
            status: "error",
            message: "Discount code has expired",
          });
        }

        // Check usage limits if user exists
        if (booking.userId && discount.usageLimit) {
          const userUsage = discount.usedBy?.find(
            (usage) => usage.user.toString() === booking.userId.toString()
          );

          if (userUsage && userUsage.usageCount >= discount.usageLimit) {
            return res.status(400).json({
              status: "error",
              message: "Discount code usage limit exceeded",
            });
          }
        }

        // Check minimum order amount
        if (
          discount.minimumOrderAmount &&
          totalSeatPrice < discount.minimumOrderAmount
        ) {
          return res.status(400).json({
            status: "error",
            message: `Minimum order amount of ${discount.minimumOrderAmount} required for this discount`,
          });
        }

        // Calculate discount value
        if (discount.type === "percentage") {
          discountValue = (totalSeatPrice * discount.value) / 100;
        } else if (discount.type === "fixed") {
          discountValue = Math.min(discount.value, totalSeatPrice);
        }

        // Validate discount calculation
        if (isNaN(discountValue) || discountValue < 0) {
          console.error("❌ Invalid discount calculation:", discountValue);
          discountValue = 0;
        } else {
          discountApplied = true;
          finalPrice = totalSeatPrice - discountValue + totalFees + totalTaxes;

          console.log("✅ Discount applied:", {
            code: discount.code,
            type: discount.type,
            value: discount.value,
            discountValue,
            originalPrice: totalSeatPrice + totalFees,
            finalPrice,
          });

          // Update booking to store discountId (same as web version)
          if (!booking.discountId) {
            booking.discountId = discountId;
            await booking.save();
          }
        }
      } catch (discountError) {
        console.error("❌ Discount processing error:", discountError);
        return res.status(500).json({
          status: "error",
          message: "Error processing discount code",
          error: discountError.message,
        });
      }
    }

    // Apply wallet balance deduction
    let walletDeduction = 0;
    if (walletAmount && walletAmount > 0) {
      walletDeduction = Math.min(walletAmount, finalPrice);
      finalPrice = Math.max(0, finalPrice - walletDeduction);
    }

    // Validate wallet exists and has sufficient balance (moved to correct position)
    const wallet = await Wallet.findOne({ userId: booking.userId });
    if (booking.userId && !wallet) {
      return res.status(400).json({
        status: "error",
        message: "Wallet not found for user",
      });
    }
    if (wallet && wallet.balance < walletDeduction) {
      return res.status(400).json({
        status: "error",
        message: "Insufficient wallet balance",
      });
    }

    console.log("Pricing:", {
      totalSeatPrice,
      totalFees,
      totalTaxes,
      discountValue,
      finalPrice,
      walletDeduction,
    });

    // Save wallet amount used in booking (same as web version)
    booking.walletAmountUsed = walletDeduction;
    await booking.save();

    // Final validation of the total price
    if (isNaN(finalPrice) || finalPrice < 0) {
      console.error("❌ Invalid final price:", finalPrice);
      return res.status(400).json({
        status: "error",
        message: "Invalid price calculation",
      });
    }

    // Ensure minimum payment amount (Stripe requires at least $0.50)
    const minimumAmount = 0.5;
    if (finalPrice < minimumAmount) {
      finalPrice = minimumAmount;
      console.log(`⚠️ Adjusted final price to minimum: $${finalPrice}`);
    }

    console.log("💰 Final Pricing Summary:", {
      totalSeatPrice,
      totalFees,
      discountValue,
      discountApplied,
      walletDeduction,
      finalPrice,
      finalPriceInCents: Math.round(finalPrice * 100),
    });

    // Create payment intent for mobile with comprehensive metadata (matching web version)
    const paymentIntentData = {
      amount: Math.round(finalPrice * 100), // Convert to cents and ensure integer
      currency: "usd",
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        bookingId: booking._id.toString(),
        eventId: booking.eventId._id.toString(),
        eventName: booking.eventId.name || "",
        seatCount: booking.selectedSeats.length.toString(),
        platform: "mobile",
        // Add pricing breakdown (matching web version metadata)
        originalAmount: (totalSeatPrice + totalFees + totalTaxes).toFixed(2),
        paidAmount: finalPrice.toFixed(2),
        discountedAmount: discountValue.toFixed(2),
        totalFees: totalFees.toFixed(2),
        totalTaxes: totalTaxes.toFixed(2),
        walletDeduction: walletDeduction.toFixed(2),
        // Add discount, fees, and taxes data
        ...(discountId && { discountId }),
        ...(feesData && { feesData: JSON.stringify(feesData) }),
        ...(taxesData && { taxesData: JSON.stringify(taxesData) }),
      },
      description: `Mobile Payment for ${booking.selectedSeats.length
        } seat(s) - ${booking.eventId.name || "Event"}`,
    };

    console.log("🚀 Creating Stripe Payment Intent with data:", {
      amount: paymentIntentData.amount,
      currency: paymentIntentData.currency,
      metadata: paymentIntentData.metadata,
    });

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    // Store payment intent ID in booking
    booking.stripePaymentIntentId = paymentIntent.id;
    // booking.userId = req.user.id;
    await booking.save();

    console.log("✅ Payment Intent Created Successfully:", paymentIntent.id);

    return res.status(200).json({
      status: "success",
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: finalPrice,
      currency: "usd",
      pricing: {
        originalAmount: totalSeatPrice + totalFees + totalTaxes,
        totalSeatPrice,
        totalFees,
        totalTaxes,
        discountValue,
        discountApplied,
        walletDeduction,
        finalAmount: finalPrice,
      },
      booking: {
        id: booking._id,
        eventName: booking.eventId.name,
        selectedSeats: booking.selectedSeats,
        totalAmount: finalPrice,
      },
      // Add discount info for frontend display
      ...(discountApplied &&
        discountId && {
        discountInfo: {
          applied: true,
          discountId,
          discountValue,
          message: `Discount of ${discountValue.toFixed(2)} applied`,
        },
      }),
    });
  } catch (error) {
    console.error("❌ Mobile PaymentIntent creation error:", error);
    return res.status(500).json({
      status: "error",
      message: "Error creating payment intent for mobile",
      error: error.message,
    });
  }
};

// Enhanced confirmPayment with comprehensive transaction recording
exports.confirmPayment = async (req, res) => {
  const { paymentIntentId, bookingId } = req.body;
  console.log("Confirm payment request:", req.body);

  try {
    // Validate required fields
    if (!paymentIntentId || !bookingId) {
      return res.status(400).json({
        status: "error",
        message: "Payment Intent ID, Booking ID are required",
      });
    }

    // Retrieve the Payment Intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ["payment_method"],
    });

    console.log(
      "Retrieved payment intent:",
      paymentIntent.id,
      "Status:",
      paymentIntent.status
    );

    if (
      paymentIntent.status !== "succeeded" &&
      paymentIntent.status !== "processing"
    ) {
      return res.status(400).json({
        status: "error",
        message: `Payment not completed. Status: ${paymentIntent.status}`,
      });
    }

    // Find booking and user
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Check if booking is already completed
    if (booking.status === "completed") {
      return res.status(400).json({
        status: "error",
        message: "Booking already completed",
      });
    }

    const customerEmail =
      paymentIntent.payment_method?.billing_details?.email;

    try {
      // Create comprehensive transaction record with pricing breakdown
      const transaction = new Transaction({
        bookingId,
        userId: booking?.userId,
        stripePaymentIntentId: paymentIntent.id,
        stripeSessionId: paymentIntent.id, // Using paymentIntentId as sessionId for mobile
        // amount: (paymentIntent.amount_received || paymentIntent.amount) / 100,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        paymentMethod: paymentIntent.payment_method_types[0] || "card",
        // receiptUrl: paymentIntent.receipt_url,
        customerEmail: customerEmail,
        // Add comprehensive pricing data from metadata
        originalAmount: parseFloat(paymentIntent.metadata.originalAmount || 0),
        paidAmount: parseFloat(paymentIntent.metadata.paidAmount || 0),
        discountedAmount: parseFloat(
          paymentIntent.metadata.discountedAmount || 0
        ),
        walletDeduction: parseFloat(
          paymentIntent.metadata.walletDeduction || 0
        ),
        // Add discount information if discount was applied
        ...(paymentIntent.metadata.discountId && {
          discountId: paymentIntent.metadata.discountId,
        }),
        // Add fees information
        ...(paymentIntent.metadata.feesData && {
          feesData: paymentIntent.metadata.feesData,
          totalFees: parseFloat(paymentIntent.metadata.totalFees || 0),
        }),
        // Add taxes information
        ...(paymentIntent.metadata.taxesData && {
          taxesData: paymentIntent.metadata.taxesData,
          totalTaxes: parseFloat(paymentIntent.metadata.totalTaxes || 0),
        }),
      });

      await transaction.save();
      console.log(
        "Transaction saved successfully:",
        transaction._id.toString()
      );

      // Deduct wallet balance if wallet amount was used
      if (
        parseFloat(paymentIntent.metadata.walletDeduction || 0) > 0 &&
        booking?.userId
      ) {
        try {
          let wallet = await Wallet.findOne({ userId: booking?.userId });
          if (!wallet) {
            console.log(
              `No wallet found for user ${booking.userId}, skipping deduction`
            );
          } else {
            const walletDeduction = parseFloat(
              paymentIntent.metadata.walletDeduction
            );
            if (wallet.balance >= walletDeduction) {
              wallet.balance -= walletDeduction;
              await wallet.save();
              console.log(
                `Wallet balance deducted: $${walletDeduction} from user ${booking.userId}`
              );
            } else {
              console.error(
                `Insufficient wallet balance for user ${booking.userId}`
              );
            }
          }
        } catch (walletError) {
          console.error("Error deducting wallet balance:", walletError);
        }
      }

      // Update booking status and selected seats
      const updatedSelectedSeats = booking.selectedSeats.map((seat) => ({
        ...seat,
        status: "sold",
        verified: false,
      }));

      booking.status = "completed";
      booking.selectedSeats = updatedSelectedSeats;
      await booking.save();
      console.log("Booking updated successfully");

      // Remove from Redis and emit booking completed event
      await redisService.removeBookingExpiry(booking._id.toString());
      // socketService.emitBookingCompleted(booking._id.toString());

      // Update event seatmap
      const event = await Event.findById(booking.eventId).populate(
        "venueId",
        "name"
      );
      if (event && event.selectedSeatMap) {
        event.selectedSeatMap.json.blocks.forEach((block) => {
          block.seats.forEach((seat) => {
            if (
              booking.selectedSeats.some(
                (selectedSeat) => selectedSeat.id === seat.id
              )
            ) {
              seat.status = "sold";
            }
          });
        });

        event.markModified("selectedSeatMap");
        event.markModified("selectedSeatMap.json");
        event.markModified("selectedSeatMap.json.blocks");
        await event.save();
      }

      // Send ticket email with transaction data
      try {
        const userEmail = customerEmail;
        if (userEmail) {
          await sendTicketEmail(booking, event, userEmail, transaction);
          console.log("Ticket email sent successfully to", userEmail);
        }
      } catch (emailError) {
        console.error("Error sending ticket email:", emailError);
      }

      if (booking.userId) {
        await notificationService.createPaymentSuccessNotification(
          booking.userId,
          {
            _id: booking._id,
            eventId: booking.eventId,
            price: parseFloat(transaction.paidAmount),
            eventName: booking.eventId?.name || "Event",
          }
        );
      }

      res.status(200).json({
        status: "success",
        message:
          "Payment confirmed, booking updated, and tickets sent successfully.",
        data: {
          bookingId: booking._id,
          transactionId: transaction._id,
          status: booking.status,
          ticketEmailSent: !!customerEmail,
          pricing: {
            originalAmount: transaction.originalAmount,
            discountedAmount: transaction.discountedAmount,
            walletDeduction: transaction.walletDeduction || 0,
            paidAmount: transaction.paidAmount,
            totalFees: transaction.totalFees || 0,
          },
        },
      });
    } catch (transactionError) {
      console.error("Transaction creation error:", transactionError);
      if (transactionError.name === "ValidationError") {
        console.error("Transaction validation errors:");
        for (let field in transactionError.errors) {
          console.error(
            `- ${field}: ${transactionError.errors[field].message}`
          );
        }
      }
      throw transactionError;
    }
  } catch (error) {
    console.error("Error confirming payment:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to confirm payment",
      error: error.message,
    });
  }
};

const processSuccessfulStripeSession = async (session) => {
  const bookingId = session.metadata.bookingId;
  const booking = await Booking.findById(bookingId).populate("eventId");
  if (!booking || booking.status === "completed") return;

  try {
    if (session.metadata.referralCode) {
      await handleReferralCommission(session, booking);
    }
    // Create transaction record
    const transaction = new Transaction({
      bookingId,
      userId: booking?.userId,
      stripePaymentIntentId: session.payment_intent,
      stripeSessionId: session.id,
      currency: session.currency,
      status: "succeeded",
      paymentMethod: session.payment_method_types[0],
      receiptUrl: session.receipt_url,
      customerEmail: session.customer_details.email,
      originalAmount: parseFloat(session.metadata.originalAmount),
      paidAmount: parseFloat(session.metadata.paidAmount),
      discountedAmount: parseFloat(session.metadata.discountedAmount),
      walletDeduction: parseFloat(session.metadata.walletDeduction || 0),
      ...(session.metadata.discountId && {
        discountId: session.metadata.discountId,
      }),
      ...(session.metadata.feesData && {
        feesData: session.metadata.feesData,
        totalFees: parseFloat(session.metadata.totalFees || 0),
      }),
      ...(session.metadata.taxesData && {
        taxesData: session.metadata.taxesData,
        totalTaxes: parseFloat(session.metadata.totalTaxes || 0),
      }),
    });

    await transaction.save();

    // Deduct wallet balance if wallet amount was used
    if (
      parseFloat(session.metadata.walletDeduction || 0) > 0 &&
      booking.userId
    ) {
      try {
        let wallet = await Wallet.findOne({ userId: booking.userId });
        if (!wallet) {
          console.log(
            `No wallet found for user ${booking.userId}, skipping deduction`
          );
        } else {
          const walletDeduction = parseFloat(session.metadata.walletDeduction);
          if (wallet.balance >= walletDeduction) {
            wallet.balance -= walletDeduction;
            await wallet.save();
            console.log(
              `Wallet balance deducted: $${walletDeduction} from user ${booking.userId}`
            );
          } else {
            console.error(
              `Insufficient wallet balance for user ${booking.userId}`
            );
          }
        }
      } catch (walletError) {
        console.error("Error deducting wallet balance:", walletError);
      }
    }

    // Update booking status and selectedSeats
    const updatedSelectedSeats = booking.selectedSeats.map((seat) => ({
      ...seat,
      status: "sold",
      verified: false,
    }));
    booking.price = parseFloat(session.metadata.paidAmount);
    booking.status = "completed";
    booking.selectedSeats = updatedSelectedSeats;
    await booking.save();

    // Remove from Redis and emit booking completed event
    await redisService.removeBookingExpiry(booking._id.toString());
    // socketService.emitBookingCompleted(booking._id.toString());

    // Update event seatmap
    const event = await Event.findById(booking.eventId).populate(
      "venueId",
      "name"
    );
    if (event && event.selectedSeatMap) {
      event.selectedSeatMap.json.blocks.forEach((block) => {
        block.seats.forEach((seat) => {
          if (
            booking.selectedSeats.some(
              (selectedSeat) => selectedSeat.id === seat.id
            )
          ) {
            seat.status = "sold";
          }
        });
      });

      // Mark the selectedSeatMap as modified
      event.markModified("selectedSeatMap");
      event.markModified("selectedSeatMap.json");
      event.markModified("selectedSeatMap.json.blocks");

      await event.save();
    }

    console.log("event in processSuccessfulStripeSession", event);

    // Send ticket email with the transaction we just created
    try {
      await sendTicketEmail(
        booking,
        event,
        session.customer_details.email,
        transaction
      );
    } catch (emailError) {
      console.error("Error sending ticket email:", emailError);
    }
  } catch (error) {
    console.error("Error processing checkout.session.completed:", error);
  }
};

exports.getBookingBySessionId = async (req, res) => {
  const { sessionId } = req.params;
  try {
    // Get session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!session) {
      return res.status(404).json({
        status: "error",
        message: "Session not found",
      });
    }

    // Get booking from session metadata
    const bookingId = session.metadata.bookingId;
    const booking = await Booking.findById(bookingId).populate("eventId");

    if (
      booking &&
      booking.status !== "completed" &&
      session.payment_status === "paid"
    ) {
      await processSuccessfulStripeSession(session);
      const updatedBooking = await Booking.findById(bookingId).populate(
        "eventId"
      );
      return res.status(200).json({
        status: "success",
        booking: updatedBooking,
      });
    }

    if (!booking || booking.status !== "completed") {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      status: "success",
      booking,
    });
  } catch (error) {
    console.error("Error getting booking by session:", error);
    return res.status(500).json({
      status: "error",
      message: "Error getting booking details",
      error: error.message,
    });
  }
};

// GET API - Get ticket info without updating verification status
exports.verifyTicketInfo = async (req, res) => {
  const { bookingId, seatId } = req.params;

  try {
    // Find the booking and populate event details
    const booking = await Booking.findById(bookingId).populate("eventId");

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Check if booking is completed
    if (booking.status !== "completed") {
      return res.status(400).json({
        status: "error",
        message: "Invalid ticket status",
      });
    }

    // Find the specific seat
    const seat = booking.selectedSeats.find((s) => s.id === seatId);

    if (!seat) {
      return res.status(404).json({
        status: "error",
        message: "Seat not found in booking",
      });
    }

    return res.status(200).json({
      status: "success",
      data: {
        eventId: booking.eventId._id,
        eventName: booking.eventId.name,
        eventDate: booking.eventId.date,
        venue: `${booking.eventId.address}, ${booking.eventId.city}`,
        blockName: seat.blockName,
        blockType: seat.blockType,
        seatName: seat.seatName,
        verified: seat.verified || false,
        verifiedAt: seat.verifiedAt || null,
        verifiedBy: seat.verifiedBy || null,
      },
    });
  } catch (error) {
    console.error("Error fetching ticket info:", error);
    return res.status(500).json({
      status: "error",
      message: "Error fetching ticket info",
      error: error.message,
    });
  }
};

// POST API - Update ticket verification status (admin action)
exports.verifyTicket = async (req, res) => {
  const { bookingId, seatId } = req.params;

  try {
    // Find the booking and populate event details
    const booking = await Booking.findById(bookingId).populate("eventId");

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Check if booking is completed
    if (booking.status !== "completed") {
      return res.status(400).json({
        status: "error",
        message: "Invalid ticket status",
      });
    }

    // Find the specific seat
    const seat = booking.selectedSeats.find((s) => s.id === seatId);

    if (!seat) {
      return res.status(404).json({
        status: "error",
        message: "Seat not found in booking",
      });
    }

    if (seat.verified) {
      return res.status(400).json({
        status: "error",
        message: "Ticket already verified",
      });
    }

    // Update the seat's verification status with additional fields
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        "selectedSeats.id": seatId,
      },
      {
        $set: {
          "selectedSeats.$.verified": true,
          "selectedSeats.$.verifiedAt": new Date(),
          "selectedSeats.$.verifiedBy":
            req.user.name || req.user.email || req.user._id,
        },
      },
      { new: true }
    ).populate("eventId");

    if (!updatedBooking) {
      return res.status(500).json({
        status: "error",
        message: "Failed to update ticket verification status",
      });
    }

    // Get the updated seat
    const updatedSeat = updatedBooking.selectedSeats.find(
      (s) => s.id === seatId
    );

    //update the seats (status to verified) in the event selectedSeatMap
    const event = await Event.findById(updatedBooking.eventId);
    if (event) {
      event.selectedSeatMap.json.blocks.forEach((block) => {
        block.seats.forEach((seat) => {
          if (seat.id === updatedSeat.id) {
            seat.status = "verified";
          }
        });
      });
      event.markModified("selectedSeatMap");
      event.markModified("selectedSeatMap.json");
      event.markModified("selectedSeatMap.json.blocks");
      await event.save();
    }

    return res.status(200).json({
      status: "success",
      data: {
        eventId: updatedBooking.eventId._id,
        eventName: updatedBooking.eventId.name,
        eventDate: updatedBooking.eventId.date,
        venue: `${updatedBooking.eventId.address}, ${updatedBooking.eventId.city}`,
        blockName: updatedSeat.blockName,
        seatName: updatedSeat.seatName,
        verified: updatedSeat.verified,
        verifiedAt: updatedSeat.verifiedAt,
        verifiedBy: updatedSeat.verifiedBy,
      },
    });
  } catch (error) {
    console.error("Error verifying ticket:", error);
    return res.status(500).json({
      status: "error",
      message: "Error verifying ticket",
      error: error.message,
    });
  }
};

exports.sendTicketEmail = async (req, res) => {
  const { bookingId } = req.params;
  const { email } = req.body;

  try {
    // Find the booking and populate event details
    const booking = await Booking.findById(bookingId).populate({
      path: "eventId",
      populate: { path: "venueId", select: "name" },
    });

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Check if booking is completed
    if (booking.status !== "completed") {
      return res.status(400).json({
        status: "error",
        message: "Cannot send tickets for incomplete booking",
      });
    }

    // Get transaction data for this booking
    const transaction = await Transaction.findOne({ bookingId: bookingId });

    // Send the ticket email
    await sendTicketEmail(booking, booking.eventId, email, transaction);

    return res.status(200).json({
      status: "success",
      message: "Tickets sent successfully",
    });
  } catch (error) {
    console.error("Error sending ticket email:", error);
    return res.status(500).json({
      status: "error",
      message: "Error sending ticket email",
      error: error.message,
    });
  }
};

exports.downloadTicket = async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Get booking with event details
    const booking = await Booking.findById(bookingId).populate({
      path: "eventId",
      populate: {
        path: "venueId",
        select: "name",
      },
    });

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Get transaction data for this booking
    const transaction = await Transaction.findOne({ bookingId: bookingId });

    // Generate PDF with transaction data
    const pdfBuffer = await PDFGenerator.generateTicketPDF(
      booking,
      booking.eventId,
      transaction
    );

    //save this file in the uploads folder and serve it
    const slug = generateSlug(booking.eventId.name);
    const filePath = `uploads/tickets-${slug}.pdf`;
    fs.writeFileSync("public/" + filePath, pdfBuffer);

    //send url of the file on frontend
    console.log(`${config.baseUrl}/${filePath}`);
    return res.status(200).json({
      status: "success",
      url: `${config.baseUrl}/${filePath}`,
    });
  } catch (error) {
    console.error("Error downloading ticket:", error);
    res.status(500).json({ message: "Error downloading ticket" });
  }
};

// Transfer seat from one seat to another
exports.transferSeat = async (req, res) => {
  const { bookingId } = req.params;
  const { oldSeatId, newSeatId } = req.body;

  try {
    // Validate required fields
    if (!oldSeatId || !newSeatId) {
      return res.status(400).json({
        status: "error",
        message: "Old seat ID and new seat ID are required",
      });
    }

    // Find the booking and populate event details
    const booking = await Booking.findById(bookingId).populate("eventId");

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Check if booking is completed
    if (booking.status !== "completed") {
      return res.status(400).json({
        status: "error",
        message: "Cannot transfer seats for incomplete booking",
      });
    }

    // Find the old seat in the booking
    const oldSeat = booking.selectedSeats.find((s) => s.id === oldSeatId);

    if (!oldSeat) {
      return res.status(404).json({
        status: "error",
        message: "Old seat not found in booking",
      });
    }

    // Check if old seat is already verified (cannot transfer verified tickets)
    if (oldSeat.verified) {
      return res.status(400).json({
        status: "error",
        message: "Cannot transfer verified tickets",
      });
    }

    // Get the event to check new seat availability
    const event = await Event.findById(booking.eventId);
    if (!event || !event.selectedSeatMap) {
      return res.status(404).json({
        status: "error",
        message: "Event or seat map not found",
      });
    }

    // Find the new seat in the event seat map
    let newSeat = null;
    let newSeatBlock = null;

    for (const block of event.selectedSeatMap.json.blocks) {
      const foundSeat = block.seats.find((s) => s.id === newSeatId);
      if (foundSeat) {
        newSeat = foundSeat;
        newSeatBlock = block;
        break;
      }
    }

    if (!newSeat) {
      return res.status(404).json({
        status: "error",
        message: "New seat not found in event",
      });
    }

    // Check if new seat is available (active status)
    if (newSeat.status !== "active") {
      return res.status(400).json({
        status: "error",
        message: "New seat is not available for transfer",
      });
    }

    // Check if new seat is the same as old seat
    if (oldSeatId === newSeatId) {
      return res.status(400).json({
        status: "error",
        message: "Cannot transfer to the same seat",
      });
    }

    // Update the booking - replace old seat with new seat
    const updatedSelectedSeats = booking.selectedSeats.map((seat) => {
      if (seat.id === oldSeatId) {
        return {
          ...newSeat,
          status: "sold",
          blockName: newSeatBlock.name,
          blockPrice: newSeatBlock.price,
        };
      }
      return seat;
    });

    booking.selectedSeats = updatedSelectedSeats;
    await booking.save();

    // Update event seat map - set old seat to active and new seat to sold
    event.selectedSeatMap.json.blocks.forEach((block) => {
      block.seats.forEach((seat) => {
        if (seat.id === oldSeatId) {
          seat.status = "active";
        } else if (seat.id === newSeatId) {
          seat.status = "sold";
        }
      });
    });

    event.markModified("selectedSeatMap");
    event.markModified("selectedSeatMap.json");
    event.markModified("selectedSeatMap.json.blocks");
    await event.save();

    // Get the updated seat for response
    const updatedSeat = updatedSelectedSeats.find((s) => s.id === newSeatId);

    //get customerEmail from transaction (find transaction by bookingId)
    const transaction = await Transaction.findOne({ bookingId: bookingId });
    const customerEmail = transaction.customerEmail;

    // Send ticket email
    try {
      if (customerEmail) {
        await sendTicketEmail(booking, event, customerEmail, transaction);
        console.log("Ticket email sent successfully to", customerEmail);
      }
    } catch (emailError) {
      console.error("Error sending ticket email:", emailError);
    }

    return res.status(200).json({
      status: "success",
      message: "Seat transferred successfully",
      data: {
        bookingId: booking._id,
        oldSeat: {
          id: oldSeatId,
          seatName: oldSeat.seatName,
          blockName: oldSeat.blockName,
        },
        newSeat: {
          id: newSeatId,
          seatName: updatedSeat.seatName,
          blockName: updatedSeat.blockName,
        },
        eventName: event.name,
        eventDate: event.date,
      },
    });
  } catch (error) {
    console.error("Error transferring seat:", error);
    return res.status(500).json({
      status: "error",
      message: "Error transferring seat",
      error: error.message,
    });
  }
};

// Get refund ticket information
exports.getRefundTicketInfo = async (req, res) => {
  const { bookingId, seatId } = req.params;

  try {
    // Get booking with event and transaction details
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking || booking.status !== "completed") {
      return res.status(404).json({
        status: "error",
        message: "Booking not found or not completed",
      });
    }

    // Find the specific seat
    const seat = booking.selectedSeats.find((s) => s.id === seatId);
    if (!seat) {
      return res.status(404).json({
        status: "error",
        message: "Seat not found in booking",
      });
    }
    if (seat.status === "refunded" || seat.status === "verified") {
      return res.status(400).json({
        status: "error",
        message: "This seat has already been refunded or verified",
      });
    }

    // Get transaction details for refund amount
    const transaction = await Transaction.findOne({ bookingId: booking._id });
    if (!transaction) {
      return res.status(404).json({
        status: "error",
        message: "Transaction not found for this booking",
      });
    }
    const refundAmount = booking.price / booking.selectedSeats.length;

    const ticketInfo = {
      bookingId: booking._id,
      eventId: booking.eventId._id,
      eventName: booking.eventId.name,
      eventDate: booking.eventId.date,
      seatId: seat.id,
      seatName: seat.seatName,
      blockName: seat.blockName,
      blockType: seat.blockType,
      refundAmount: refundAmount,
      hasUserId: !!booking.userId,
      transactionId: transaction._id,
      stripePaymentIntentId: transaction.stripePaymentIntentId,
    };

    console.log(ticketInfo);

    return res.status(200).json({
      status: "success",
      data: ticketInfo,
    });
  } catch (error) {
    console.error("Error getting refund ticket info:", error);
    return res.status(500).json({
      status: "error",
      message: "Error fetching ticket information",
      error: error.message,
    });
  }
};

// Process refund
exports.refundTicket = async (req, res) => {
  const { bookingId, seatId } = req.params;
  const { refundMethod } = req.body;

  try {
    // Get booking with event details
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found",
      });
    }

    // Find the specific seat
    const seat = booking.selectedSeats.find((s) => s.id === seatId);
    if (!seat) {
      return res.status(404).json({
        status: "error",
        message: "Seat not found in booking",
      });
    }
    if (seat.status === "refunded" || seat.status === "verified") {
      return res.status(400).json({
        status: "error",
        message: "This seat has already been refunded or verified",
      });
    }

    // Get transaction details
    const transaction = await Transaction.findOne({ bookingId: booking._id });
    if (!transaction) {
      return res.status(404).json({
        status: "error",
        message: "Transaction not found for this booking",
      });
    }

    // Calculate refund amount
    const originalAmount = seat.blockPrice;

    // Validate refund method
    if (refundMethod === "wallet" && !booking.userId) {
      return res.status(400).json({
        status: "error",
        message:
          "Wallet refund not available - user not registered at time of booking",
      });
    }

    // Process refund based on method
    if (refundMethod === "wallet") {
      await processWalletRefund(booking.userId, originalAmount);
    } else if (refundMethod === "stripe") {
      await processStripeRefund(
        transaction.stripePaymentIntentId,
        originalAmount
      );
    } else {
      return res.status(400).json({
        status: "error",
        message: "Invalid refund method",
      });
    }

    // Update seat status to refunded
    const seatIndex = booking.selectedSeats.findIndex((s) => s.id === seatId);
    booking.selectedSeats[seatIndex].status = "refunded";
    booking.markModified("selectedSeats");
    await booking.save();

    // Update event seat map to make seat available again
    const event = await Event.findById(booking.eventId._id);
    if (event && event.selectedSeatMap) {
      event.selectedSeatMap.json.blocks.forEach((block) => {
        block.seats.forEach((eventSeat) => {
          if (eventSeat.id === seatId) {
            eventSeat.status = "active";
          }
        });
      });
      event.markModified("selectedSeatMap");
      await event.save();
    }

    return res.status(200).json({
      status: "success",
      message: `Refund processed successfully via ${refundMethod}`,
      data: {
        originalAmount,
        refundMethod,
      },
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    return res.status(500).json({
      status: "error",
      message: "Error processing refund",
      error: error.message,
    });
  }
};

// Helper function to process wallet refund
const processWalletRefund = async (userId, originalAmount) => {
  // Find or create wallet for user
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = new Wallet({ userId, balance: 0 });
  }
  // Add refund amount to wallet
  wallet.balance += originalAmount;
  await wallet.save();
  console.log(
    `Wallet refund processed: $${originalAmount} added to user ${userId}`
  );
};

// Helper function to process stripe refund
const processStripeRefund = async (paymentIntentId, originalAmount) => {
  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const chargeId = paymentIntent.latest_charge;
    const refundAmount = Math.round(originalAmount * 0.8);
    console.log(
      "Refund amount:",
      refundAmount,
      "Original amount:",
      originalAmount
    );

    const refund = await stripe.refunds.create({
      charge: chargeId,
      amount: refundAmount * 100, // Convert to cents
      reason: "requested_by_customer",
    });
    console.log(`Stripe refund processed: ${refund.id} for $${refundAmount}`);
    return refund;
  } catch (stripeError) {
    console.error("Stripe refund error:", stripeError);
    throw new Error("Failed to process Stripe refund: " + stripeError.message);
  }
};

// Create refund request
exports.createRefundRequest = async (req, res) => {
  const { bookingId, seatId } = req.params;
  const { refundMethod } = req.body;

  try {
    // Get booking with event details
    const booking = await Booking.findById(bookingId).populate("eventId");
    if (!booking || booking.status !== "completed") {
      return res.status(404).json({
        status: "error",
        message: "Booking not found or not completed",
      });
    }

    // Find the specific seat
    const seat = booking.selectedSeats.find((s) => s.id === seatId);
    if (!seat) {
      return res.status(404).json({
        status: "error",
        message: "Seat not found in booking",
      });
    }

    // Check if seat is already refunded or has pending refund request
    if (seat.status === "refunded" || seat.status === "verified") {
      return res.status(400).json({
        status: "error",
        message: "This seat has already been refunded or verified",
      });
    }

    // Check if there's already a pending refund request for this seat
    const existingRequest = await RefundRequest.findOne({
      bookingId,
      seatId,
      status: "pending",
    });

    if (existingRequest) {
      return res.status(400).json({
        status: "error",
        message: "Refund request has sent to Administrator already",
      });
    }

    // Get transaction details
    const transaction = await Transaction.findOne({ bookingId: booking._id });
    if (!transaction) {
      return res.status(404).json({
        status: "error",
        message: "Transaction not found for this booking",
      });
    }

    // Calculate refund amount
    const refundAmount = (booking.price / booking.selectedSeats.length).toFixed(
      2
    );

    // Validate refund method
    if (refundMethod === "wallet" && !booking.userId) {
      return res.status(400).json({
        status: "error",
        message:
          "Wallet refund not available - user not registered at time of booking",
      });
    }

    // Create refund request
    const refundRequest = new RefundRequest({
      bookingId: booking._id,
      seatId,
      userId: booking.userId,
      eventId: booking.eventId._id,
      transactionId: transaction._id,
      refundMethod,
      refundAmount,
      stripePaymentIntentId: transaction.stripePaymentIntentId,
      requestedBy: req.user.id,
      eventName: booking.eventId.name,
      eventDate: booking.eventId.date,
      seatName: seat.seatName || seat.name || seatId,
      blockName: seat.blockName || seat.block || "Unknown Block",
    });

    await refundRequest.save();

    return res.status(200).json({
      status: "success",
      message: "Refund request submitted successfully",
      data: {
        requestId: refundRequest._id,
        refundAmount,
        refundMethod,
        eventName: booking.eventId.name,
        seatName: seat.seatName,
        blockName: seat.blockName,
      },
    });
  } catch (error) {
    console.error("Error creating refund request:", error);
    return res.status(500).json({
      status: "error",
      message: "Error creating refund request",
      error: error.message,
    });
  }
};
