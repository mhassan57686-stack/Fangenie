const express = require("express");
const router = express.Router();
const auth = require("@middlewares/auth");
const referralController = require("../../../controllers/referral.controller");
const paypalController = require("../../../controllers/paypal.controller");

// Generate referral link for an event
router
  .route("/generate")
  .post(auth.required, referralController.generateReferralLink);

// Get all user's referral links
router.route("/").get(auth.required, referralController.getUserReferralLinks);

// Get referral link for specific event
router
  .route("/event/:eventId")
  .get(auth.required, referralController.getEventReferralLink);

// Send referral link via email
router
  .route("/send-email")
  .post(auth.required, referralController.sendReferralEmail);

// getUserCommissions
router
  .route("/getUserCommissions")
  .get(auth.required, referralController.getUserCommissions);

// withdraw
router
  .route("/withdraw")
  .post(auth.required, paypalController.withdraw);

// getUserWallet
router
  .route("/getUserWallet")
  .get(auth.required, referralController.getUserWallet);

// getUserWithdrawalLogs
router
  .route("/getUserWithdrawalLogs")
  .get(auth.required, referralController.getUserWithdrawalLogs);

// CSV Report routes
router
  .route("/reports/commissions-csv")
  .get(auth.required, referralController.getAffiliateCommissionsReportCSV);

router
  .route("/reports/withdrawal-logs-csv")
  .get(auth.required, referralController.getWithdrawalLogsReportCSV);

module.exports = router;
