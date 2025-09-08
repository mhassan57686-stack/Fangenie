const express = require("express");
const router = express.Router();

// Import all route files
const healthCheckRoutes = require('./healthCheck');
const authRoutes = require('./auth');
const adminRoutes = require('./admin');
const settingsRoutes = require('./settings');
const uploadRoutes = require('./upload');
const venueRoutes = require('./venue');
const airtableRoutes = require('./airtable');
const eventRoutes = require('./event');
const bookingRoutes = require('./booking');
const discountRoutes = require('./discount');
const passRoutes = require('./pass');
const analyticsRoutes = require('./analytics');
const walletRoutes = require('./wallet');
const referralRoutes = require("./referral");
const notificationRoutes = require('./notifications');

// Combine all routes
router.use('/health-check', healthCheckRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/settings', settingsRoutes);
router.use('/upload', uploadRoutes);
router.use('/venue', venueRoutes);
router.use('/airtable', airtableRoutes);
router.use('/event', eventRoutes);
router.use('/booking', bookingRoutes);
router.use('/discount', discountRoutes);
router.use('/pass', passRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/wallet', walletRoutes);
router.use('/referral', referralRoutes);
router.use('/notification', notificationRoutes);



module.exports = router;
