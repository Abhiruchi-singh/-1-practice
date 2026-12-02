const addonRepository = require('./addon.repository');

const getModulesWithFeatures = async (query) => {
  const rows = await addonRepository.getModulesWithFeatures({
    countryCode: query.countryCode || 'IN'
  });

  const moduleMap = new Map();

  for (const row of rows) {
    if (!moduleMap.has(row.module_id)) {
      moduleMap.set(row.module_id, {
        id: row.module_id,
        productId: row.product_id,

        moduleCode: row.module_code,
        moduleName: row.module_name,
        description: row.module_description,

        countryCode: row.country_code,
        currencyCode: row.currency_code,

        originalPrice: Number(row.original_price || 0),

        discountType: row.discount_type,
        discountValue: Number(row.discount_value || 0),
        discountAmount: Number(row.discount_amount || 0),

        taxableAmount: Number(row.taxable_amount || 0),

        taxName: row.tax_name,
        taxPercentage: Number(row.tax_percentage || 0),
        taxAmount: Number(row.tax_amount || 0),

        totalAmount: Number(row.total_amount || 0),

        status: row.module_status,

        createdAt: row.module_created_at,
        updatedAt: row.module_updated_at,

        features: []
      });
    }

    if (row.feature_id) {
      moduleMap.get(row.module_id).features.push({
        id: row.feature_id,

        featureCode: row.feature_code,
        featureName: row.feature_name,

        description: row.feature_description,

        status: row.feature_status,

        createdAt: row.feature_created_at,
        updatedAt: row.feature_updated_at
      });
    }
  }

  return Array.from(moduleMap.values());
};

const getModulesBySubscriptionId = async (subscriptionId) => {
  const rows = await addonRepository.getModulesBySubscriptionId(subscriptionId);

  const moduleMap = new Map();

  for (const row of rows) {
    if (!moduleMap.has(row.module_id)) {
      moduleMap.set(row.module_id, {
        id: row.module_id,
        productId: row.product_id,

        moduleCode: row.module_code,
        moduleName: row.module_name,
        description: row.module_description,

        countryCode: row.country_code,
        currencyCode: row.currency_code,

        originalPrice: Number(row.original_price || 0),

        discountType: row.discount_type,
        discountValue: Number(row.discount_value || 0),
        discountAmount: Number(row.discount_amount || 0),

        taxableAmount: Number(row.taxable_amount || 0),

        taxName: row.tax_name,
        taxPercentage: Number(row.tax_percentage || 0),
        taxAmount: Number(row.tax_amount || 0),

        totalAmount: Number(row.total_amount || 0),

        status: row.module_status,

        createdAt: row.module_created_at,
        updatedAt: row.module_updated_at,

        features: []
      });
    }

    if (row.feature_id) {
      moduleMap.get(row.module_id).features.push({
        id: row.feature_id,

        featureCode: row.feature_code,
        featureName: row.feature_name,

        description: row.feature_description,

        status: row.feature_status,

        createdAt: row.feature_created_at,
        updatedAt: row.feature_updated_at
      });
    }
  }

  return Array.from(moduleMap.values());
};

const getAddonsQuotaAddonsPackages = async (subscriptionId) => {
  const packages = await addonRepository.getAddonsQuotaAddonsPackages(subscriptionId);
  return packages;
};

const getAddonsQuotaAddonsPackageById = async (subscriptionId,packageId) => {
  const package = await addonRepository.getAddonsQuotaAddonsPackageById(subscriptionId,packageId);
  return package;
};

const getAddonsQuotaAddonsPackagesByServiceCode = async (subscriptionId,serviceCode) => {
  const package = await addonRepository.getAddonsQuotaAddonsPackagesByServiceCode(subscriptionId,serviceCode);
  return package;
};



module.exports = {
  getModulesWithFeatures,
  getModulesBySubscriptionId,
    getAddonsQuotaAddonsPackages,
  getAddonsQuotaAddonsPackageById,
  getAddonsQuotaAddonsPackagesByServiceCode
};