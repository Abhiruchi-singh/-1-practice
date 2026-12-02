const { v4: uuidv4 } = require('uuid');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const usageRepository = require('./usage.repository');
const entitlementService = require('../entitlement/entitlement.service');
const authRepository = require('../auth/auth.repository');

const getCurrentMonthlyPeriod = () => {
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const toDate = (value) => value.toISOString().slice(0, 10);

  return {
    periodStart: toDate(periodStart),
    periodEnd: toDate(periodEnd)
  };
};

const recordUsage = async (payload, currentUser, meta) => {
  const entitlementResult = await entitlementService.getEffectiveEntitlements(payload.tenantId);
  const accessCode = payload.accessCode;
  const entityEntitlement = entitlementResult.entitlements.find(
    (item) => item.accessType === 'ENTITY' && item.accessCode === accessCode
  );

  if (!entityEntitlement || !entityEntitlement.isEnabled) {
    throw new AppError('Entity entitlement is not enabled.', 403, '03');
  }

  const { periodStart, periodEnd } = getCurrentMonthlyPeriod();

  const currentCounter = await usageRepository.getCounter({
    tenantId: payload.tenantId,
    subscriptionId: payload.subscriptionId,
    productEntityId: payload.productEntityId,
    periodStart,
    periodEnd
  });

  const currentNetQty = Number(currentCounter?.net_qty || 0);
  const projectedNetQty = currentNetQty + Number(payload.usageQty || 0);
  const includedQty = Number(entityEntitlement.totalQty || 0);

  if (entityEntitlement.hardLimitEnabled && projectedNetQty > includedQty && !entityEntitlement.overageAllowed) {
    throw new AppError('Usage limit exceeded.', 403, '03');
  }

  return withTransaction(async (connection) => {
    const event = await usageRepository.recordEvent(
      {
        eventId: payload.eventId || uuidv4(),
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId,
        productId: payload.productId,
        productEntityId: payload.productEntityId,
        referenceType: payload.referenceType,
        referenceId: payload.referenceId,
        usageQty: payload.usageQty,
        eventType: payload.eventType || 'CONSUME',
        usageAt: payload.usageAt || new Date(),
        metadataJson: payload.metadataJson || {},
        createdBy: currentUser?.userId || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser?.userId || null,
        eventName: 'usage.recorded',
        entityType: 'USAGE_EVENT',
        entityId: String(event.id),
        payloadJson: {
          productEntityId: payload.productEntityId,
          usageQty: payload.usageQty,
          referenceType: payload.referenceType,
          referenceId: payload.referenceId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return event;
  });
};

const getUsageSummary = async (tenantId, periodStart, periodEnd) => {
  return usageRepository.getTenantSummary({
    tenantId,
    periodStart,
    periodEnd
  });
};

const getUsageEventsByReference = async (tenantId, referenceType, referenceId) => {
  return usageRepository.getEventsByReference({
    tenantId,
    referenceType,
    referenceId
  });
};

module.exports = {
  recordUsage,
  getUsageSummary,
  getUsageEventsByReference
};