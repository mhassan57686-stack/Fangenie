const mongoose = require("mongoose");

const ReferralCommission = new mongoose.Schema(
  {
    referrerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    referredUserEmail: {
      type: String,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    commissionRate: {
      type: Number,
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    totalPaidAmount: Number,
    commissionEarned: Number,
    referralCode: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("ReferralCommission", ReferralCommission);
