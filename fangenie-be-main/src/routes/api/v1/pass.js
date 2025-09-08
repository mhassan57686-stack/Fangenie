const express = require("express");
const router = express.Router();
const {
  createPass,
  getPasses,
  getPassById,
  updatePass,
  deletePass,
  sendPassesToEmails,
  getPassUsageStats,
  getPassVerificationInfo,
  verifyPass,
} = require("../../../controllers/pass.controller");
const auth = require('@middlewares/auth');
// Create a new pass
router.post("/",auth.required, auth.superAdmin, createPass);

// Get all passes with pagination and filters
router.get("/", auth.required, auth.superAdmin, getPasses);

// Get pass by ID
router.get("/:id", auth.required, auth.superAdmin, getPassById);

// Update pass
router.patch("/:id", auth.required, auth.superAdmin, updatePass);

// Delete pass
router.delete("/:id", auth.required, auth.superAdmin, deletePass);

// Send passes to emails
router.post("/:id/send-emails", auth.required, auth.superAdmin, sendPassesToEmails);

// Get pass usage statistics
router.get("/:id/stats", auth.required, auth.superAdmin, getPassUsageStats);

// Get pass verification info for specific email
router.get("/:id/verify-info/:email", auth.required, getPassVerificationInfo);

// Verify pass for specific email
router.post("/:id/verify/:email", auth.required,auth.scanner, verifyPass);

module.exports = router;
