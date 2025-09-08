const mongoose = require("mongoose");

const scheduledJobSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    jobType: {
      type: String,
      enum: ["booking_expiry"],
      default: "booking_expiry",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    scheduledFor: {
      type: Date,
      required: true,
    },
    processedAt: {
      type: Date,
    },
    error: {
      type: String,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    maxRetries: {
      type: Number,
      default: 3,
    }
  },
  {
    timestamps: true,
  }
);

// // Index for efficient querying of pending jobs
// scheduledJobSchema.index({ status: 1, scheduledFor: 1 });

module.exports = mongoose.model("ScheduledJob", scheduledJobSchema); 