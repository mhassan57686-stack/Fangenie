const Redis = require('redis');
const dotenv = require('dotenv');
dotenv.config();

class RedisService {
  constructor() {
    this.client = null;
    this.subscriber = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      // Create main client for operations
      this.client = Redis.createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
      });

      // Create subscriber client for listening to expiry events
      this.subscriber = Redis.createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
      });

      await this.client.connect();
      await this.subscriber.connect();

      // Subscribe to key expiry events
      await this.subscriber.configSet('notify-keyspace-events', 'Ex');
      await this.subscriber.subscribe('__keyevent@0__:expired', (message) => {
        this.handleKeyExpiry(message);
      });

      this.isConnected = true;
      console.log('Redis connected successfully');
    } catch (error) {
      console.error('Redis connection error:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
    }
    if (this.subscriber) {
      await this.subscriber.quit();
    }
    this.isConnected = false;
  }

  async setBookingExpiry(bookingId, bookingData, expiryMinutes = 15) {
    try {
      const key = `booking:expiry:${bookingId}`;
      const expirySeconds = expiryMinutes * 60;
      
      // Store booking data with TTL
      await this.client.setEx(key, expirySeconds, JSON.stringify(bookingData));
      
      console.log(`Booking ${bookingId} scheduled for expiry in ${expiryMinutes} minutes`);
      return true;
    } catch (error) {
      console.error('Error setting booking expiry:', error);
      throw error;
    }
  }

  // async getBookingData(bookingId) {
  //   try {
  //     const key = `booking:expiry:${bookingId}`;
  //     const data = await this.client.get(key);
  //     return data ? JSON.parse(data) : null;
  //   } catch (error) {
  //     console.error('Error getting booking data:', error);
  //     return null;
  //   }
  // }

  async removeBookingExpiry(bookingId) {
    try {
      const key = `booking:expiry:${bookingId}`;
      await this.client.del(key);
      console.log(`Deleting booking key from redis ${bookingId}`);
    } catch (error) {
      console.error('Error removing booking expiry:', error);
    }
  }

  handleKeyExpiry(message) {
    try {
      // Extract booking ID from expired key
      if (message.startsWith('booking:expiry:')) {
        const bookingId = message.split(':')[2];
        console.log(`Booking ${bookingId} expired in Redis`);
        const bookingExpiryService = require('./bookingExpiry.service');
        bookingExpiryService.processBookingExpiry(bookingId);
      }
    } catch (error) {
      console.error('Error handling key expiry:', error);
    }
  }

  // async getActiveBookings() {
  //   try {
  //     const keys = await this.client.keys('booking:expiry:*');
  //     console.log('🔍 Found Redis keys:', keys);
      
  //     const bookings = [];
      
  //     for (const key of keys) {
  //       const data = await this.client.get(key);
  //       const ttl = await this.client.ttl(key);
  //       console.log(`📦 Key: ${key}, TTL: ${ttl}s, Data: ${data ? 'exists' : 'null'}`);
        
  //       if (data) {
  //         bookings.push(JSON.parse(data));
  //       }
  //     }
  //     console.log(`✅ Total active bookings in Redis: ${bookings.length}`);
  //     return bookings;
  //   } catch (error) {
  //     console.error('Error getting active bookings:', error);
  //     return [];
  //   }
  // }
}

// Create singleton instance
const redisService = new RedisService();

module.exports = redisService; 