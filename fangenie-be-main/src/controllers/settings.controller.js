const User = require("@models/User");
const bcrypt = require("bcryptjs");
const notificationService = require("../services/notification.service");

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        status: "error",
        message: "Current password is incorrect",
      });
    }

    // check if new password is the same as the current password
    if (newPassword === currentPassword) {
      return res.status(400).json({
        status: "error",
        message: "New password can't be the same as the current password",
      });
    }
    // Update password
    user.password = newPassword;
    await user.save();

    //send notification to user
    await notificationService.createPasswordChangedNotification(userId);

    res.json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

/**
 * Update user profile
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, profilePhoto } = req.body;
    const userId = req.user.id;

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Update fields if provided
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (profilePhoto) user.profilePhoto = profilePhoto;

    // Save updated user
    await user.save();

    res.json({
      status: "success",
      data: {
        user: user.toAuthJSON(),
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};
