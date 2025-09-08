const User = require('@models/User');
const jwt = require('jsonwebtoken');
const config = require('@config');
const crypto = require('crypto');
const admin = require('@config/firebase.config');
const { sendOTPEmail } = require('@utils/email');
const notificationService = require('@services/notification.service');

/**
 * Generate JWT token
 * @param {Object} user - User object
 * @returns {String} JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id,
      email: user.email,
      role: user.role
    }, 
    config.jwtSecret, 
    {
      expiresIn: config.jwtExpiresIn
    }
  );
};

/**
 * Get user context with fresh token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const getContext = async (req, res) => {
  try {
    // Get complete user data
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        status: 'error',
        message: 'User account is not active'
      });
    }

    // Generate new token
    const token = generateToken(user);

    // Return user context
    return res.json({
      status: 'success',
      data: {
        user: user.toAuthJSON(),
        token
      }
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Register a new user
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Email already registered'
      });
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      email,
      password
    });

    const otp = await user.setOTP('email_verification');
    await user.save();
    
    // Send OTP email
    await sendOTPEmail(user, otp, 'email_verification');

    res.status(201).json({
      status: 'success',
      message: 'Registration successful. Please verify your email.',
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Login user
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user and include password
    const user = await User.findOne({ email }).select('+password');

    console.log(user);
    
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        status: 'error',
        message: 'Your account has been blocked'
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        status: 'error',
        code: 'verification_required',
        message: 'Please verify your email first'
      });
    }

    const token = generateToken(user);

    res.json({
      status: 'success',
      data: {
        token,
        user: user.toAuthJSON()
      }
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Verify OTP
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    if (user.otp !== otp) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid OTP'
      });
    }

    if (user.otpExpires < new Date()) {
      return res.status(400).json({
        status: 'error',
        message: 'OTP has expired'
      });
    }

    if (user.otpPurpose === 'email_verification') {
      user.status = 'active';
      user.otp = null;
      user.otpExpires = null;
      await user.save();

      // Send notification for email verification success
      await notificationService.createEmailVerifiedNotification(user._id, user.email);

      res.json({
        status: 'success',
        message: 'Email verified successfully'
      });
    } else if (user.otpPurpose === 'password_reset') {
      const resetToken = await user.generatePasswordResetToken();
      user.otp = null;
      user.otpExpires = null;
      await user.save();

      res.json({
        status: 'success',
        message: 'OTP verified. Please reset your password.',
        data: {
          resetToken
        }
      });
    }
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Resend OTP
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const resendOTP = async (req, res) => {
  try {
    const { email, purpose } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const otp = await user.setOTP(purpose);
    await user.save();
    
    // Send OTP email
    await sendOTPEmail(user, otp, purpose);

    res.json({
      status: 'success',
      message: 'OTP sent successfully'
    });
  } catch (error) {
    console.log(error);
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Forgot password
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const otp = await user.setOTP('password_reset');
    await user.save();
    
    // Send OTP email
    await sendOTPEmail(user, otp, 'password_reset');

    res.json({
      status: 'success',
      message: 'OTP sent to your email'
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Reset password
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid or expired token'
      });
    }

    // Set the new password - this will trigger the pre-save middleware to hash it
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    
    // Save the user - this will trigger password hashing
    await user.save();

    // Send notification for password reset success
    await notificationService.createPasswordResetNotification(user._id);

    res.json({
      status: 'success',
      message: 'Password reset successful'
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Login with Google
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const loginWithGoogle = async (req, res) => {
  try {
    const { email, firstName, lastName, profilePhoto, token } = req.body;

    // Verify Firebase token
    const decodedToken = await admin.auth().verifyIdToken(token);
    if (!decodedToken || decodedToken.email !== email) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid email'
      });
    }

    // Check if user exists
    let user = await User.findOne({ email });

    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        email,
        firstName,
        lastName,
        profilePhoto,
        status: 'active', // Auto-activate Google users
        password: crypto.randomBytes(16).toString('hex') // Random password for Google users
      });
      await user.save();


    } else {
      // Update existing user's profile if needed
      user.firstName = firstName;
      user.lastName = lastName;
      user.profilePhoto = profilePhoto;
      await user.save();
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        status: 'error',
        message: 'Your account has been blocked'
      });
    }

    // Generate JWT token
    const jwtToken = generateToken(user);

    // Return user data and token
    res.json({
      status: 'success',
      data: {
        user: user.toAuthJSON(),
        token: jwtToken
      }
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

/**
 * Set notification token for mobile device
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const setNotificationToken = async (req, res) => {
  try {
    const { notificationToken } = req.body;
    const userId = req.user.id;

    if (!notificationToken) {
      return res.status(400).json({
        status: 'error',
        message: 'Notification token is required'
      });
    }

    // Update user's mobile device token
    const user = await User.findByIdAndUpdate(
      userId,
      { mobileDeviceToken: notificationToken },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.json({
      status: 'success',
      message: 'Notification token updated successfully',
      data: {
        mobileDeviceToken: user.mobileDeviceToken
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

module.exports = {
  register,
  login,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
  getContext,
  loginWithGoogle,
  setNotificationToken
}; 