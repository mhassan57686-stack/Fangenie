const express = require('express');
const router = express.Router();
const adminController = require('@controllers/admin.controller');
const auth = require('@middlewares/auth');

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin management endpoints
 */

/**
 * @swagger
 * /api/v1/admin/users:
 *   get:
 *     summary: List all users
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for email, first name, or last name
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, suspended]
 *         description: Filter by user status
 *     responses:
 *       200:
 *         description: List of users
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/users', auth.required, auth.superAdmin, adminController.listUsers);

/**
 * @swagger
 * /api/v1/admin/admins:
 *   get:
 *     summary: List all admins
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for email, first name, or last name
 *     responses:
 *       200:
 *         description: List of admins
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/admins', auth.required, auth.superAdmin, adminController.listAdmins);

/**
 * @swagger
 * /api/v1/admin/scanners:
 *   get:
 *     summary: List all scanners
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for email, first name, or last name
 *     responses:
 *       200:
 *         description: List of scanners
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/scanners', auth.required, auth.superAdmin, adminController.listScanners);

/**
 * @swagger
 * /api/v1/admin/add-admin:
 *   post:
 *     summary: Create a new admin user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *             properties:
 *               firstName:
 *                 type: string
 *                 description: Admin's first name
 *               lastName:
 *                 type: string
 *                 description: Admin's last name
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Admin's email address
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Admin's password (min 6 characters)
 *     responses:
 *       201:
 *         description: Admin created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       409:
 *         description: Email already exists
 */
router.post('/add-admin', auth.required, auth.superAdmin, adminController.addAdmin);

/**
 * @swagger
 * /api/v1/admin/toggle-admin:
 *   post:
 *     summary: Toggle admin role for a user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Admin role toggled successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.post('/toggle-admin', auth.required, auth.superAdmin, adminController.toggleAdmin);

/**
 * @swagger
 * /api/v1/admin/block-user:
 *   post:
 *     summary: Block a user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - reason
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: User blocked successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.post('/block-user', auth.required, auth.superAdmin, adminController.blockUser);

/**
 * @swagger
 * /api/v1/admin/unblock-user:
 *   post:
 *     summary: Unblock a previously blocked user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: User unblocked successfully
 *       400:
 *         description: User is not blocked
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.post('/unblock-user', auth.required, auth.superAdmin, adminController.unblockUser);

/**
 * @swagger
 * /api/v1/admin/delete-user:
 *   post:
 *     summary: Delete a user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.post('/delete-user', auth.required, auth.superAdmin, adminController.deleteUser);

/**
 * @swagger
 * /api/v1/admin/transactions:
 *   get:
 *     summary: Get all transactions
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all transactions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date:
 *                         type: string
 *                         format: date-time
 *                       eventName:
 *                         type: string
 *                       amount:
 *                         type: number
 *                       status:
 *                         type: string
 *                       customerEmail:
 *                         type: string
 *                       paymentMethod:
 *                         type: string
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/transactions', auth.required, auth.admin, adminController.getTransactions);

router.post('/add-scanner', auth.required, auth.superAdmin, adminController.addScanner);

// Refund request management routes
router.get('/refund-requests', auth.required, auth.admin, adminController.getRefundRequests);
router.post('/refund-requests/:requestId/approve', auth.required, auth.admin, adminController.approveRefundRequest);
router.post('/refund-requests/:requestId/reject', auth.required, auth.admin, adminController.rejectRefundRequest);

// getReferralStatsPerUser
router
  .route("/getReferralStatsPerUser")
  .get(auth.required, auth.admin, adminController.getReferralStatsPerUser);

// getUserReferralDetails
router
  .route("/getUserReferralDetails/:userId")
  .get(auth.required, auth.admin, adminController.getUserReferralDetails);

// getEventSalesReport
router.get('/getEventSalesReport', auth.required, auth.admin, adminController.getEventSalesReport);

module.exports = router; 