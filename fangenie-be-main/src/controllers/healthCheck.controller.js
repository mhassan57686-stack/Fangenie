/**
 * Health check controller
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const healthCheck = (req, res) => {
  res.status(200).json({
    status: "success",
    message: "API is healthy and running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
};

module.exports = {
  healthCheck,
};
