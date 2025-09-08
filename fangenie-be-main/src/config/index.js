// Load environment variables from the specified path
require('dotenv').config({ path: process.env.DOTENV_PATH  });

const config = {
  // Server Configuration
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // MongoDB Configuration
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/fangenie',

  // Upload Configuration
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  baseUrl: process.env.BASE_URL ,

  feUrl: process.env.FE_URL || 'http://localhost:3000',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',

  //PAYPAL
  PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID,
  PAYPAL_CLIENT_SECRET: process.env.PAYPAL_CLIENT_SECRET,
  PAYPAL_BASE_URL: process.env.PAYPAL_BASE_URL,
  PAYPAL_WEBHOOK_ID: process.env.PAYPAL_WEBHOOK_ID,

  // JWT Configuration
  jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  
  // OTP Configuration
  otpExpiresIn: 10 * 60 * 1000, // 10 minutes in milliseconds
  
  // Password Reset Configuration
  passwordResetExpiresIn: 10 * 60 * 1000, // 10 minutes in milliseconds
  
  // Logging Configuration
  logLevel: process.env.LOG_LEVEL || 'debug',
  morganFormat: ':method :url :status :res[content-length] - :response-time ms',
  
  // API Configuration
  apiPrefix: '/api/v1',
  
  // Security Configuration
  corsOptions: {
    origin: ['http://localhost:3000',"https://app.fangenie.com"],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  },

  // Email Configuration
  email: {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM
  },

  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY,
    fromEmail: process.env.SENDGRID_FROM_EMAIL
  },

  airtable: {
    clientId: process.env.AIRTABLE_CLIENT_ID,
    clientSecret: process.env.AIRTABLE_CLIENT_SECRET,
    redirectUri: process.env.AIRTABLE_REDIRECT_URI || 'http://localhost:3000/airtable/callback',
    scopes: ['schema.bases:read', 'data.records:read']
  }
};

// Load environment-specific configurations
if (process.env.NODE_ENV === 'production') {
  // Production specific configurations
  config.mongoUri = process.env.MONGODB_URI;
  config.jwtSecret = process.env.JWT_SECRET;
  // Production logging format
  config.morganFormat = ':remote-addr - :method :url :status :res[content-length] - :response-time ms';
} else if (process.env.NODE_ENV === 'development') {
  // Development specific configurations
  config.mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/fangenie_dev';
  // Development logging format
  config.morganFormat = ':method :url :status :res[content-length] - :response-time ms';
}

module.exports = config; 