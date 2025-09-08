const { Server } = require('socket.io');
const notificationService = require('./notification.service');
const jwt = require('jsonwebtoken');

class SocketService {
  constructor() {
    this.io = null;
    this.userSockets = new Map(); 
  }

  initialize(server) {
    // Prevent multiple initializations
    if (this.io) {
      console.log('Socket.io already initialized, skipping...');
      return;
    }

    console.log('🔧 Initializing Socket.io...');
    
    this.io = new Server(server, {
      cors: {
        origin: ["http://localhost:3000","https://staging.fangenie.com","https://app.fangenie.com", process.env.FRONTEND_URL].filter(Boolean),
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true,
        allowedHeaders: ["Content-Type", "Authorization"]
      },
      transports: ['websocket'],
      allowEIO3: true
    });

    // Initialize notification service with socket.io
    notificationService.setSocketIO(this.io);

    this.io.on('connection', (socket) => {
      console.log('🔌 New socket connection:', socket.id);
      
      // Handle user authentication
      socket.on('authenticate', async (token) => {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          const userId = decoded.id;
          
          // Join user to their personal room
          socket.join(`user_${userId}`);
          
          // Store socket mapping
          this.userSockets.set(userId, socket.id);
          
          // Emit initial unread count
          await notificationService.emitInitialUnreadCount(userId);
          
          console.log(`✅ User ${userId} authenticated and joined room user_${userId}`);
          
          socket.emit('authenticated', { success: true });
        } catch (error) {
          console.error('❌ Socket authentication failed:', error.message);
          socket.emit('authenticated', { success: false, error: 'Invalid token' });
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log('🔌 Socket disconnected:', socket.id);
        
        // Remove user from mapping
        for (const [userId, socketId] of this.userSockets.entries()) {
          if (socketId === socket.id) {
            this.userSockets.delete(userId);
            break;
          }
        }
      });
    });

    console.log('✅ Socket.io initialized successfully');
  }

  // Get socket instance for other services
  getIO() {
    return this.io;
  }

  // Check if user is online
  isUserOnline(userId) {
    return this.userSockets.has(userId);
  }
}

// Create singleton instance
const socketService = new SocketService();

module.exports = socketService; 