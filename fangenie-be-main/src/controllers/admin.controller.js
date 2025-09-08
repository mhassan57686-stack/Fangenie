require('dotenv').config({ path: '.env.local' });
const User = require("@models/User");
const Transaction = require("@models/Transaction");
const RefundRequest = require("@models/RefundRequest");
const Booking = require("@models/Booking");
const Event = require("@models/Event");
const Wallet = require("@models/Wallet");
const bcrypt = require("bcryptjs");
const Stripe = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });
const ReferralLink = require("@models/ReferralLink");
const ReferralCommission = require("@models/ReferralCommission");

exports.listUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", status = "" } = req.query;
    const skip = (page - 1) * limit;

    const query = {
      role: "user",
    };
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
      ];
    }
    if (status) {
      query.status = status;
    }

    const users = await User.find(query)
      .select(
        "-password -otp -otpExpires -otpPurpose -passwordResetToken -passwordResetExpires"
      )
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.listAdmins = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const skip = (page - 1) * limit;

    const query = { role: "admin" };
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
      ];
    }

    const admins = await User.find(query)
      .select(
        "-password -otp -otpExpires -otpPurpose -passwordResetToken -passwordResetExpires"
      )
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      admins,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.listScanners = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const skip = (page - 1) * limit;

    const query = { role: "scanner" };
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
      ];
    }

    const scanners = await User.find(query)
      .select(
        "-password -otp -otpExpires -otpPurpose -passwordResetToken -passwordResetExpires"
      )
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      scanners,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.addAdmin = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        status: "error",
        message: "Email already exists",
      });
    }

    // Create new admin user - let the User model handle password hashing
    const newAdmin = new User({
      firstName,
      lastName,
      email,
      password, // Don't hash here, let the model's pre-save middleware handle it
      role: "admin",
      status: "active",
    });

    await newAdmin.save();

    // Remove sensitive data before sending response
    const adminResponse = {
      _id: newAdmin._id,
      firstName: newAdmin.firstName,
      lastName: newAdmin.lastName,
      email: newAdmin.email,
      role: newAdmin.role,
      status: newAdmin.status,
      createdAt: newAdmin.createdAt,
      updatedAt: newAdmin.updatedAt,
    };

    res.status(201).json({
      status: "success",
      message: "Admin created successfully",
      data: adminResponse,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.toggleAdmin = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    if (user.role === "superAdmin") {
      return res.status(403).json({
        status: "error",
        message: "Cannot modify super admin role",
      });
    }

    user.role = user.role === "admin" ? "user" : "admin";
    await user.save();

    res.json({
      message: `User ${user.email} is now ${user.role}`,
      user: {
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.blockUser = async (req, res) => {
  try {
    const { email, reason } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    if (user.role === "superAdmin") {
      return res.status(403).json({
        status: "error",
        message: "Cannot block super admin",
      });
    }

    user.status = "suspended";
    user.suspensionReason = reason;
    await user.save();

    res.json({
      message: `User ${user.email} has been blocked`,
      user: {
        email: user.email,
        status: user.status,
        suspensionReason: reason,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.unblockUser = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    if (user.status !== "suspended") {
      return res.status(400).json({
        status: "error",
        message: "User is not blocked",
      });
    }

    user.status = "active";
    user.suspensionReason = null;
    await user.save();

    res.json({
      message: `User ${user.email} has been unblocked`,
      user: {
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    if (user.role === "superAdmin") {
      return res.status(403).json({
        status: "error",
        message: "Cannot delete super admin",
      });
    }

    await Wallet.findOneAndDelete({ userId: user._id });
    await user.deleteOne();

    res.json({
      message: `User ${email} has been deleted successfully`,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate({
        path: "bookingId",
        populate: {
          path: "eventId",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });

    // Transform the data to match the frontend requirements
    const formattedTransactions = transactions.map((transaction) => ({
      date: transaction.createdAt,
      eventName: transaction.bookingId?.eventId?.name || "N/A",
      amount: transaction.paidAmount,
      status: transaction.status,
      customerEmail: transaction.customerEmail,
      paymentMethod: transaction.paymentMethod,
    }));

    res.json({
      status: "success",
      data: formattedTransactions,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.addScanner = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        status: "error",
        message: "Email already exists",
      });
    }

    // Create new scanner user - let the User model handle password hashing
    const newScanner = new User({
      firstName,
      lastName,
      email,
      password, // Don't hash here, let the model's pre-save middleware handle it
      role: "scanner",
      status: "active",
    });

    await newScanner.save();

    // Remove sensitive data before sending response
    const scannerResponse = {
      _id: newScanner._id,
      firstName: newScanner.firstName,
      lastName: newScanner.lastName,
      email: newScanner.email,
      role: newScanner.role,
      status: newScanner.status,
      createdAt: newScanner.createdAt,
      updatedAt: newScanner.updatedAt,
    };

    res.status(201).json({
      status: "success",
      message: "Scanner created successfully",
      data: scannerResponse,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Get all refund requests
exports.getRefundRequests = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = "" } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (status) {
      query.status = status;
    }

    const refundRequests = await RefundRequest.find(query)
      .populate("requestedBy", "firstName lastName email")
      .populate("processedBy", "firstName lastName email")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await RefundRequest.countDocuments(query);

    res.json({
      status: "success",
      data: refundRequests,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Approve refund request
exports.approveRefundRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    const refundRequest = await RefundRequest.findById(requestId)
      .populate("bookingId")
      .populate("eventId");

    if (!refundRequest) {
      return res.status(404).json({
        status: "error",
        message: "Refund request not found",
      });
    }

    if (refundRequest.status !== "pending") {
      return res.status(400).json({
        status: "error",
        message: "Refund request has already been processed",
      });
    }

    // Process the refund based on method
    if (refundRequest.refundMethod === "wallet") {
      await processWalletRefund(
        refundRequest.userId,
        refundRequest.refundAmount
      );
    } else if (refundRequest.refundMethod === "stripe") {
      await processStripeRefund(
        refundRequest.stripePaymentIntentId,
        refundRequest.refundAmount
      );
    }

    // Update refund request status
    refundRequest.status = "approved";
    refundRequest.processedBy = req.user.id;
    refundRequest.processedAt = new Date();
    await refundRequest.save();

    // Update seat status in booking
    const booking = await Booking.findById(refundRequest.bookingId);
    if (booking) {
      const seatIndex = booking.selectedSeats.findIndex(
        (s) => s.id === refundRequest.seatId
      );
      if (seatIndex !== -1) {
        booking.selectedSeats[seatIndex].status = "refunded";
        booking.markModified("selectedSeats");
        await booking.save();
      }
    }

    // Update event seat map to make seat available again
    const event = await Event.findById(refundRequest.eventId);
    if (event && event.selectedSeatMap) {
      event.selectedSeatMap.json.blocks.forEach((block) => {
        block.seats.forEach((eventSeat) => {
          if (eventSeat.id === refundRequest.seatId) {
            eventSeat.status = "active";
          }
        });
      });
      event.markModified("selectedSeatMap");
      await event.save();
    }

    res.json({
      status: "success",
      message: `Refund request approved and processed via ${refundRequest.refundMethod}`,
      data: refundRequest,
    });
  } catch (error) {
    console.error("Error approving refund request:", error);
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Reject refund request
exports.rejectRefundRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { rejectionReason } = req.body;

    const refundRequest = await RefundRequest.findById(requestId);

    if (!refundRequest) {
      return res.status(404).json({
        status: "error",
        message: "Refund request not found",
      });
    }

    if (refundRequest.status !== "pending") {
      return res.status(400).json({
        status: "error",
        message: "Refund request has already been processed",
      });
    }

    // Update refund request status
    refundRequest.status = "rejected";
    refundRequest.processedBy = req.user.id;
    refundRequest.processedAt = new Date();
    refundRequest.rejectionReason = rejectionReason || "No reason provided";
    await refundRequest.save();

    res.json({
      status: "success",
      message: "Refund request rejected",
      data: refundRequest,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Helper function to process wallet refund
const processWalletRefund = async (userId, refundAmount) => {
  // Find or create wallet for user
  let wallet = await Wallet.findOne({ userId });
  // if (!wallet) {
  //   wallet = new Wallet({ userId, balance: 0 });
  // }
  if (!wallet) {
    return res.status(404).json({
      status: "error",
      message: "Wallet not found",
    });
  }
  // Add refund amount to wallet
  wallet.balance += refundAmount;
  await wallet.save();

  console.log(
    `Wallet refund processed: $${refundAmount} added to user ${userId}`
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

exports.getReferralStatsPerUser = async (req, res) => {
  try {
    const referralLinks = await ReferralLink.find()
      .populate("userId", "firstName lastName email")
      .populate("eventId", "name");
    // Group by user
    const userStats = {};
    
    for (const ref of referralLinks) {
      const commissions = await ReferralCommission.find({
        referralCode: ref.referralCode,
      });

      const totalEarnings = commissions.reduce(
        (sum, c) => sum + (c.commissionEarned || 0),
        0
      );

      if (totalEarnings > 0) {
        const userId = ref.userId?._id?.toString();
        const userName = ref.userId?.firstName || "N/A";
        const userEmail = ref.userId?.email || "N/A";

        if (!userStats[userId]) {
          userStats[userId] = {
            userId: userId,
            name: userName,
            email: userEmail,
            totalEarning: 0,
            totalReferralCount: 0,
            events: []
          };
        }

        userStats[userId].totalEarning += totalEarnings;
        userStats[userId].totalReferralCount += commissions.length;
        userStats[userId].events.push({
          eventName: ref.eventId?.name || "N/A",
          referralCode: ref.referralCode,
          referralUsedCount: commissions.length,
          earning: totalEarnings.toFixed(2)
        });
      }
    }

    // Convert to array and format
    const stats = Object.values(userStats).map(user => ({
      userId: user.userId,
      name: user.name,
      email: user.email,
      totalEarning: user.totalEarning.toFixed(2),
      totalReferralCount: user.totalReferralCount
    }));

    res.status(200).json(stats);
  } catch (error) {
    console.error("Error getting referral stats:", error);
    res.status(500).json({ error: "Server Error" });
  }
};

// Get detailed event-wise stats for a specific user
exports.getUserReferralDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    const referralLinks = await ReferralLink.find({ userId })
      .populate("eventId", "name");

    const userDetails = await User.findById(userId).select("firstName lastName email");
    
    if (!userDetails) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    const eventStats = [];

    for (const ref of referralLinks) {
      const commissions = await ReferralCommission.find({
        referralCode: ref.referralCode,
      });

      const totalEarnings = commissions.reduce(
        (sum, c) => sum + (c.commissionEarned || 0),
        0
      );

      if (totalEarnings > 0) {
        eventStats.push({
          eventName: ref.eventId?.name || "N/A",
          referralCode: ref.referralCode,
          referralUsedCount: commissions.length,
          earning: totalEarnings.toFixed(2)
        });
      }
    }

    res.status(200).json({
      user: {
        name: userDetails.firstName,
        email: userDetails.email
      },
      events: eventStats
    });
  } catch (error) {
    console.error("Error getting user referral details:", error);
    res.status(500).json({ error: "Server Error" });
  }
};


// get event tickets

exports.getEventSalesReport = async (req, res) => {
  try {
    const report = await Transaction.aggregate([
      {
        $match: {
          status: "succeeded", 
        },
      },
      {
        $lookup: {
          from: "bookings",
          localField: "bookingId",
          foreignField: "_id",
          as: "booking",
        },
      },
      {
        $unwind: "$booking",
      },
      {
        $lookup: {
          from: "events",
          localField: "booking.eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: "$event",
      },
      {
        $group: {
          _id: "$booking.eventId",
          eventName: { $first: "$event.name" },
          eventDate: { $first: "$event.date" },
          ticketsSold: { $sum: { $size: "$booking.selectedSeats" } },
          amountPaid: { $sum: "$paidAmount" },
        },
      },
      {
        $project: {
          _id: 0,
          eventId: "$_id",
          eventName: 1,
          ticketsSold: 1,
          amountPaid: 1,
          eventDate: 1,
        },
      },
      {
        $sort: { eventDate: 1 },
      },
    ]);

    res.status(200).json({
      status: "success",
      events: report,
    });
  } catch (error) {
    console.error("Error generating event sales report", error);
    res.status(500).json({
      status: "error",
      message: "Something went wrong",
    });
  }
};
