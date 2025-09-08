const mongoose = require("mongoose");

const transferLogsSchema = new mongoose.Schema({
  walletId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wallet",
    required: true,
  },
  senderBatchId: String, //this is unique for each payout batch beacuse we are appending date along with it
  payoutBatchId: String,
  payoutItemId: String,
  payoutBatchStatus: {
    type: String,
    enum: ["PROCESSING", "SUCCESS", "FAILED","REQUESTED"],
    default: "PROCESSING",
  },
  payoutItemStatus: {
    type: String,
    enum: ["PENDING", "SUCCEEDED", "FAILED", "UNCLAIMED"],
    default: "PENDING",
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "USD",
  },
  email: String,
  events: [
    {
      type: {
        type: String,
      },
      receivedAt: {
        type: Date,
        default: Date.now,
      },
      raw: mongoose.Schema.Types.Mixed, // Full webhook payload for auditing
    },
  ],
}, {
  timestamps: true,
});

module.exports = mongoose.model("TransferLogs", transferLogsSchema);
