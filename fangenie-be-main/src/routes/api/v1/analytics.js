const {
  getTotalRegisteredUsers,
  getTotalEvents,
  getTotalTicketsSold,
  getTotalSales,
  getMonthlyTicketSales,
  getTopPerformingEvents,
  getTopTrendingEvent,
  getAllEvents,
  // New CSV report controllers
  getEventsReportCSV,
  getUserDemographicsReportCSV,
  getTransactionsReportCSV,
  getVenuesReportCSV,
  getDiscountCodesReportCSV,
  getRefundsReportCSV,
  getDailySalesReportCSV
} = require("@/controllers/analytics.controller");
const express = require("express");
const router = express.Router();
const auth = require("@middlewares/auth");

// Analytics routes - all require admin authentication
router.route("/users/total").get(auth.required, auth.admin, getTotalRegisteredUsers);
router.route("/events/total").get(auth.required, auth.admin, getTotalEvents);
router.route("/tickets/total").get(auth.required, auth.admin, getTotalTicketsSold);
router.route("/sales/total").get(auth.required, auth.admin, getTotalSales);
router.route("/tickets/monthly").get(auth.required, auth.admin, getMonthlyTicketSales);
router.route("/events/top-performing").get(auth.required, auth.admin, getTopPerformingEvents);
router.route("/events/trending").get(auth.required, auth.admin, getTopTrendingEvent);
router.route("/events/all").get(auth.required, auth.admin, getAllEvents);

// New CSV Report routes
router.route("/reports/events-csv").get(auth.required, auth.admin, getEventsReportCSV);
router.route("/reports/users-csv").get(auth.required, auth.admin, getUserDemographicsReportCSV);
router.route("/reports/transactions-csv").get(auth.required, auth.admin, getTransactionsReportCSV);
router.route("/reports/venues-csv").get(auth.required, auth.admin, getVenuesReportCSV);
router.route("/reports/discount-codes-csv").get(auth.required, auth.admin, getDiscountCodesReportCSV);
router.route("/reports/refunds-csv").get(auth.required, auth.admin, getRefundsReportCSV);
router.route("/reports/daily-sales-csv").get(auth.required, auth.admin, getDailySalesReportCSV);



module.exports = router;
