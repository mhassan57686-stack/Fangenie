const {
  addVenue,
  getVenueById,
  getAllVenues,
  deleteVenue,
  updateVenue,
  getVenueEvents,
  getVenueBySlug,
} = require("@/controllers/venue.controller");
const auth = require("@middlewares/auth");
const express = require("express");
const router = express.Router();

router.route("/").get(getAllVenues).post(auth.required, auth.admin, addVenue);
router.route("/:id").get(getVenueById).delete(auth.required, auth.admin, deleteVenue).patch(auth.required, auth.admin, updateVenue);
router.route("/:id/events").get(getVenueEvents);
router.route("/slug/:slug").get(getVenueBySlug);
module.exports = router;
