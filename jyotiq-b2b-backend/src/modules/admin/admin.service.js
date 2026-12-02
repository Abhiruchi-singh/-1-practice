const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const adminRepository = require('./admin.repository');
const subscriptionService = require('../subscription/subscription.service');
const entitlementService = require('../entitlement/entitlement.service');
const authRepository = require('../auth/auth.repository');

const getAdminUserId = (currentUser) => currentUser?.userId || null;

const searchTenants = async (searchText) => {
  return adminRepository.searchTenants(searchText);
};

const getTenantDetail = async (tenantId) => {
  const tenant = await adminRepository.getTenantDetail(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenant;
};

const pauseTenant = async (tenantId, payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const beforeState = await adminRepository.getTenantDetail(tenantId);

    if (!beforeState) {
      throw new AppError('Tenant not found.', 404, '04');
    }

    const updated = await adminRepository.updateTenantStatus(tenantId, 'PAUSED', connection);

    await adminRepository.writeAdminActionLog(
      {
        adminUserId: getAdminUserId(currentUser),
        actionCode: 'TENANT_PAUSED',
        entityType: 'TENANT',
        entityId: String(tenantId),
        tenantId,
        beforeJson: beforeState,
        afterJson: updated,
        remarks: payload.reason || 'Tenant paused by admin'
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'admin.tenant_paused',
        entityType: 'TENANT',
        entityId: String(tenantId),
        payloadJson: {
          reason: payload.reason || null
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const activateTenant = async (tenantId, payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const beforeState = await adminRepository.getTenantDetail(tenantId);

    if (!beforeState) {
      throw new AppError('Tenant not found.', 404, '04');
    }

    const updated = await adminRepository.updateTenantStatus(tenantId, 'ACTIVE', connection);

    await adminRepository.writeAdminActionLog(
      {
        adminUserId: getAdminUserId(currentUser),
        actionCode: 'TENANT_ACTIVATED',
        entityType: 'TENANT',
        entityId: String(tenantId),
        tenantId,
        beforeJson: beforeState,
        afterJson: updated,
        remarks: payload.reason || 'Tenant activated by admin'
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'admin.tenant_activated',
        entityType: 'TENANT',
        entityId: String(tenantId),
        payloadJson: {
          reason: payload.reason || null
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const getSubscriptionDetail = async (subscriptionId) => {
  const subscription = await adminRepository.getSubscriptionDetail(subscriptionId);

  if (!subscription) {
    throw new AppError('Subscription not found.', 404, '04');
  }

  return subscription;
};

const cancelSubscription = async (subscriptionId, payload, currentUser, meta) => {
  return subscriptionService.cancelSubscription(
    {
      subscriptionId,
      cancelReason: payload.cancelReason
    },
    currentUser,
    meta
  );
};

const changeSubscriptionPlan = async (subscriptionId, payload, currentUser, meta) => {
  return subscriptionService.changePlan(
    {
      subscriptionId,
      newPlanId: payload.newPlanId,
      newBillingCycle: payload.newBillingCycle,
      newBaseAmount: payload.newBaseAmount
    },
    currentUser,
    meta
  );
};

const getTenantEntitlements = async (tenantId) => {
  return entitlementService.getEffectiveEntitlements(tenantId);
};

const createEntitlementOverride = async (payload, currentUser, meta) => {
  return entitlementService.createOverride(payload, currentUser, meta);
};

const getTenantUsageSummary = async (tenantId) => {
  return adminRepository.getTenantUsageSummary(tenantId);
};

const getInvoiceDetail = async (invoiceId) => {
  const detail = await adminRepository.getInvoiceDetail(invoiceId);

  if (!detail.invoice) {
    throw new AppError('Invoice not found.', 404, '04');
  }

  return detail;
};

const voidInvoice = async (invoiceId, payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const beforeState = await adminRepository.getInvoiceDetail(invoiceId);

    if (!beforeState.invoice) {
      throw new AppError('Invoice not found.', 404, '04');
    }

    const updated = await adminRepository.voidInvoice(invoiceId, connection);

    await adminRepository.writeAdminActionLog(
      {
        adminUserId: getAdminUserId(currentUser),
        actionCode: 'INVOICE_VOIDED',
        entityType: 'INVOICE',
        entityId: String(invoiceId),
        tenantId: beforeState.invoice.tenant_id,
        beforeJson: beforeState.invoice,
        afterJson: updated,
        remarks: payload.reason || 'Invoice voided by admin'
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: beforeState.invoice.tenant_id,
        userId: currentUser.userId,
        eventName: 'admin.invoice_voided',
        entityType: 'INVOICE',
        entityId: String(invoiceId),
        payloadJson: {
          reason: payload.reason || null
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const getTenantPayments = async (tenantId) => {
  return adminRepository.getTenantPayments(tenantId);
};

const getAuditLogs = async (entityType, entityId) => {
  return adminRepository.getAuditLogs(entityType || null, entityId || null);
};

module.exports = {
  searchTenants,
  getTenantDetail,
  pauseTenant,
  activateTenant,
  getSubscriptionDetail,
  cancelSubscription,
  changeSubscriptionPlan,
  getTenantEntitlements,
  createEntitlementOverride,
  getTenantUsageSummary,
  getInvoiceDetail,
  voidInvoice,
  getTenantPayments,
  getAuditLogs
};