const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const usageService = require('./usage.service');

const recordUsage = asyncHandler(async (req, res) => {
  const result = await usageService.recordUsage(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Usage recorded successfully.', 201);
});

const getUsageSummary = asyncHandler(async (req, res) => {
  const result = await usageService.getUsageSummary(
    Number(req.params.tenantId),
    req.query.periodStart,
    req.query.periodEnd
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getUsageEventsByReference = asyncHandler(async (req, res) => {
  const result = await usageService.getUsageEventsByReference(
    Number(req.params.tenantId),
    req.query.referenceType,
    req.query.referenceId
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

module.exports = {
  recordUsage,
  getUsageSummary,
  getUsageEventsByReference
};