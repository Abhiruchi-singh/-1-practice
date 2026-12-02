const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const addonService = require('./addon.service');

const getModulesWithFeatures = asyncHandler(async (req, res) => {
  const result = await addonService.getModulesWithFeatures({ countryCode: req.query.countryCode });

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getModulesBySubscriptionId = asyncHandler(async (req, res) => {
  const subscriptionId = req.params?.subscriptionId;
  const result = await addonService.getModulesBySubscriptionId(subscriptionId);

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getAddonsQuotaAddonsPackages = asyncHandler(async (req, res) => {
  const subscriptionId = req.params?.subscriptionId;
  const result = await addonService.getAddonsQuotaAddonsPackages(subscriptionId);

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getAddonsQuotaAddonsPackageById = asyncHandler(async (req, res) => {
  const subscriptionId = req.params?.subscriptionId;
  const packageId = req.params?.packageId;
  const result = await addonService.getAddonsQuotaAddonsPackageById(subscriptionId, packageId);

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getAddonsQuotaAddonsPackagesByServiceCode = asyncHandler(async (req, res) => {
  const subscriptionId = req.params?.subscriptionId;
  const packageId = req.params?.serviceCode;
  const result = await addonService.getAddonsQuotaAddonsPackagesByServiceCode(subscriptionId, packageId);

  return sendSuccess(res, result, 'Request successful.', 200);
});


module.exports = {
  getModulesWithFeatures,
  getModulesBySubscriptionId,
  getAddonsQuotaAddonsPackages,
  getAddonsQuotaAddonsPackageById,
  getAddonsQuotaAddonsPackagesByServiceCode
};