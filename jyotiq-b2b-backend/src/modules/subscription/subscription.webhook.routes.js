const express = require('express');
const {handleRazorpayWebhook} = require('./subscription.webhook.controller');

const router = express.Router();

router.post('/razorpay',handleRazorpayWebhook);

module.exports = router;