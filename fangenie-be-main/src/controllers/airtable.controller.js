const axios = require('axios');
const crypto = require('crypto');
const Airtable = require('../models/Airtable');
const Venue = require('../models/Venue');
const config = require('@config');
const AirtableError = require('../utils/AirtableError');
const validateAirtableData = require('../utils/validateAirtableData');
const User = require('../models/User');

// Generate PKCE code verifier and challenge
function generatePKCE() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');
  return { verifier, challenge };
}

// Get authorization URL
exports.getAuthUrl = async (req, res) => {
  try {
    const { verifier, challenge } = generatePKCE();
    
    // Generate a random state
    const state = crypto.randomBytes(32).toString('base64url');
    
    // Check for existing failed connection
    let airtable = await Airtable.findOne({ 
      user: req.user._id,
      $or: [
        { accessToken: { $exists: false } },
        { accessToken: '' },
        { refreshToken: { $exists: false } },
        { refreshToken: '' }
      ]
    });

    if (airtable) {
      // Update existing record with new state and code verifier
      airtable.state = state;
      airtable.codeVerifier = verifier;
      airtable.scope = config.airtable.scopes.join(' ');
      await airtable.save();
    } else {
      // Create new record
      airtable = new Airtable({
        user: req.user._id,
        state: state,
        codeVerifier: verifier,
        accessToken: '', // Will be updated after OAuth
        refreshToken: '', // Will be updated after OAuth
        tokenExpiresAt: new Date(), // Will be updated after OAuth
        refreshTokenExpiresAt: new Date(), // Will be updated after OAuth
        scope: config.airtable.scopes.join(' ')
      });
      await airtable.save();
    }
    
    const authUrl = new URL('https://airtable.com/oauth2/v1/authorize');
    authUrl.searchParams.append('client_id', config.airtable.clientId);
    authUrl.searchParams.append('redirect_uri', config.airtable.redirectUri);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('scope', config.airtable.scopes.join(' '));
    authUrl.searchParams.append('state', state);
    authUrl.searchParams.append('code_challenge', challenge);
    authUrl.searchParams.append('code_challenge_method', 'S256');
    
    res.json({
      status: 'success',
      data: {
        url: authUrl.toString(),
        state
      }
    });
  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate authorization URL'
    });
  }
};

// Handle OAuth callback
exports.handleCallback = async (req, res) => {
  const { code, state, error } = req.query;
  
  if (error) {
    res.redirect(`${config.feUrl}/admin/new-venue?airtable=failed`);
  }
  
  try {
    // Find Airtable record by state
    const airtable = await Airtable.findOne({ state });
    if (!airtable) {
      res.redirect(`${config.feUrl}/admin/new-venue?airtable=failed`);
    }
    
    const tokenResponse = await axios.post('https://airtable.com/oauth2/v1/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: config.airtable.redirectUri,
        client_id: config.airtable.clientId,
        code_verifier: airtable.codeVerifier
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.airtable.clientId}:${config.airtable.clientSecret}`).toString('base64')}`
        }
      });
    
    // Update Airtable record with tokens
    airtable.accessToken = tokenResponse.data.access_token;
    airtable.refreshToken = tokenResponse.data.refresh_token;
    airtable.tokenExpiresAt = new Date(Date.now() + tokenResponse.data.expires_in * 1000);
    airtable.refreshTokenExpiresAt = new Date(Date.now() + tokenResponse.data.refresh_expires_in * 1000);
    airtable.scope = tokenResponse.data.scope;
    
    await airtable.save();
    const redirectUrl = `${config.feUrl}/admin/new-venue?airtable=true`;
    console.log(redirectUrl);
    res.redirect(redirectUrl);
  } catch (error) {
    console.error('Error handling callback:', error);
    res.redirect(`${config.feUrl}/admin/new-venue?airtable=failed`);
  }
};

