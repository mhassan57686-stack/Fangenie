const {
  getBookingById,
  createCheckoutSession,
  deleteBooking,
  releaseSeat,
  getCompletedBookings,
  getUserTransactions,
  createPaymentIntentMobile,
  getBookingBySessionId,
  verifyTicket,
  verifyTicketInfo,
  sendTicketEmail,
  downloadTicket,
  confirmPayment,
  transferSeat,
  getRefundTicketInfo,
  refundTicket,
  createRefundRequest,
  getBookingBySlug
} = require("@/controllers/booking.controller");
const express = require("express");
const router = express.Router();
const auth = require("@middlewares/auth");

router.route("/slug/:slug").get(getBookingBySlug);
router.route("/:bookingId").get(getBookingById);
router
.route("/:bookingId/create-checkout-session")
.post(createCheckoutSession);
router.route("/:bookingId").delete(deleteBooking);
router.route("/:bookingId/seat/:seatId").delete(releaseSeat);
router.route("/completed/:userId").get(auth.required, getCompletedBookings);
router.route("/transactions/:userId").get(auth.required, getUserTransactions);
router.route("/session/:sessionId").get(getBookingBySessionId);
router.route("/verify/:bookingId/seat/:seatId").get(verifyTicketInfo);
router.route("/verify/:bookingId/seat/:seatId").post(auth.required, auth.scanner, verifyTicket);
router.route("/:bookingId/send-ticket").post(sendTicketEmail);
router.route("/:bookingId/download-ticket").get(downloadTicket);
router.route("/confirm-payment").post(confirmPayment);
router.route("/:bookingId/payment-intent-mobile").post(auth.optional, createPaymentIntentMobile);
router.route("/transfer/:bookingId/seat").post(auth.required, auth.scanner, transferSeat);
router.route("/refund/:bookingId/seat/:seatId").get(auth.required, auth.scanner, getRefundTicketInfo);
// router.route("/refund/:bookingId/seat/:seatId").post(auth.required, auth.scanner, refundTicket);
router.route("/refund-request/:bookingId/seat/:seatId").post(auth.required, auth.scanner, createRefundRequest);



module.exports = router;
