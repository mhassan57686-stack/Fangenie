const jwt = require("jsonwebtoken");
const config = require("@config");
const User = require("@models/User");

/**
 * Generate new JWT token
 * @param {Object} user - User object
 * @returns {String} JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
    }
  );
};

/**
 * Get complete user context with fresh token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware
 */
const getUserContext = async (req, res, next) => {
  try {
    // Get user ID from request
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "User ID not found in request",
      });
    }

    // Get complete user data
    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        status: "error",
        message: "User account is not active",
      });
    }

    // Generate new token
    const token = generateToken(user);

    // Return user context
    return res.json({
      status: "success",
      data: {
        user: user.toAuthJSON(),
        token,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

/**
 * Middleware to check if user is authenticated
 */
exports.required = (req, res, next) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "No token provided",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, config.jwtSecret);

    // Add decoded user data to request
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      status: "error",
      message: "Invalid token",
    });
  }
};

/**
 * Middleware to check if user has user role
 */
exports.user = (req, res, next) => {
  if (req.user.role !== "user") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. User role required.",
    });
  }
  next();
};

/**
 * Middleware to check if user has admin role
 */
exports.admin = (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "superAdmin") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. Admin role required.",
    });
  }
  next();
};

/**
 * Middleware to verify tickets
 */
exports.scanner = (req, res, next) => {
  if (req.user.role !== "scanner" && req.user.role !== "admin" && req.user.role !== "superAdmin") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. Scanner role required.",
    });
  }
  next();
};

/**
 * Middleware to check if user has superAdmin role
 */
exports.superAdmin = (req, res, next) => {
  if (req.user.role !== "superAdmin") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. Super Admin role required.",
    });
  }
  next();
};

/**
 * Middleware to optionally authenticate user if token is present
 */
exports.optional = (req, res, next) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(" ")[1];

    if (token) {
      // Verify token
      const decoded = jwt.verify(token, config.jwtSecret);

      // Add decoded user data to request
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      };

      // if superAdmin then send error
      // if (decoded.role === "superAdmin" || decoded.role === "admin" || decoded.role === "scanner") {
      //   return res.json({
      //     success: false,
      //     message: "Access denied. Super Admin can't book seats.",
      //   });
      // }
    }

    next();
  } catch (error) {
    // If token is invalid, just continue without user info
    next();
  }
};

/**
 * Get user context API endpoint
 */
exports.getContext = getUserContext;
