const express = require('express');
const router = express.Router();
const airtableController = require('@controllers/airtable.controller');
const auth = require('@middlewares/auth');

/**
 * @swagger
 * tags:
 *   name: Airtable
 *   description: Airtable integration endpoints
 */

/**
 * @swagger
 * /api/v1/airtable/auth-url:
 *   get:
 *     summary: Get Airtable OAuth authorization URL
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authorization URL and state
 *       401:
 *         description: Unauthorized
 */
router.get('/auth-url', auth.required, airtableController.getAuthUrl);

/**
 * @swagger
 * /api/v1/airtable/callback:
 *   get:
 *     summary: Handle Airtable OAuth callback
 *     tags: [Airtable]
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: state
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: OAuth callback handled successfully
 *       400:
 *         description: Invalid state or code
 */
router.get('/callback', airtableController.handleCallback);

/**
 * @swagger
 * /api/v1/airtable/refresh-token:
 *   post:
 *     summary: Refresh Airtable access token
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Airtable connection not found
 */
router.post('/refresh-token', auth.required, airtableController.refreshToken);

/**
 * @swagger
 * /api/v1/airtable/bases:
 *   get:
 *     summary: Get list of Airtable bases
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of bases
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Airtable connection not found
 */
router.get('/bases', auth.required, airtableController.getBases);

/**
 * @swagger
 * /api/v1/airtable/bases/{baseId}/tables:
 *   get:
 *     summary: Get tables for a specific base
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: baseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of tables
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Base not found
 */
router.get('/bases/:baseId/tables', auth.required, airtableController.getTables);

/**
 * @swagger
 * /api/v1/airtable/bases/{baseId}/tables/{tableId}/records:
 *   get:
 *     summary: Get records from a specific table
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: baseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: tableId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of records
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Table not found
 */
router.get('/bases/:baseId/tables/:tableId/records', auth.required, airtableController.getRecords);

/**
 * @swagger
 * /api/v1/airtable/venues:
 *   post:
 *     summary: Create venues from Airtable records
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - records
 *             properties:
 *               records:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - fields
 *                   properties:
 *                     fields:
 *                       type: object
 *                       required:
 *                         - Name
 *                         - Address
 *                         - City
 *                         - State
 *                         - Website
 *                         - Phone
 *     responses:
 *       200:
 *         description: Venues created successfully
 *       400:
 *         description: Invalid record format
 *       401:
 *         description: Unauthorized
 */
router.post('/venues', auth.required, airtableController.createVenuesFromAirtable);

/**
 * @swagger
 * /api/v1/airtable/check-connection:
 *   get:
 *     summary: Check if user has active Airtable connection
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Connection status
 *       401:
 *         description: Unauthorized
 */
router.get('/check-connection', auth.required, airtableController.checkConnection);

/**
 * @swagger
 * /api/v1/airtable/disconnect:
 *   post:
 *     summary: Disconnect (delete) Airtable connection for the current user
 *     tags: [Airtable]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Airtable connection disconnected
 *       404:
 *         description: No Airtable connection found
 *       500:
 *         description: Failed to disconnect Airtable
 */
router.post('/disconnect', auth.required, airtableController.disconnectAirtable);

module.exports = router; 