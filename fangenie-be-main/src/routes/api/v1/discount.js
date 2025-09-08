const express = require('express');
const router = express.Router();
const discountController = require('../../../controllers/discount.controller');
const auth = require('@middlewares/auth');


// Create a new discount code (Admin only)
router.post('/', auth.required, auth.superAdmin, discountController.createDiscountCode);

// Get all discount codes (superAdmin only)
router.get('/', auth.required, auth.superAdmin, discountController.getDiscountCodes);

// Get discount code by ID (superAdmin only)
router.get('/:id', auth.required, auth.superAdmin, discountController.getDiscountCodeById);

// Update discount code (superAdmin only)
router.put('/:id', auth.required, auth.superAdmin, discountController.updateDiscountCode);

// Delete discount code (superAdmin only)
router.delete('/:id', auth.required, auth.superAdmin, discountController.deleteDiscountCode);

// Validate discount code (Public)
router.post('/validate',  discountController.validateDiscountCode);

// Validate discount code and add user ID (Authenticated users only)
router.post('/validate-and-apply', auth.required, discountController.validateDiscountCodeAndAddUserIdAPI);

// Remove discount code usage (Authenticated users only)
router.post('/remove-usage', auth.required, discountController.removeDiscountCodeUsage);

module.exports = router;