// Refresh access token
exports.refreshToken = async (req, res) => {
  try {
    const airtable = await Airtable.findOne({ user: req.user._id });
    if (!airtable) {
      return res.status(404).json({
        status: 'error',
        message: 'Airtable connection not found'
      });
    }
    
    if (airtable.isRefreshTokenExpired()) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token expired'
      });
    }
    
    const response = await axios.post('https://airtable.com/oauth2/v1/token',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: airtable.refreshToken
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.airtable.clientId}:${config.airtable.clientSecret}`).toString('base64')}`
        }
      });
    
    // Update tokens
    airtable.accessToken = response.data.access_token;
    airtable.refreshToken = response.data.refresh_token;
    airtable.tokenExpiresAt = new Date(Date.now() + response.data.expires_in * 1000);
    airtable.refreshTokenExpiresAt = new Date(Date.now() + response.data.refresh_expires_in * 1000);
    airtable.scope = response.data.scope;
    
    await airtable.save();
    
    res.json({
      status: 'success',
      message: 'Token refreshed successfully'
    });
  } catch (error) {
    console.error('Error refreshing token:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to refresh token'
    });
  }
};

// Check if user has Airtable connection
exports.checkConnection = async (req, res) => {
  try {
    const airtable = await Airtable.findOne({ user: req.user._id });
    if (!airtable) {
      return res.json({
        status: 'success',
        data: {
          connected: false
        }
      });
    }

    // Check if the connection is valid (has tokens)
    if (!airtable.accessToken || !airtable.refreshToken) {
      return res.json({
        status: 'success',
        data: {
          connected: false,
          needsReconnect: true,
          message: 'Airtable connection needs to be re-established'
        }
      });
    }

    if (airtable.isAccessTokenExpired()) {
      if (airtable.isRefreshTokenExpired()) {
        return res.json({
          status: 'success',
          data: {
            connected: false,
            needsReconnect: true,
            message: 'Airtable connection has expired'
          }
        });
      }
      await this.refreshToken(req, res);
    }

    res.json({
      status: 'success',
      data: {
        connected: true
      }
    });
  } catch (error) {
    console.error('Error checking connection:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to check Airtable connection'
    });
  }
};

// Validate Airtable connection before proceeding
async function validateAirtableConnection(userId) {
  const airtable = await Airtable.findOne({ user: userId });
  if (!airtable) {
    throw new AirtableError('No Airtable connection found', 'NO_CONNECTION');
  }

  // Check if tokens exist and are not empty
  if (!airtable.accessToken || airtable.accessToken.trim() === '' || 
      !airtable.refreshToken || airtable.refreshToken.trim() === '') {
    throw new AirtableError('Airtable connection needs to be re-established', 'INVALID_CONNECTION');
  }

  if (airtable.isAccessTokenExpired()) {
    if (airtable.isRefreshTokenExpired()) {
      throw new AirtableError('Airtable connection has expired', 'CONNECTION_EXPIRED');
    }
    // Refresh token will be handled by the calling function
  }

  return airtable;
}

// Get bases
exports.getBases = async (req, res) => {
  try {
    const airtable = await validateAirtableConnection(req.user._id);
    
    // Double check access token before making API call
    if (!airtable.accessToken || airtable.accessToken.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Airtable connection needs to be re-established',
        code: 'INVALID_CONNECTION'
      });
    }
    
    if (airtable.isAccessTokenExpired()) {
      try {
        await this.refreshToken(req, res);
        // Get the updated airtable record after refresh
        airtable = await Airtable.findOne({ user: req.user._id });
      } catch (refreshError) {
        return res.status(401).json({
          status: 'error',
          message: 'Failed to refresh Airtable token',
          code: 'TOKEN_REFRESH_FAILED'
        });
      }
    }
    
    try {
      const response = await axios.get('https://api.airtable.com/v0/meta/bases', {
        headers: {
          'Authorization': `Bearer ${airtable.accessToken}`
        }
      });
      
      res.json({
        status: 'success',
        data: response.data
      });
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        return res.status(401).json({
          status: 'error',
          message: 'Airtable connection needs to be re-established',
          code: 'INVALID_CONNECTION'
        });
      }
      throw apiError;
    }
  } catch (error) {
    console.error('Error fetching bases:', error);
    if (error instanceof AirtableError) {
      return res.status(400).json({
        status: 'error',
        message: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch bases'
    });
  }
};

