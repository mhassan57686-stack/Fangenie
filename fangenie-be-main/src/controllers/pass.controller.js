const Pass = require("../models/Pass");
const Event = require("../models/Event");
const { sendPassEmail } = require("../utils/email");

// Create a new pass
const createPass = async (req, res) => {
  try {
    const {
      name,
      description,
      type,
      usageLimit,
      validFrom,
      validUntil,
      permissions,
      eventId,
      isActive = true,
    } = req.body;

    // Validate required fields
    if (!name || !description || !type || !usageLimit || !eventId) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: name, description, type, usageLimit, eventId",
      });
    }

    // Create new pass
    const pass = new Pass({
      name,
      description,
      type,
      usageLimit,
      validFrom,
      validUntil,
      permissions: permissions || [],
      eventId,
      isActive,
    });

    const savedPass = await pass.save();

    res.status(201).json({
      success: true,
      message: "Pass created successfully",
      data: savedPass,
    });
  } catch (error) {
    console.error("Error creating pass:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create pass",
      error: error.message,
    });
  }
};

// Get all passes with pagination and filters
const getPasses = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      isActive,
      eventId,
      search,
    } = req.query;

    // Build filter object
    const filter = {};
    if (type) filter.type = type;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (eventId) filter.eventId = eventId;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const passes = await Pass.find(filter)
      .populate("eventId", "name")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const totalPasses = await Pass.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "Passes retrieved successfully",
      data: {
        passes,
        totalPasses,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalPasses / limit),
      },
    });
  } catch (error) {
    console.error("Error getting passes:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get passes",
      error: error.message,
    });
  }
};

// Get pass by ID
const getPassById = async (req, res) => {
  try {
    const { id } = req.params;

    const pass = await Pass.findById(id).populate("eventId", "name");

    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Pass retrieved successfully",
      data: pass,
    });
  } catch (error) {
    console.error("Error getting pass by ID:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get pass",
      error: error.message,
    });
  }
};

// Update pass
const updatePass = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData._id;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const pass = await Pass.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("eventId", "name");

    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Pass updated successfully",
      data: pass,
    });
  } catch (error) {
    console.error("Error updating pass:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update pass",
      error: error.message,
    });
  }
};

// Delete pass
const deletePass = async (req, res) => {
  try {
    const { id } = req.params;

    const pass = await Pass.findByIdAndDelete(id);

    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Pass deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting pass:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete pass",
      error: error.message,
    });
  }
};

// Send passes to emails
const sendPassesToEmails = async (req, res) => {
  try {
    const { id } = req.params;
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Emails array is required",
      });
    }

    const pass = await Pass.findById(id).populate("eventId");
    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    // Check if pass is active
    if (!pass.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot send inactive pass",
      });
    }

    // Check usage limit
    if (emails.length > pass.usageLimit) {
      return res.status(400).json({
        success: false,
        message: `Cannot send to ${emails.length} emails. Pass limit is ${pass.usageLimit}`,
      });
    }

    // Get event details
    const event = pass.eventId;
    if (!event) {
      return res.status(400).json({
        success: false,
        message: "Event not found for this pass",
      });
    }

    // Send emails to all recipients
    const results = [];
    let successCount = 0;
    let failureCount = 0;
    const emailsToSave = [];

    for (const email of emails) {
      try {
        // Generate QR code data for the pass
        const qrCodeData = {
          passId: pass._id,
          email: email,
        };

        // Send pass email
        await sendPassEmail(
          email,
          pass,
          event,
          JSON.stringify(qrCodeData)
        );

        emailsToSave.push({
          email,
          sentAt: new Date(),
          status: 'sent'
        });

        results.push({
          email,
          status: "success",
          message: "Pass sent successfully",
        });

        successCount++;
      } catch (error) {
        console.error(`Failed to send pass to ${email}:`, error);
        results.push({
          email,
          status: "failed",
          message: error.message,
        });
        failureCount++;
      }
    }

    // Update pass with sent emails
    pass.sentEmails = [...(pass.sentEmails || []), ...emailsToSave];
    await pass.save();

    res.status(200).json({
      success: true,
      message: `Pass sending completed. Success: ${successCount}, Failed: ${failureCount}`,
      data: {
        results,
        successCount,
        failureCount,
        totalEmails: emails.length,
      },
    });
  } catch (error) {
    console.error("Error sending passes to emails:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send passes to emails",
      error: error.message,
    });
  }
};

