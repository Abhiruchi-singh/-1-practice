const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const entitlementRepository = require('./entitlement.repository');
const authRepository = require('../auth/auth.repository');

const normalizeSnapshotRows = (rows) => {
  const map = new Map();

  for (const row of rows) {
    map.set(`${row.access_type}:${row.access_code}`, {
      accessType: row.access_type,
      accessCode: row.access_code,
      productId: row.product_id ?? null,
      moduleId: row.module_id ?? null,
      featureId: row.feature_id ?? null,
      isEnabled: Boolean(row.is_enabled),
      includedQty: Number(row.included_qty || 0),
      addonQty: 0,
      overrideQty: 0,
      totalQty: Number(row.included_qty || 0),
      overageAllowed: Boolean(row.overage_allowed),
      hardLimitEnabled: Boolean(row.hard_limit_enabled),
      sources: ['PLAN']
    });
  }

  return map;
};

const mergeAddons = (map, addons) => {
  for (const addon of addons) {
    let accessType = null;
    let accessCode = null;

    if (addon.addon_type === 'MODULE' && addon.module_id) {
      accessType = 'MODULE';
      accessCode = String(addon.access_code);
    } else if (addon.addon_type === 'FEATURE' && addon.feature_id) {
      accessType = 'FEATURE';
      accessCode = String(addon.access_code);
    } else if (addon.addon_type === 'ENTITY_QUOTA' && addon.product_entity_id) {
      accessType = 'ENTITY';
      accessCode = String(addon.product_entity_id);
    }

    if (!accessType || !accessCode) {
      continue;
    }

    const key = `${accessType}:${accessCode}`;
    const existing = map.get(key) || {
      accessType,
      accessCode,
      productId: addon.product_id ?? null,
      moduleId: addon.module_id ?? null,
      featureId: addon.feature_id ?? null,
      isEnabled: true,
      includedQty: 0,
      addonQty: 0,
      overrideQty: 0,
      totalQty: 0,
      overageAllowed: false,
      hardLimitEnabled: false,
      sources: []
    };

    existing.isEnabled = true;
    existing.productId = existing.productId ?? addon.product_id ?? null;
    existing.moduleId = existing.moduleId ?? addon.module_id ?? null;
    existing.featureId = existing.featureId ?? addon.feature_id ?? null;
    existing.addonQty += Number(addon.extra_qty || 0);
    existing.totalQty = existing.includedQty + existing.addonQty + existing.overrideQty;
    existing.sources.push('ADDON');

    map.set(key, existing);
  }

  return map;
};

const mergeOverrides = (map, overrides) => {
  for (const item of overrides) {
    const key = `${item.access_type}:${item.access_code}`;
    const existing = map.get(key) || {
      accessType: item.access_type,
      accessCode: item.access_code,
      isEnabled: true,
      includedQty: 0,
      addonQty: 0,
      overrideQty: 0,
      totalQty: 0,
      overageAllowed: false,
      hardLimitEnabled: false,
      sources: []
    };

    existing.isEnabled = Boolean(item.is_enabled);
    existing.overrideQty += Number(item.included_qty || 0);
    existing.overageAllowed = Boolean(item.overage_allowed);
    existing.hardLimitEnabled = Boolean(item.hard_limit_enabled);
    existing.totalQty = existing.includedQty + existing.addonQty + existing.overrideQty;
    existing.sources.push('OVERRIDE');

    map.set(key, existing);
  }

  return map;
};

const getEffectiveEntitlements = async (tenantId) => {
  const subscription = await entitlementRepository.getActiveSubscriptionForTenant(tenantId);

  if (!subscription) {
    throw new AppError('Active subscription not found.', 404, '04');
  }

  const snapshotRows = await entitlementRepository.getSubscriptionSnapshot(subscription.id);
  const addonRows = await entitlementRepository.getActiveAddons(subscription.id);
  const overrideRows = await entitlementRepository.getActiveOverrides(tenantId, subscription.id);
  
  let merged = normalizeSnapshotRows(snapshotRows);
  merged = mergeAddons(merged, addonRows);
  merged = mergeOverrides(merged, overrideRows);

  return {
    subscription,
    entitlements: Array.from(merged.values())
  };
};

const checkAccess = async (tenantId, accessType, accessCode) => {
  const result = await getEffectiveEntitlements(tenantId);
  const item = result.entitlements.find(
    (row) => row.accessType === accessType && row.accessCode === accessCode
  );

  return {
    tenantId,
    accessType,
    accessCode,
    allowed: !!(item && item.isEnabled),
    entitlement: item || null
  };
};

const createOverride = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const created = await entitlementRepository.createOverride(
      {
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId || null,
        accessType: payload.accessType,
        accessCode: payload.accessCode,
        isEnabled: payload.isEnabled ? 1 : 0,
        includedQty: payload.includedQty || 0,
        overageAllowed: payload.overageAllowed ? 1 : 0,
        hardLimitEnabled: payload.hardLimitEnabled ? 1 : 0,
        startsAt: payload.startsAt,
        endsAt: payload.endsAt || null,
        reason: payload.reason || null,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'entitlement.override_created',
        entityType: 'ENTITLEMENT_OVERRIDE',
        entityId: String(created.id),
        payloadJson: {
          accessType: created.access_type,
          accessCode: created.access_code
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });
};

module.exports = {
  getEffectiveEntitlements,
  checkAccess,
  createOverride
};