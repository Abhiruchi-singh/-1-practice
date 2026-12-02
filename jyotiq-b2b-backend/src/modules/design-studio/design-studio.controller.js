const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const designStudioService = require('./design-studio.service');

const generate = asyncHandler(async (req, res) => {
  const result = await designStudioService.generate(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Generation initiated successfully.', 202);
});

const getStatus = asyncHandler(async (req, res) => {
  const result = await designStudioService.getStatus(req.params.threadUuid, req.user);
  return sendSuccess(res, result, 'Status retrieved successfully.', 200);
});

const resume = asyncHandler(async (req, res) => {
  const result = await designStudioService.resume(
    req.params.threadUuid,
    req.body,
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Resume execution initiated successfully.', 202);
});

const retry = asyncHandler(async (req, res) => {
  const result = await designStudioService.retry(
    req.params.threadUuid,
    req.body,
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Retry execution initiated successfully.', 202);
});


const getTemplate = asyncHandler(async (req, res) => {
  const result = await designStudioService.getTemplate(req.params.threadUuid, req.user);
  return sendSuccess(res, result, 'Composed template retrieved successfully.', 200);
});

const getPillars = asyncHandler(async (req, res) => {
  const result = await designStudioService.getPillars(
    Number(req.params.businessProfileId),
    req.user
  );
  return sendSuccess(res, result, 'Pillar details retrieved successfully.', 200);
});

const upsertPillars = asyncHandler(async (req, res) => {
  const result = await designStudioService.upsertPillars(
    Number(req.params.businessProfileId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Pillars upserted successfully.', 200);
});

const listThreads = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const result = await designStudioService.listThreads(req.user.tenantId, page, limit);
  return sendSuccess(res, result, 'Threads list retrieved successfully.', 200);
});

module.exports = {
  generate,
  getStatus,
  resume,
  retry,
  getTemplate,
  getPillars,
  upsertPillars,
  listThreads
};
