const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    stripePaymentIntentId: {
      type: String,

    },
    stripeSessionId: {
      type: String,

    },
    currency: {
      type: String,
      required: true,
      default: "usd",
    },
    status: {
      type: String,
      enum: ["succeeded", "processing", "failed"],
      required: true,
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    receiptUrl: {
      type: String,
    },
    customerEmail: {
      type: String,
      // required: true,
    },
    // Discount-related fields
    discountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DiscountCode",
    },
    originalAmount: {
      type: Number,
      required: true,
    },
    paidAmount: {
      type: Number,
      required: true,
    },
    discountedAmount: {
      type: Number,
      required: true,
    },
    // Fees-related fields
    feesData: {
      type: String, // JSON string of fees data
    },
    totalFees: {
      type: Number,
      default: 0,
    },
    taxesData: {
      type: String, // JSON string of taxes data
    },
    totalTaxes: {
      type: Number,
      default: 0,
    },
    walletDeduction: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Transaction", transactionSchema); 