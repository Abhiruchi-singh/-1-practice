const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const billingService = require('./billing.service');

const createInvoice = asyncHandler(async (req, res) => {
  const result = await billingService.createInvoice(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Invoice created successfully.', 201);
});

const finalizeInvoice = asyncHandler(async (req, res) => {
  const result = await billingService.finalizeInvoice(Number(req.params.invoiceId));
  return sendSuccess(res, result, 'Invoice finalized successfully.', 200);
});

const recordPayment = asyncHandler(async (req, res) => {
  const result = await billingService.recordPayment(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Payment recorded successfully.', 201);
});

const getInvoicesByTenant = asyncHandler(async (req, res) => {
  const result = await billingService.getInvoicesByTenant(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const getInvoiceDetail = asyncHandler(async (req, res) => {
  const result = await billingService.getInvoiceDetail(Number(req.params.invoiceId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

module.exports = {
  createInvoice,
  finalizeInvoice,
  recordPayment,
  getInvoicesByTenant,
  getInvoiceDetail
};