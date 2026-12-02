const asyncHandler = require('../../common/utils/async-handler');
const subscriptionService = require('./subscription.service');

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
    
  await subscriptionService.handleRazorpayWebhook(req);

  return res.status(200).json({
    responseCode: '00',
    responseMessage: 'Webhook processed successfully.',
    data: null
  });
});

module.exports = {
  handleRazorpayWebhook
};