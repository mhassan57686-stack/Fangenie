const mongoose = require('mongoose');
const AirtableError = require('../utils/AirtableError');

const airtableSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  state: {
    type: String,
    required: true,
    unique: true
  },
  codeVerifier: {
    type: String,
    required: true
  },
  accessToken: {
    type: String,
    required: false
  },
  refreshToken: {
    type: String,
    required: false
  },
  tokenExpiresAt: {
    type: Date,
    required: false
  },
  refreshTokenExpiresAt: {
    type: Date,
    required: false
  },
  scope: {
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Check if access token is expired
airtableSchema.methods.isAccessTokenExpired = function() {
  return Date.now() >= this.tokenExpiresAt.getTime();
};

// Check if refresh token is expired
airtableSchema.methods.isRefreshTokenExpired = function() {
  return Date.now() >= this.refreshTokenExpiresAt.getTime();
};

// Pre-save middleware to update the updatedAt timestamp
airtableSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static method to find active connection for a user
airtableSchema.statics.findActiveConnection = async function(userId) {
  const connection = await this.findOne({ user: userId });
  if (!connection) {
    throw new AirtableError('No Airtable connection found', 'NO_CONNECTION');
  }
  if (connection.isRefreshTokenExpired()) {
    throw new AirtableError('Airtable connection expired', 'CONNECTION_EXPIRED');
  }
  return connection;
};

const Airtable = mongoose.model('Airtable', airtableSchema);

module.exports = Airtable; 