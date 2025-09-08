const Booking = require("../models/Booking");
const Event = require("../models/Event");
const DiscountCode = require("@/models/DiscountCode");
const redisService = require("./redis.service");
const notificationService = require("./notification.service");

const dotenv = require("dotenv");
dotenv.config();
const Stripe = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

class BookingExpiryService {
  constructor() {
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Connect to Redis
      await redisService.connect();
      console.log("✅ Redis connected for booking expiry service");

      // Set up Redis expiry listener
      this.setupRedisExpiryListener();

      // Process any expired bookings that might have been missed during restart
      await this.processMissedExpirations();

      this.isInitialized = true;
      console.log("✅ Booking expiry service initialized");
    } catch (error) {
      console.error("❌ Failed to initialize booking expiry service:", error);
      throw error;
    }
  }

  setupRedisExpiryListener() {
    // Listen for booking expiry events from Redis
    if (global.io) {
      global.io.on('bookingExpired', async (data) => {
        console.log('📥 Received booking expiry event from Redis:', data);
        await this.processBookingExpiry(data.bookingId);
      });
    }
  }

  async processMissedExpirations() {
    try {
      // Check for any bookings that should have expired but weren't processed
      const expiredBookings = await Booking.find({
        status: "pending",
        createdAt: { $lte: new Date(Date.now() - 15 * 60 * 1000) } // Created more than 15 minutes ago
      });

      console.log(`🔍 Found ${expiredBookings.length} missed expired bookings`);

      for (const booking of expiredBookings) {
        await this.processBookingExpiry(booking._id.toString());
      }
    } catch (error) {
      console.error("❌ Error processing missed expirations:", error);
    }
  }

  async processBookingExpiry(bookingId) {
    try {
      console.log(`🔄 Processing booking expiry for: ${bookingId}`);
      
      // Get booking from database
      const booking = await Booking.findById(bookingId);
      if (!booking) {
        console.log(`⚠️ Booking ${bookingId} not found, may have been already processed`);
        return;
      }

      // Check if booking is already completed
      if (booking.status === "completed") {
        // await redisService.removeBookingExpiry(bookingId);
        console.log(`⚠️ Booking ${bookingId} already completed, skipping expiry`);
        return;
      }

      // Process the expiry using the same business logic
      await this.processBookingExpiryLogic(booking);
      
      // Emit socket event to frontend
      // socketService.emitBookingExpired(bookingId);
      
      console.log(`✅ Successfully processed booking expiry for: ${bookingId}`);
      
    } catch (error) {
      console.error(`❌ Error processing booking expiry for ${bookingId}:`, error);
    }
  }

  async processBookingExpiryLogic(booking) {
    try {
      // Release the seats in the event
      const event = await Event.findById(booking.eventId);
      if (event && event.selectedSeatMap) {
        event.selectedSeatMap.json.blocks.forEach((block) => {
          block.seats.forEach((seat) => {
            if (
              booking.selectedSeats.some(
                (selectedSeat) => selectedSeat.id === seat.id
              )
            ) {
              seat.status = "active";
              if (block.isHidden) {
                block.utilizedSeats = Math.max(0, block.utilizedSeats - 1);
              }
            }
          });
        });

        event.markModified("selectedSeatMap");
        event.markModified("selectedSeatMap.json");
        event.markModified("selectedSeatMap.json.blocks");
        await event.save();
        console.log(`✅ Successfully released seats for booking ${booking._id}`);

        // Handle discount code if exists
        if (booking.discountId && booking.userId) {
          const discount = await DiscountCode.findById(booking.discountId);
          if (discount) {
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
      }

      // Expire Stripe session if exists
      if (booking.stripeSessionId) {
        try {
          await stripe.checkout.sessions.expire(booking.stripeSessionId);
          console.log(`✅ Expired Stripe session: ${booking.stripeSessionId}`);
        } catch (err) {
          console.error(`❌ Failed to expire session ${booking.stripeSessionId}:`, err);
        }
      }

      // Remove from Redis
      await redisService.removeBookingExpiry(booking._id.toString());
      
      //update the booking status to expired
      booking.status = "expired";
      await booking.save();
      // await Booking.findByIdAndDelete(booking._id);
      console.log(`✅ Successfully expired booking ${booking._id}`);
      if (booking.userId) {
        await notificationService.createBookingExpiredNotification(booking.userId, event.name);
      }
      
    } catch (error) {
      console.error(`❌ Error processing booking expiry logic for ${booking._id}:`, error);
      throw error;
    }
  }

  async stop() {
    try {
      await redisService.disconnect();
      this.isInitialized = false;
      console.log("✅ Booking expiry service stopped");
    } catch (error) {
      console.error("❌ Error stopping booking expiry service:", error);
    }
  }
}

// Create singleton instance
const bookingExpiryService = new BookingExpiryService();

module.exports = bookingExpiryService; 