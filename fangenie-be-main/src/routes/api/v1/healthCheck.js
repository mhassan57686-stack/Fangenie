const express = require("express");
const router = express.Router();
const { healthCheck } = require("@/controllers/healthCheck.controller");

/**
 * @swagger
 * tags:
 *   name: Health
 *   description: API health check endpoints
 */

/**
 * @swagger
 * /api/v1/health-check:
 *   get:
 *     summary: Check API health status
 *     description: Returns the current health status of the API
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: API is healthy and running
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: 2024-03-20T12:00:00.000Z
 *                 environment:
 *                   type: string
 *                   example: development
 */
router.get("/", healthCheck);

module.exports = router;
