const NotificationTypes = {
  PAYMENT_SUCCESS: "payment_success",
  PAYMENT_FAILED: "payment_failed",
  BOOKING_EXPIRED: "booking_expired",
  EMAIL_VERIFIED: "email_verified",
  PASSWORD_RESET: "password_reset",
  EVENT_REMINDER: "event_reminder",
  PASSWORD_CHANGED: "password_changed",
  // ACCOUNT_UPDATE: "account_update",
};

const NotificationTitles = {
  [NotificationTypes.PAYMENT_SUCCESS]: "Payment Successful",
  [NotificationTypes.PAYMENT_FAILED]: "Payment Failed",
  [NotificationTypes.BOOKING_EXPIRED]: "Booking Expired",
  [NotificationTypes.EMAIL_VERIFIED]: "Email Verified",
  [NotificationTypes.PASSWORD_RESET]: "Password Reset",
  [NotificationTypes.EVENT_REMINDER]: "Event Reminder",
  [NotificationTypes.PASSWORD_CHANGED]: "Password Changed",
  // [NotificationTypes.ACCOUNT_UPDATE]: "Account Update",
};

const NotificationMessages = {
  [NotificationTypes.PAYMENT_SUCCESS]:
    "Your payment has been processed successfully",
  [NotificationTypes.PAYMENT_FAILED]: "Your payment could not be processed",
  [NotificationTypes.BOOKING_EXPIRED]: "Your booking has expired",
  [NotificationTypes.EMAIL_VERIFIED]:
    "Your email has been verified successfully",
  [NotificationTypes.PASSWORD_RESET]:
    "Your password has been reset successfully",
  [NotificationTypes.EVENT_REMINDER]: "Your saved event tickets are live now",
  [NotificationTypes.PASSWORD_CHANGED]:
    "Your password has been changed successfully",
  // [NotificationTypes.ACCOUNT_UPDATE]: "Your account has been updated",
};

module.exports = {
  NotificationTypes,
  NotificationTitles,
  NotificationMessages,
};
