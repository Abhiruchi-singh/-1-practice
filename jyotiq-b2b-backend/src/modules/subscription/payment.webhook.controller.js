const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const crypto = require('crypto');
const env = require('../../config/env');

const subscriptionRepository = require('./subscription.repository');
const subscriptionService = require('./subscription.service'); // or move logic into repository
const bookingService = require('../astrology-catalog/astrology-catalog.service'); // or move logic into repository

const verifyRazorpayWebhook = (payload, signature) => {
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');

  return expected === signature;
};

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const event = req.body.event;
  const payload = req.body.payload;
  const signature = req.headers['x-razorpay-signature'];

  if (!signature || !payload || !payload.order || !payload.payment) {
    return res.status(200).json({ status: 'ok' });
  }
  /*
  const isValid = verifyRazorpayWebhook(req.body, signature);
  if (!isValid) {
    console.warn('Invalid Razorpay webhook signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  */

  const { order_id: orderId, status: orderStatus } = payload.order.entity;
  const { id: paymentId, status: paymentStatus } = payload.payment.entity;

  // Only act on captured / successful flows
  if (!(event === 'payment.captured' || event === 'order.paid')) {
    console.log(`Webhook ${event} skipped for order ${orderId}`);
    return res.status(200).json({ status: 'ok' });
  }

  if (paymentStatus !== 'captured') {
    console.log(`Payment not captured yet for order ${orderId}`);
    return res.status(200).json({ status: 'ok' });
  }

  // 1. Find pending payment by order ID
  const pending = await subscriptionRepository.getPendingPaymentByOrderId(orderId);

  if (!pending || pending.status !== 'PENDING') {
    console.warn(`No valid pending payment for orderId ${orderId}`);
    return res.status(200).json({ status: 'ok' });
  }

  console.log('payment update before');
  

  // 2. Mark as PAID in transaction
  await subscriptionRepository.markPaymentAsPaid(orderId, {
    razorpayPaymentId: paymentId,
    event: event
  });

  console.log("paid mark");
  

  // 3. Dispatch based on source_type
  switch (pending.source_type) {
    case 'PLAN_PURCHASE': {
      const metadata = JSON.parse(pending.metadata);
      await subscriptionService.finalizePlanPurchase(metadata, {
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId
      });
      break;
    }
    case 'ADDON_MODULE': {
      const metadata = JSON.parse(pending.metadata);
      await subscriptionService.finalizeAddonModulePurchase(metadata, {
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId
      });
      break;
    }
    case 'ADDON_FEATURE': {
      const metadata = JSON.parse(pending.metadata);
      await subscriptionService.finalizeAddonFeaturePurchase(metadata, {
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId
      });
      break;
    }
        // ── ADD THIS CASE ──────────────────────────────────────
    case 'ASTRO_BOOKING': {
      console.log("astro booking case ");
      
      const metadata = JSON.parse(pending.metadata);
      console.log("Booking payment");
      console.log(pending)
      await bookingService.confirmBookingPayment(orderId, paymentId, metadata);
      break;
    }
    // ───────────────────────────────────────────────────────
    default:
      console.warn(`Unknown source_type ${pending.source_type} for orderId ${orderId}`);
  }

  return res.status(200).json({ status: 'ok' });
});

module.exports = {
  handleRazorpayWebhook
};