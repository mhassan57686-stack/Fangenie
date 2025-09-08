const express = require('express');
const router = express.Router();
const imageUploader = require('@utils/multer');
const { uploadFile, deleteFile } = require('@controllers/upload.controller');

/**
 * @swagger
 * tags:
 *   name: Upload
 *   description: File upload endpoints
 */

/**
 * @swagger
 * /api/v1/upload:
 *   post:
 *     summary: Upload a file
 *     tags: [Upload]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: File uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     url:
 *                       type: string
 *                       example: http://localhost:8000/uploads/1234567890-file.jpg
 *                     filename:
 *                       type: string
 *                       example: 1234567890-file.jpg
 *       400:
 *         description: No file uploaded
 *       500:
 *         description: Server error
 */
router.post('/', imageUploader.single('file'), uploadFile);

/**
 * @swagger
 * /api/v1/upload/{filename}:
 *   delete:
 *     summary: Remove a file
 *     tags: [Upload]
 *     parameters:
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the file to remove
 *     responses:
 *       200:
 *         description: File removed successfully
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
 *                   example: File removed successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     filename:
 *                       type: string
 *                       example: 1234567890-file.jpg
 *       400:
 *         description: Filename is required
 *       404:
 *         description: File not found
 *       500:
 *         description: Server error
 */
router.delete('/:fileUrl', deleteFile);

module.exports = router; 