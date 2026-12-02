const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const onboardingService = require('./onboarding.service');

const startOnboarding = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const result = await onboardingService.startOnboarding(tenantId, req.body);
  return sendSuccess(res, result, 'Onboarding initialized successfully. Scraping is running in the background.', 202);
});

const getJobStatus = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { jobUuid } = req.params;
  const result = await onboardingService.getJobStatus(tenantId, jobUuid);
  return sendSuccess(res, result, 'Job status retrieved successfully.', 200);
});

module.exports = {
  startOnboarding,
  getJobStatus
};
