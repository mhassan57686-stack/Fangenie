const DiscountCode = require("../models/DiscountCode");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");

// Create a new discount code
exports.createDiscountCode = async (req, res) => {
  try {
    const {
      code,
      type,
      value,
      usageLimitPerUser,
      totalUsageLimit,
      validFrom,
      validUntil,
      isActive,
    } = req.body;

    // Check if discount code already exists
    const existingCode = await DiscountCode.findOne({ code });
    if (existingCode) {
      return res.status(400).json({
        status: "error",
        message: "Discount code already exists",
      });
    }

    const discountCode = new DiscountCode({
      code,
      type,
      value,
      usageLimitPerUser,
      totalUsageLimit,
      validFrom,
      validUntil,
      isActive,
    });

    await discountCode.save();
    res.status(201).json(discountCode);
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Get all discount codes
exports.getDiscountCodes = async (req, res) => {
  try {
    const discountCodes = await DiscountCode.find();
    res.status(200).json({
      status: "success",
      message: "Discount codes fetched successfully",
      data: discountCodes,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Get discount code by ID
exports.getDiscountCodeById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid discount code ID",
      });
    }

    const discountCode = await DiscountCode.findById(id);
    if (!discountCode) {
      return res.status(404).json({
        status: "error",
        message: "Discount code not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Discount code fetched successfully",
      data: discountCode,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Update discount code
exports.updateDiscountCode = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid discount code ID",
      });
    }

    const {
      code,
      type,
      value,
      usageLimitPerUser,
      totalUsageLimit,
      validFrom,
      validUntil,
      isActive,
    } = req.body;

    // Check if new code already exists (if code is being changed)
    if (code) {
      const existingCode = await DiscountCode.findOne({
        code,
        _id: { $ne: id },
      });
      if (existingCode) {
        return res.status(400).json({
          status: "error",
          message: "Discount code already exists",
        });
      }
    }

    const updatedDiscountCode = await DiscountCode.findByIdAndUpdate(
      id,
      {
        code,
        type,
        value,
        usageLimitPerUser,
        totalUsageLimit,
        validFrom,
        validUntil,
        isActive,
      },
      { new: true }
    );

    if (!updatedDiscountCode) {
      return res.status(404).json({
        status: "error",
        message: "Discount code not found",
      });
    }

    res.status(200).json(updatedDiscountCode);
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Delete discount code
exports.deleteDiscountCode = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid discount code ID",
      });
    }

    const deletedDiscountCode = await DiscountCode.findByIdAndDelete(id);
    if (!deletedDiscountCode) {
      return res.status(404).json({
        status: "error",
        message: "Discount code not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Discount code deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// Validate discount code
exports.validateDiscountCode = async (req, res) => {
  try {
    const { code } = req.body;
    // const userId = req.user.id;

    // if (!userId) {
    //   return res.status(401).json({
    //     status: "error",
    //     message: "User must be authenticated to validate discount code",
    //   });
    // }

    const discountCode = await DiscountCode.findOne({ code });

    if (!discountCode) {
      return res.status(404).json({
        status: "error",
        message: "Invalid discount code",
      });
    }

    // Check if discount code is active
    if (!discountCode.isActive) {
      return res.status(400).json({
        status: "error",
        message: "Discount code is inactive",
      });
    }
    
    // Check validity period
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const validFromDate = new Date(discountCode.validFrom.getFullYear(), discountCode.validFrom.getMonth(), discountCode.validFrom.getDate());
    const validUntilDate = new Date(discountCode.validUntil.getFullYear(), discountCode.validUntil.getMonth(), discountCode.validUntil.getDate());
    
    if (today < validFromDate || today > validUntilDate) {
      return res.status(400).json({
        status: "error",
        message: "Discount code is not valid at this time",
      });
    }

    // Check total usage limit
    const totalUsage = discountCode.usedBy.reduce(
      (sum, user) => sum + user.usageCount,
      0
    );
    if (totalUsage >= discountCode.totalUsageLimit) {
      return res.status(400).json({
        status: "error",
        message: "Discount code usage limit reached",
      });
    }

    // Only check per-user usage limit if user is authenticated
    // if (userId) {
    //   const userUsage = discountCode.usedBy.find(
    //     (usage) => usage.user.toString() === userId.toString()
    //   );
    //   if (userUsage && userUsage.usageCount >= discountCode.usageLimitPerUser) {
    //     return res.status(400).json({
    //       status: "error",
    //       message: "You have reached your usage limit for this code",
    //     });
    //   }
    // }

    // If user is authenticated, update usage count
    // if (userId) {
    //   const userUsage = discountCode.usedBy.find(
    //     (usage) => usage.user.toString() === userId.toString()
    //   );
    //   if (userUsage) {
    //     userUsage.usageCount += 1;
    //   } else {
    //     discountCode.usedBy.push({
    //       user: userId,
    //       usageCount: 1,
    //     });
    //   }
  
    // await discountCode.save();
    

    res.status(200).json({
      valid: true,
      discountCode: {
        type: discountCode.type,
        value: discountCode.value,
        id: discountCode._id,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};


exports.validateDiscountCodeAndAddUserId = async (code, userId) => {
  try {


    if (!userId) {
      throw new Error("User must be authenticated to validate discount code");
    }

    const discountCode = await DiscountCode.findOne({ code });

    if (!discountCode) {
      throw new Error("Invalid discount code");
    }

    // Check if discount code is active
    if (!discountCode.isActive) {
      throw new Error("Discount code is inactive");
    }
    
    // Check validity period
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const validFromDate = new Date(discountCode.validFrom.getFullYear(), discountCode.validFrom.getMonth(), discountCode.validFrom.getDate());
    const validUntilDate = new Date(discountCode.validUntil.getFullYear(), discountCode.validUntil.getMonth(), discountCode.validUntil.getDate());
    
    if (today < validFromDate || today > validUntilDate) {
       throw new Error("Discount code is not valid at this time");
    }

    // Check total usage limit
    const totalUsage = discountCode.usedBy.reduce(
      (sum, user) => sum + user.usageCount,
      0
    );
    if (totalUsage >= discountCode.totalUsageLimit) {
      throw new Error("Discount code usage limit reached");
    }

    // Only check per-user usage limit if user is authenticated
    if (userId) {
      const userUsage = discountCode.usedBy.find(
        (usage) => usage.user.toString() === userId.toString()
      );
      if (userUsage && userUsage.usageCount >= discountCode.usageLimitPerUser) {
        throw new Error("You have reached your usage limit for this code");
      }
    }

    // If user is authenticated, update usage count
    if (userId) {
      const userUsage = discountCode.usedBy.find(
        (usage) => usage.user.toString() === userId.toString()
      );
      if (userUsage) {
        userUsage.usageCount += 1;
      } else {
        discountCode.usedBy.push({
          user: userId,
          usageCount: 1,
        });
      }
    }
    await discountCode.save();

  } catch (error) {
    throw error;
  }
};


// Remove discount code usage
exports.removeDiscountCodeUsage = async (req, res) => {
  try {
    const { code, bookingId } = req.body;
    const userId = req.user.id;
    console.log(userId);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "User must be authenticated to remove discount code usage",
      });
    }

    const discountCode = await DiscountCode.findOne({ code });

    if (!discountCode) {
      return res.status(404).json({
        status: "error",
        message: "Discount code not found",
      });
    }

    // Find and remove user usage
    const userUsageIndex = discountCode.usedBy.findIndex(
      (usage) => usage.user.toString() === userId.toString()
    );

    if (userUsageIndex !== -1) {
      // Decrease usage count by 1
      discountCode.usedBy[userUsageIndex].usageCount -= 1;
    
      // If usage count becomes 0, remove the user entry completely
      if (discountCode.usedBy[userUsageIndex].usageCount <= 0) {
        discountCode.usedBy.splice(userUsageIndex, 1);
      }

      await discountCode.save();
    }
    //update the discount code in the booking
    const booking = await Booking.findById(bookingId);
    if (booking) {
      booking.discountId = null;
      await booking.save();
    }

    res.status(200).json({
      status: "success",
      message: "Discount code usage removed successfully",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.validateDiscountCodeAndAddUserIdAPI = async (req, res) => {
  try {
    const { code, bookingId } = req.body;
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "User must be authenticated to validate discount code",
      });
    }

    const discountCode = await DiscountCode.findOne({ code });

    if (!discountCode) {
      return res.status(404).json({
        status: "error",
        message: "Invalid discount code",
      });
    }

    // Check if discount code is active
    if (!discountCode.isActive) {
      return res.status(400).json({
        status: "error",
        message: "Discount code is inactive",
      });
    }
    
    // Check validity period
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const validFromDate = new Date(discountCode.validFrom.getFullYear(), discountCode.validFrom.getMonth(), discountCode.validFrom.getDate());
    const validUntilDate = new Date(discountCode.validUntil.getFullYear(), discountCode.validUntil.getMonth(), discountCode.validUntil.getDate());
    
    if (today < validFromDate || today > validUntilDate) {
      return res.status(400).json({
        status: "error",
        message: "Discount code is not valid at this time",
      });
    }

    // Check total usage limit
    const totalUsage = discountCode.usedBy.reduce(
      (sum, user) => sum + user.usageCount,
      0
    );
    if (totalUsage >= discountCode.totalUsageLimit) {
      return res.status(400).json({
        status: "error",
        message: "Discount code usage limit reached",
      });
    }

    // Check per-user usage limit
    const userUsage = discountCode.usedBy.find(
      (usage) => usage.user.toString() === userId.toString()
    );
    if (userUsage && userUsage.usageCount >= discountCode.usageLimitPerUser) {
      return res.status(400).json({
        status: "error",
        message: "You have reached your usage limit for this code",
      });
    }

    // Update usage count
    if (userUsage) {
      userUsage.usageCount += 1;
    } else {
      discountCode.usedBy.push({
        user: userId,
        usageCount: 1,
      });
    }
    await discountCode.save();

    //update the discount code in the booking
    const booking = await Booking.findById(bookingId);
    if (booking) {
      booking.discountId = discountCode._id;
      await booking.save();
    }
    res.status(200).json({
      status: "success",
      message: "Discount code validated and applied successfully",
      discountCode: {
        id: discountCode._id,
        code: discountCode.code,
        type: discountCode.type,
        value: discountCode.value,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};
