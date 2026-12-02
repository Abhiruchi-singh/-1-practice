const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const paymentService = require('./payment.service');

const createOrder = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentOrder(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Payment order initialized successfully.', 200);
});

const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyPayment(req.body);
  return sendSuccess(res, result, 'Payment verification completed.', 200);
});

const getOrderStatus = asyncHandler(async (req, res) => {
  const result = await paymentService.getOrderStatus(req.params.orderId);
  return sendSuccess(res, result, 'Request successful.', 200);
});

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  await paymentService.handleRazorpayWebhook(req);
  return sendSuccess(res, null, 'Webhook processed successfully.', 200);
});

module.exports = {
  createOrder,
  verifyPayment,
  getOrderStatus,
  handleRazorpayWebhook
};
