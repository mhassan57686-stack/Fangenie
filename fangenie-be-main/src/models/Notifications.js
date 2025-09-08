const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["payment_success", "payment_failed", "booking_expired", "email_verified", "password_reset", "event_reminder","password_changed"],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);
// Index for efficient queries
// Fetching latest notifications for a user, sorted by most recent.
notificationSchema.index({ userId: 1, createdAt: -1 });
// Use case: Fetching unread notifications for a user.
notificationSchema.index({ userId: 1, isRead: 1 });

// Virtual for unread count
notificationSchema.virtual('unreadCount').get(function() {
  return this.isRead ? 0 : 1;
});

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification; 