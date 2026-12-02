const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const getActiveSubscriptionForTenant = async (tenantId) => {
  const result = await callProcedure('sp_entitlement_get_active_subscription_for_tenant', [tenantId]);
  return result[0][0] || null;
};

const getSubscriptionSnapshot = async (subscriptionId) => {
  const result = await callProcedure('sp_entitlement_get_subscription_snapshot', [subscriptionId]);
  return result[0] || [];
};

const getActiveAddons = async (subscriptionId) => {
  const result = await callProcedure('sp_entitlement_get_active_addons', [subscriptionId]);
  return result[0] || [];
};

const getActiveOverrides = async (tenantId, subscriptionId) => {
  const result = await callProcedure('sp_entitlement_get_active_overrides', [tenantId, subscriptionId]);
  return result[0] || [];
};

const createOverride = async (payload, connection) => {
  const result = await callProcedure(
    'sp_entitlement_create_override',
    [
      payload.tenantId,
      payload.subscriptionId,
      payload.accessType,
      payload.accessCode,
      payload.isEnabled,
      payload.includedQty,
      payload.overageAllowed,
      payload.hardLimitEnabled,
      payload.startsAt,
      payload.endsAt,
      payload.reason,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

module.exports = {
  getActiveSubscriptionForTenant,
  getSubscriptionSnapshot,
  getActiveAddons,
  getActiveOverrides,
  createOverride
};