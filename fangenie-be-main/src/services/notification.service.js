const Notification = require("@/models/Notifications");
const { NotificationTypes, NotificationTitles, NotificationMessages } = require("@/utils/NotificationTypes");
const { sendNotification } = require("@/utils/mobileNotification");

class NotificationService {
  constructor() {
    this.io = null;
  }

  setSocketIO(io) {
    this.io = io;
  }

  async createNotification(userId, type, customData = {}) {
    try {
      const notification = new Notification({
        userId,
        type,
        title: customData.title || NotificationTitles[type],
        message: customData.message || NotificationMessages[type],
        data: customData.data || {},
      });

      const savedNotification = await notification.save();

      // Emit socket event to user (web notification)
      this.emitNotificationToUser(userId, savedNotification);
      // Send mobile notification
      await sendNotification({
        userId,
        title: savedNotification.title,
        description: savedNotification.message
      });

      return savedNotification;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  }

  async createEventReminderNotification(userId, event) {
    const customData = {
      title: "Event Reminder",
      message: `Your saved event ${event.name} tickets are live now`,
      data: {
        eventId: event._id,
        eventName: event.name,
      },
    };
    return await this.createNotification(userId, NotificationTypes.EVENT_REMINDER, customData);
  }

  async createPaymentSuccessNotification(userId, bookingData) {
    const customData = {
      title: "Payment Successful",
      message: `Your payment of $${bookingData.price} for ${bookingData.eventName} was successful`,
      data: {
        bookingId: bookingData._id,
        eventId: bookingData.eventId,
        amount: bookingData.price,
        eventName: bookingData.eventName,
      },
    };

    return await this.createNotification(userId, NotificationTypes.PAYMENT_SUCCESS, customData);
  }

  async createPaymentFailedNotification(userId, bookingData) {
    const customData = {
      title: "Payment Failed",
      message: `Your payment of $${bookingData.price} for ${bookingData.eventName} could not be processed`,
      data: {
        bookingId: bookingData._id,
        eventId: bookingData.eventId,
        amount: bookingData.price,
        eventName: bookingData.eventName,
      },
    };

    return await this.createNotification(userId, NotificationTypes.PAYMENT_FAILED, customData);
  }

  async createBookingExpiredNotification(userId, eventName) {
    const customData = {
      title: "Booking Expired",
      message: `Your booking for ${eventName} has expired`,
      data: {
        eventName: eventName,
      },
    };

    return await this.createNotification(userId, NotificationTypes.BOOKING_EXPIRED, customData);
  }

  async createEmailVerifiedNotification(userId, userEmail) {
    const customData = {
      title: NotificationTitles[NotificationTypes.EMAIL_VERIFIED],
      message: NotificationMessages[NotificationTypes.EMAIL_VERIFIED],
      data: {
        email: userEmail,
        verifiedAt: new Date()
      },
    };

    return await this.createNotification(userId, NotificationTypes.EMAIL_VERIFIED, customData);
  }

  async createPasswordResetNotification(userId) {
    const customData = {
      title: NotificationTitles[NotificationTypes.PASSWORD_RESET],
      message: NotificationMessages[NotificationTypes.PASSWORD_RESET],
      data: {
        resetAt: new Date()
      },
    };

    return await this.createNotification(userId, NotificationTypes.PASSWORD_RESET, customData);
  }

  async createPasswordChangedNotification(userId) {
    const customData = {
      title: NotificationTitles[NotificationTypes.PASSWORD_CHANGED],
      message: NotificationMessages[NotificationTypes.PASSWORD_CHANGED],
    };
    return await this.createNotification(userId, NotificationTypes.PASSWORD_CHANGED, customData);
  }

  async getUserNotifications(userId, page = 1, limit = 20, filter = 'all') {
    try {
      const skip = (page - 1) * limit;

      // Build query based on filter
      let query = { userId };
      if (filter === 'unread') {
        query.isRead = false;
      }

      const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Notification.countDocuments(query);

      return {
        notifications,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      console.error("Error fetching user notifications:", error);
      throw error;
    }
  }

  async getUnreadCount(userId) {
    try {
      return await Notification.countDocuments({ userId, isRead: false });
    } catch (error) {
      console.error("Error getting unread count:", error);
      throw error;
    }
  }

  async markAsRead(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId },
        { isRead: true, readAt: new Date() },
        { new: true }
      );

      if (notification) {
        // Emit updated unread count
        const unreadCount = await this.getUnreadCount(userId);
        this.emitUnreadCountToUser(userId, unreadCount);
      }

      return notification;
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  async markAllAsRead(userId) {
    try {
      await Notification.updateMany(
        { userId, isRead: false },
        { isRead: true, readAt: new Date() }
      );

      // Emit updated unread count
      this.emitUnreadCountToUser(userId, 0);
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  }

  async deleteNotification(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndDelete({
        _id: notificationId,
        userId,
      });

      if (notification) {
        // Emit updated unread count
        const unreadCount = await this.getUnreadCount(userId);
        this.emitUnreadCountToUser(userId, unreadCount);
      }

      return notification;
    } catch (error) {
      console.error("Error deleting notification:", error);
      throw error;
    }
  }

  emitNotificationToUser(userId, notification) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit("newNotification", notification);
      console.log(`📢 Emitted notification to user ${userId}:`, notification.title);
    }
  }

  emitUnreadCountToUser(userId, count) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit("unreadCount", count);
      console.log(`📊 Emitted unread count to user ${userId}: ${count}`);
    }
  }

  async emitInitialUnreadCount(userId) {
    try {
      const count = await this.getUnreadCount(userId);
      this.emitUnreadCountToUser(userId, count);
    } catch (error) {
      console.error("Error emitting initial unread count:", error);
    }
  }
}

// Create singleton instance
const notificationService = new NotificationService();

module.exports = notificationService; 