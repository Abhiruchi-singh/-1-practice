const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const adminService = require('./admin.service');

const searchTenants = asyncHandler(async (req, res) => {
  const result = await adminService.searchTenants(req.query.search || '');
  return sendSuccess(res, result, 'Request successful.', 200);
});

const getTenantDetail = asyncHandler(async (req, res) => {
  const result = await adminService.getTenantDetail(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const pauseTenant = asyncHandler(async (req, res) => {
  const result = await adminService.pauseTenant(
    Number(req.params.tenantId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Tenant paused successfully.', 200);
});

const activateTenant = asyncHandler(async (req, res) => {
  const result = await adminService.activateTenant(
    Number(req.params.tenantId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Tenant activated successfully.', 200);
});

const getSubscriptionDetail = asyncHandler(async (req, res) => {
  const result = await adminService.getSubscriptionDetail(Number(req.params.subscriptionId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const result = await adminService.cancelSubscription(
    Number(req.params.subscriptionId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Subscription canceled successfully.', 200);
});

const changeSubscriptionPlan = asyncHandler(async (req, res) => {
  const result = await adminService.changeSubscriptionPlan(
    Number(req.params.subscriptionId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Subscription plan changed successfully.', 200);
});

const getTenantEntitlements = asyncHandler(async (req, res) => {
  const result = await adminService.getTenantEntitlements(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const createEntitlementOverride = asyncHandler(async (req, res) => {
  const result = await adminService.createEntitlementOverride(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Entitlement override created successfully.', 201);
});

const getTenantUsageSummary = asyncHandler(async (req, res) => {
  const result = await adminService.getTenantUsageSummary(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const getInvoiceDetail = asyncHandler(async (req, res) => {
  const result = await adminService.getInvoiceDetail(Number(req.params.invoiceId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const voidInvoice = asyncHandler(async (req, res) => {
  const result = await adminService.voidInvoice(
    Number(req.params.invoiceId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Invoice voided successfully.', 200);
});

const getTenantPayments = asyncHandler(async (req, res) => {
  const result = await adminService.getTenantPayments(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const result = await adminService.getAuditLogs(req.query.entityType, req.query.entityId);
  return sendSuccess(res, result, 'Request successful.', 200);
});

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