// Get tables for a base
exports.getTables = async (req, res) => {
  try {
    const { baseId } = req.params;
    const airtable = await validateAirtableConnection(req.user._id);
    
    // Double check access token before making API call
    if (!airtable.accessToken || airtable.accessToken.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Airtable connection needs to be re-established',
        code: 'INVALID_CONNECTION'
      });
    }
    
    if (airtable.isAccessTokenExpired()) {
      try {
        await this.refreshToken(req, res);
        // Get the updated airtable record after refresh
        airtable = await Airtable.findOne({ user: req.user._id });
      } catch (refreshError) {
        return res.status(401).json({
          status: 'error',
          message: 'Failed to refresh Airtable token',
          code: 'TOKEN_REFRESH_FAILED'
        });
      }
    }
    
    try {
      const response = await axios.get(`https://api.airtable.com/v0/meta/bases/${baseId}/tables`, {
        headers: {
          'Authorization': `Bearer ${airtable.accessToken}`
        }
      });
      
      res.json({
        status: 'success',
        data: response.data
      });
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        return res.status(401).json({
          status: 'error',
          message: 'Airtable connection needs to be re-established',
          code: 'INVALID_CONNECTION'
        });
      }
      throw apiError;
    }
  } catch (error) {
    console.error('Error fetching tables:', error);
    if (error instanceof AirtableError) {
      return res.status(400).json({
        status: 'error',
        message: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch tables'
    });
  }
};

// Get records from a table
exports.getRecords = async (req, res) => {
  try {
    const { baseId, tableId } = req.params;
    const airtable = await validateAirtableConnection(req.user._id);
    
    // Double check access token before making API call
    if (!airtable.accessToken || airtable.accessToken.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Airtable connection needs to be re-established',
        code: 'INVALID_CONNECTION'
      });
    }
    
    if (airtable.isAccessTokenExpired()) {
      try {
        await this.refreshToken(req, res);
        // Get the updated airtable record after refresh
        airtable = await Airtable.findOne({ user: req.user._id });
      } catch (refreshError) {
        return res.status(401).json({
          status: 'error',
          message: 'Failed to refresh Airtable token',
          code: 'TOKEN_REFRESH_FAILED'
        });
      }
    }
    
    try {
      const response = await axios.get(`https://api.airtable.com/v0/${baseId}/${tableId}`, {
        headers: {
          'Authorization': `Bearer ${airtable.accessToken}`
        }
      });
      
      res.json({
        status: 'success',
        data: response.data
      });
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        return res.status(401).json({
          status: 'error',
          message: 'Airtable connection needs to be re-established',
          code: 'INVALID_CONNECTION'
        });
      }
      throw apiError;
    }
  } catch (error) {
    console.error('Error fetching records:', error);
    if (error instanceof AirtableError) {
      return res.status(400).json({
        status: 'error',
        message: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch records'
    });
  }
};

// Create venues from Airtable records
exports.createVenuesFromAirtable = async (req, res) => {
  try {
    const { records } = req.body;
    const successes = [];
    const errors = [];

    for (const record of records) {
      try {
        validateAirtableData([record]);
        const venue = {
          name: record.fields.Name,
          location: record.fields.Address,
          status: 'pending',
          images: [
            config.baseUrl + "/uploads/default-venue.png"
          ],
        };
        if (record.fields.City) venue.city = record.fields.City;
        if (record.fields.State) venue.state = record.fields.State;
        if (record.fields.Website) venue.website = record.fields.Website;
        if (record.fields.Phone) venue.phone = record.fields.Phone;
        const createdVenue = await Venue.create(venue);
        successes.push({ id: record.id, venue: createdVenue });
      } catch (err) {
        errors.push({ id: record.id, error: err.message });
      }
    }

    res.json({
      status: 'success',
      message: 'Venues processed',
      data: {
        successes,
        errors,
      },
    });
  } catch (error) {
    console.error('Error creating venues:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create venues',
    });
  }
};

// Disconnect (delete) Airtable connection for the current user
exports.disconnectAirtable = async (req, res) => {
  try {
    const result = await Airtable.deleteOne({ user: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ status: 'error', message: 'No Airtable connection found to delete.' });
    }
    res.json({ status: 'success', message: 'Airtable connection disconnected.' });
  } catch (error) {
    console.error('Error disconnecting Airtable:', error);
    res.status(500).json({ status: 'error', message: 'Failed to disconnect Airtable.' });
  }
}; 