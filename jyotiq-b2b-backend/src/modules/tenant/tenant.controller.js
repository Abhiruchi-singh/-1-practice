const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const tenantService = require('./tenant.service');

const createTenant = asyncHandler(async (req, res) => {
  const tenant = await tenantService.createTenant(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, tenant, 'Tenant created successfully.', 201);
});

const getMyTenants = asyncHandler(async (req, res) => {
  const tenants = await tenantService.getMyTenants(req.user);
  return sendSuccess(res, tenants, 'Request successful.', 200);
});

const getTenantById = asyncHandler(async (req, res) => {
  const tenant = await tenantService.getTenantById(Number(req.params.tenantId));
  return sendSuccess(res, tenant, 'Request successful.', 200);
});

const addUserToTenant = asyncHandler(async (req, res) => {
  const member = await tenantService.addUserToTenant(
    Number(req.params.tenantId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, member, 'Tenant user added successfully.', 201);
});

const listTenantUsers = asyncHandler(async (req, res) => {
  const users = await tenantService.listTenantUsers(Number(req.params.tenantId));
  return sendSuccess(res, users, 'Request successful.', 200);
});

const getTenantDetails = asyncHandler(async (req, res) => {
  const tenant = await tenantService.getTenantDetail(Number(req.params.tenantId));
  return sendSuccess(res, tenant, 'Request successful.', 200);
});

const updateTenantDetails = asyncHandler(async (req, res) => {
  let tenantId = req.body.tenantId || req.params.tenantId;
  const member = await tenantService.updateTenantDetails(tenantId,req.body);

  return sendSuccess(res, member, 'Tenant details Updated successfully.', 200);
});

const getTenantConfiguration = asyncHandler(async (req, res) => {
  const config = await tenantService.getTenantConfiguration(Number(req.params.tenantId));
  return sendSuccess(res, config, 'Request successful.', 200);
});

const upsertTenantConfiguration = asyncHandler(async (req, res) => {
  const tenantId = Number(req.params.tenantId);
  const config = await tenantService.upsertTenantConfiguration(tenantId, req.body, req.user);
  return sendSuccess(res, config, 'Tenant configuration saved successfully.', 200);
});

module.exports = {
  createTenant,
  getMyTenants,
  getTenantById,
  addUserToTenant,
  listTenantUsers,
  getTenantDetails,
  updateTenantDetails,
    getTenantConfiguration,
  upsertTenantConfiguration
};