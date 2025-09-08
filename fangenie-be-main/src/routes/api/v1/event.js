const {
  addEvent,
  getEventById,
  getAllEvents,
  getAllEventsForAdmin,
  deleteEvent,
  updateEvent,
  updateHeroStatus,
  getFeaturedEvents,
  getHeroEvent,
  checkAndLockSeats,
  toggleFavorite,
  getFavoriteEvents,
  getEventRecommendations,
  getCategories,
  addCategory,
  getCategoryById,
  deleteCategory,
  updateCategory,
  getEventBySlug,
  getFavoriteEventById,
  getAffiliateEvents,
} = require("@/controllers/event.controller");
const express = require("express");
const router = express.Router();
const auth = require("@middlewares/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     Event:
 *       type: object
 *       required:
 *         - name
 *         - phone
 *         - website
 *         - date
 *         - address
 *         - city
 *         - state
 *         - zipcode
 *         - description
 *         - galleryImages
 *         - artists
 *         - category
 *       properties:
 *         venueId:
 *           type: string
 *           description: Reference to the venue
 *         name:
 *           type: string
 *           description: Name of the event
 *         phone:
 *           type: string
 *           description: Contact phone number
 *         website:
 *           type: string
 *           description: Event website URL
 *         date:
 *           type: string
 *           format: date-time
 *           description: Event date and time
 *         address:
 *           type: string
 *           description: Event venue address
 *         city:
 *           type: string
 *           description: City where event is held
 *         state:
 *           type: string
 *           description: State where event is held
 *         zipcode:
 *           type: string
 *           description: ZIP code of the venue
 *         description:
 *           type: string
 *           description: Detailed event description
 *         galleryImages:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of gallery image URLs
 *         artists:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Artist name
 *               description:
 *                 type: string
 *                 description: Artist description
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of artist image URLs
 *         selectedSeatMap:
 *           type: object
 *           description: Selected seat map configuration
 *         seatmaps:
 *           type: array
 *           description: Array of available seat maps
 *         schedule:
 *           type: array
 *           description: Event schedule details
 *         category:
 *           type: string
 *           description: Event category
 *         isFeatured:
 *           type: boolean
 *           description: Whether the event is featured
 *           default: false
 *         isHero:
 *           type: boolean
 *           description: Whether the event is a hero event
 *           default: false
 */

/**
 * @swagger
 * /api/v1/events:
 *   get:
 *     summary: Get all events with optional filtering
 *     tags: [Events]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for event name or description
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *         description: Filter by city or state
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by event category
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: List of events retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 total:
 *                   type: integer
 *                 currentPage:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 *       500:
 *         description: Server error
 *   post:
 *     summary: Create a new event
 *     tags: [Events]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Event'
 *     responses:
 *       201:
 *         description: Event created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/events/{id}:
 *   get:
 *     summary: Get event by ID
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Event'
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 *   delete:
 *     summary: Delete an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       201:
 *         description: Event deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid event ID
 *       500:
 *         description: Server error
 *   patch:
 *     summary: Update an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Event'
 *     responses:
 *       200:
 *         description: Event updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/events/featured:
 *   get:
 *     summary: Get all featured events
 *     tags: [Events]
 *     responses:
 *       200:
 *         description: Featured events retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 total:
 *                   type: integer
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/events/hero:
 *   get:
 *     summary: Get the current hero event
 *     tags: [Events]
 *     responses:
 *       200:
 *         description: Hero event retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       404:
 *         description: No hero event found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/events/recommendations:
 *   get:
 *     summary: Get personalized event recommendations based on user preferences
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of recommendations to return
 *     responses:
 *       200:
 *         description: Event recommendations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 total:
 *                   type: integer
 *                 criteria:
 *                   type: object
 *                   properties:
 *                     categories:
 *                       type: array
 *                       items:
 *                         type: string
 *                     states:
 *                       type: array
 *                       items:
 *                         type: string
 *                     cities:
 *                       type: array
 *                       items:
 *                         type: string
 *                     artistNames:
 *                       type: array
 *                       items:
 *                         type: string
 *       401:
 *         description: Unauthorized - User not authenticated
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/events/{id}/hero:
 *   patch:
 *     summary: Update hero status of an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isHero
 *             properties:
 *               isHero:
 *                 type: boolean
 *                 description: Whether to set this event as hero
 *     responses:
 *       200:
 *         description: Hero status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Event'
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */

// Base routes
router.route("/").get(getAllEvents).post(auth.required, auth.admin, addEvent);
router.route("/admin").get(auth.required, auth.admin, getAllEventsForAdmin);

// Static routes (must come before :id routes)
router.route("/featured").get(getFeaturedEvents);
router.route("/hero").get(getHeroEvent);
router.route("/favorites").get(auth.required, getFavoriteEvents);
router.route("/recommendations").get(auth.required, getEventRecommendations);
router.route("/category").get(getCategories).post(auth.required, auth.admin, addCategory);
router.route("/slug/:slug").get(getEventBySlug);
router.route("/affiliate").get(getAffiliateEvents);
// ID-based routes
router.route("/:id/favorite").get(auth.required, getFavoriteEventById); //get favorite event by id
router.route("/:id/favorite").post(auth.required, toggleFavorite);
router.route("/:id/hero").patch(auth.required, auth.admin, updateHeroStatus);
router
  .route("/:id")
  .get(getEventById)
  .delete(auth.required, auth.admin, deleteEvent)
  .patch(auth.required, auth.admin, updateEvent);
router.post("/:eventId/check-and-lock-seats", auth.optional, checkAndLockSeats);

//category routes
router
  .route("/category/:id")
  .get(getCategoryById)
  .delete(auth.required, auth.admin, deleteCategory)
  .patch(auth.required, auth.admin, updateCategory);

module.exports = router;
