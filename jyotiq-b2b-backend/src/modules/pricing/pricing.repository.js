const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const getQuotaByService = async (tenantId, serviceCode, connection) => {
  const result = await callProcedure(
    'sp_GetTenantQuotaByService',
    [tenantId, serviceCode],
    connection
  );
  

  return result[0]?.[0] || null;
};

const getAllQuota = async (tenantId, connection) => {
  const result = await callProcedure(
    'sp_GetTenantQuota',
    [tenantId],
    connection
  );

  return result[0] || [];
};

const getOverageTiers = async (planId, serviceCode, connection) => {
  const result = await callProcedure(
    'sp_GetOverageTiers',
    [planId, serviceCode],
    connection
  );

  return result[0] || [];
};

const incrementUsage = async (tenantId, serviceCode, quantity, connection) => {
  const result = await callProcedure(
    'sp_IncrementUsage',
    [tenantId, serviceCode, quantity],
    connection
  );

  return result[0]?.[0] || null;
};

const decrementUsage = async (tenantId, serviceCode, quantity, connection) => {
  const result = await callProcedure(
    'sp_DecrementUsage',
    [tenantId, serviceCode, quantity],
    connection
  );

  return result[0]?.[0] || null;
};

const increaseAddonLimit = async (tenantId, serviceCode, extra, connection) => {
  const result = await callProcedure(
    'sp_IncreaseAddonLimit',
    [tenantId, serviceCode, extra],
    connection
  );

  return {
    affected: result[0]?.[0]?.affected_rows || 0,
    quota: result[1]?.[0] || null,
  };
};

const logOverage = async ({
  tenantId,
  serviceCode,
  quantity,
  unitPrice,
  totalCost,
  tierLabel,
  action
}, connection) => {
  const result = await callProcedure(
    'sp_LogOverage',
    [
      tenantId,
      serviceCode,
      quantity,
      unitPrice,
      totalCost,
      tierLabel || null,
      action
    ],
    connection
  );

  return result[0]?.[0]?.log_id || null;
};

const getUsageSummary = async (tenantId, connection) => {
  const result = await callProcedure(
    'sp_GetTenantUsageSummary',
    [tenantId],
    connection
  );

  return {
    quotas: result[0] || [],
    overageCosts: result[1] || [],
  };
};

const getOutStandingBilling = async (tenantId, connection) => {
  const result = await callProcedure(
    'sp_calculate_monthly_billing',
    [tenantId],
    connection
  );

  return result[0] || [];
};

const initializeTenantQuota = async (tenantId, planId,connection=null) => {
  const result = await callProcedure(
    'sp_InitializeTenantQuota',
    [tenantId, planId],
    connection
  );

  return result[0]?.[0] || null;
};

const getSubscriptionPlans = async (countryCode,connection=null) => {
  const result = await callProcedure(
    'sp_pricing_get_subscription_plans',
    [countryCode],
    connection
  );

  return result[0] || [];
};

const getSubscriptionPlanDetails = async (planId,connection=null) => {
  const result = await callProcedure(
    'sp_pricing_get_subscription_plan_details',
    [planId],
    connection
  );

  return result[0]?.[0] || [];
};

const getOverageBillsByTenantId = async (
  tenantId,
  connection = null
) => {
  const result = await callProcedure(
    'sp_overage_bill_get_by_tenant',
    [tenantId],
    connection
  );

  return result[0] || [];
};

const getBillDetailsById = async (billId,connection=null) => {
  const result = await callProcedure(
    'sp_overage_bill_get_details',
    [billId],
    connection
  );

  return result || [];
};

const updateBillPaymentStatus = async (billId, status,connection=null) => {
  const result = await callProcedure(
    'sp_mark_overage_bill_paid',
    [billId,status],
    connection
  );

  return result[0]?.[0] || [];
};

const addQuotaAddonByPackageId = async (tenantId,packageId, connection) => {
  const result = await callProcedure(
    'sp_addons_add_quota_limit_by_package_id',
    [tenantId, packageId],
    connection
  );

  return {
    affected: result[0]?.[0]?.affected_rows || 0,
    quota: result[1]?.[0] || null,
  };
};

const getModulesWithFeaturesAndPlans = async (productId) => {
  const result = await callProcedure(
    'sp_get_modules_features_plans',
    [productId || null]
  );

  const row = result?.[0]?.[0];

  if (!row || !row.result) {
    return { modules: [] };
  }

  return typeof row.result === 'string'
    ? JSON.parse(row.result)
    : row.result;
};

module.exports = {
  getQuotaByService,
  getAllQuota,
  getOverageTiers,
  incrementUsage,
  decrementUsage,
  increaseAddonLimit,
  logOverage,
  getUsageSummary,
  initializeTenantQuota,
  getOutStandingBilling,
  getSubscriptionPlans,
  getSubscriptionPlanDetails,
  getBillDetailsById,
  getOverageBillsByTenantId,
  updateBillPaymentStatus,
  addQuotaAddonByPackageId,
  getModulesWithFeaturesAndPlans
};