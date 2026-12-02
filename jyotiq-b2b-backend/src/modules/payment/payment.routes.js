const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const paymentController = require('./payment.controller');

const router = express.Router();

// Public — verified by Razorpay signature, not by user auth.
router.post('/webhooks/razorpay', paymentController.handleRazorpayWebhook);

router.post('/orders', authMiddleware, paymentController.createOrder);
router.post('/verify', authMiddleware, paymentController.verifyPayment);
router.get('/orders/:orderId/status', authMiddleware, paymentController.getOrderStatus);

module.exports = router;
