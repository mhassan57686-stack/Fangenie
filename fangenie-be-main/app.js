// Register module aliases - MUST BE AT THE VERY TOP
require('module-alias/register');

// Load environment variables
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const passport = require('passport');
const path = require('path');
const firebase = require('@config/firebase.config');

// Import configuration
const config = require('@config');
const swaggerSpec = require('@config/swagger');
// firebase.initializeApp();

// Import routes
const apiRoutes = require('@routes/api/v1');

// Import booking expiry service
const bookingExpiryService = require('@services/bookingExpiry.service');
const socketService = require('@services/socket.service');

const app = express();

// Initialize Passport
require('@config/passport')(passport);
app.use(passport.initialize());

// Middleware
app.use(helmet());
app.use(cors(config.corsOptions));
// Webhook handler
const {
  handleStripeWebhook
} = require("@/controllers/booking.controller");
const {
  handlePaypalWebhook
} = require("@/controllers/paypal.controller");

app.post('/api/v1/booking/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);
app.post('/api/v1/paypal/webhook', express.raw({ type: 'application/json' }), handlePaypalWebhook);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Morgan logging configuration
if (config.nodeEnv === 'production') {
  // In production, log to a file
  const fs = require('fs');
  const path = require('path');

  // Ensure logs directory exists
  const logsDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
  }

  // Create a write stream (in append mode)
  const accessLogStream = fs.createWriteStream(
    path.join(logsDir, 'access.log'),
    { flags: 'a' }
  );

  // Setup the logger
  // app.use(morgan(config.morganFormat, {
  //   stream: accessLogStream,
  //   skip: (req, res) => res.statusCode < 400 // Only log errors in production
  // }));
  app.use(morgan(config.morganFormat));
} else {
  // In development, log to console with colors
  app.use(morgan(config.morganFormat));
}

// Swagger Documentation
if (config.nodeEnv !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: "Fangenie API Documentation"
  }));
}

// Database connection
mongoose.connect(config.mongoUri)
  .then(async () => {
    console.log('Connected to MongoDB');
    // Start the booking expiry service after DB connection
    await bookingExpiryService.initialize();
    require("./src/queues/onSale.worker");
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// API Routes
app.use(config.apiPrefix, apiRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Something went wrong!',
    error: config.nodeEnv === 'development' ? err.message : undefined
  });
});

// Start server
const PORT = process.env.PORT || config.port || 3001;
const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in ${config.nodeEnv} mode`);
  if (config.nodeEnv !== 'production') {
    console.log(`API Documentation available at http://localhost:${PORT}/api-docs`);
  }
});
socketService.initialize(server);


// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await bookingExpiryService.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  await bookingExpiryService.stop();
  process.exit(0);
});

module.exports = app; 