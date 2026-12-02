const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const entitlementService = require('./entitlement.service');

const getEffectiveEntitlements = asyncHandler(async (req, res) => {
  const result = await entitlementService.getEffectiveEntitlements(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const checkAccess = asyncHandler(async (req, res) => {
  const result = await entitlementService.checkAccess(
    Number(req.params.tenantId),
    req.query.accessType,
    req.query.accessCode
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

const createOverride = asyncHandler(async (req, res) => {
  const result = await entitlementService.createOverride(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Entitlement override created successfully.', 201);
});

module.exports = {
  getEffectiveEntitlements,
  checkAccess,
  createOverride
};