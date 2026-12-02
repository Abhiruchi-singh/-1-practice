const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const getModulesWithFeatures = async (filters) => {
  const result = await callProcedure(
    'sp_addon_get_modules_with_features',
    [
      filters.countryCode
    ]
  );

  return result[0] || [];
};

const getModulesBySubscriptionId = async (subscriptionId) => {
  const result = await callProcedure(
    'sp_addon_subscription_get_modules',
    [
      subscriptionId
    ]
  );

  return result[0] || [];
};

const getAddonsQuotaAddonsPackages = async (subscriptionId) => {
  const result = await callProcedure(
    'sp_addons_quota_addons_get_all',
    [
      subscriptionId
    ]
  );

  return result[0] || [];
};

const getAddonsQuotaAddonsPackageById = async (subscriptionId,packageId) => {
  const result = await callProcedure(
    'sp_addons_quota_addon_get_by_id',
    [
      subscriptionId , packageId
    ]
  );

  return result[0]?.[0] || [];
};

const getAddonsQuotaAddonsPackagesByServiceCode = async (subscriptionId,serviceCode) => {
  const result = await callProcedure(
    'sp_addons_quota_addons_by_service_code',
    [
      subscriptionId , serviceCode
    ]
  );

  return result[0] || [];
};

module.exports = {
  getModulesWithFeatures,
  getModulesBySubscriptionId,
  getAddonsQuotaAddonsPackages,
  getAddonsQuotaAddonsPackageById,
  getAddonsQuotaAddonsPackagesByServiceCode
};