// Get pass usage statistics
const getPassUsageStats = async (req, res) => {
  try {
    const { id } = req.params;

    const pass = await Pass.findById(id);
    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    // TODO: Implement actual usage statistics
    // This would typically query a separate collection that tracks pass usage
    const stats = {
      totalSent: 0,
      totalUsed: 0,
      remainingUses: pass.usageLimit,
      lastUsed: null,
      usageHistory: []
    };

    res.status(200).json({
      success: true,
      message: "Pass usage statistics retrieved successfully",
      data: stats
    });

  } catch (error) {
    console.error("Error getting pass usage stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get pass usage statistics",
      error: error.message,
    });
  }
};

// Get pass verification info for specific email
const getPassVerificationInfo = async (req, res) => {
  try {
    const { id, email } = req.params;
  

    const pass = await Pass.findById(id).populate("eventId");
    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    // Find the email in sentEmails array
    const emailEntry = pass.sentEmails.find(entry => entry.email === email);
    if (!emailEntry) {
      return res.status(404).json({
        success: false,
        message: "Email not found in pass recipients",
      });
    }

    // Check if pass is still valid
    const now = new Date();
    const validFromDate = new Date(pass.validFrom);
    const validUntilDate = new Date(pass.validUntil);
    
    if (now < validFromDate || now > validUntilDate) {
      return res.status(400).json({
        status: "error",
        message: "Pass is not valid at this time",
      });
    }

    const verificationData = {
      passId: pass._id,
      passName: pass.name,
      passType: pass.type,
      eventName: pass.eventId?.name || "Unknown Event",
      eventDate: pass.eventId?.startDate || pass.eventId?.date,
      email: email,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      permissions: pass.permissions,
      verified: emailEntry.status === 'verified',
      verifiedAt: emailEntry.verifiedAt,
      verifiedBy: emailEntry.verifiedBy,
    };

    res.status(200).json({
      success: true,
      message: "Pass verification info retrieved successfully",
      data: verificationData,
    });

  } catch (error) {
    console.error("Error getting pass verification info:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get pass verification info",
      error: error.message,
    });
  }
};

// Verify pass for specific email
const verifyPass = async (req, res) => {
  try {
    const { id, email } = req.params;

    const pass = await Pass.findById(id).populate("eventId");
    if (!pass) {
      return res.status(404).json({
        success: false,
        message: "Pass not found",
      });
    }

    // Find the email in sentEmails array
    const emailEntryIndex = pass.sentEmails.findIndex(entry => entry.email === email);
    if (emailEntryIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Email not found in pass recipients",
      });
    }

    const emailEntry = pass.sentEmails[emailEntryIndex];

    // Check if already verified
    if (emailEntry.status === 'verified') {
      return res.status(400).json({
        success: false,
        message: "Pass already verified",
        data: {
          verified: true,
          verifiedAt: emailEntry.verifiedAt,
          verifiedBy: emailEntry.verifiedBy,
        }
      });
    }

    // Check if pass is still valid
    const now = new Date();
    const validFromDate = new Date(pass.validFrom);
    const validUntilDate = new Date(pass.validUntil);
    
    if (now < validFromDate || now > validUntilDate) {
      return res.status(400).json({
        status: "error",
        message: "Pass is not valid at this time",
      });
    }

    // Update the email entry with verification info
    pass.sentEmails[emailEntryIndex] = {
      email: emailEntry.email,
      sentAt: emailEntry.sentAt,
      status: 'verified',
      verifiedAt: new Date(),
      verifiedBy: `${req.user.email}`,
    };

    await pass.save();

    const verificationData = {
      passId: pass._id,
      passName: pass.name,
      passType: pass.type,
      eventName: pass.eventId?.name || "Unknown Event",
      eventDate: pass.eventId?.startDate || pass.eventId?.date,
        email: email,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      permissions: pass.permissions,
      verified: true,
      verifiedAt: pass.sentEmails[emailEntryIndex].verifiedAt,
      verifiedBy: pass.sentEmails[emailEntryIndex].verifiedBy,
    };

    res.status(200).json({
      success: true,
      message: "Pass verified successfully",
      data: verificationData,
    });

  } catch (error) {
    console.error("Error verifying pass:", error);
    res.status(500).json({
      success: false,
      message: "Failed to verify pass",
      error: error.message,
    });
  }
};

module.exports = {
  createPass,
  getPasses,
  getPassById,
  updatePass,
  deletePass,
  sendPassesToEmails,
  getPassUsageStats,
  getPassVerificationInfo,
  verifyPass,
};
