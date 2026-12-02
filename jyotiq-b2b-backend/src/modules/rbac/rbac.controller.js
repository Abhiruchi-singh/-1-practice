const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const rbacService = require('./rbac.service');

const createPermission = asyncHandler(async (req, res) => {
  const permission = await rbacService.createPermission(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, permission, 'Permission created successfully.', 201);
});

const createRole = asyncHandler(async (req, res) => {
  const role = await rbacService.createRole(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, role, 'Role created successfully.', 201);
});

const assignPermissionToRole = asyncHandler(async (req, res) => {
  const result = await rbacService.assignPermissionToRole(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Permission assigned to role successfully.', 201);
});

const assignRoleToTenantUser = asyncHandler(async (req, res) => {
  const result = await rbacService.assignRoleToTenantUser(
    Number(req.params.tenantId),
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Role assigned successfully.', 201);
});

const getMyPermissions = asyncHandler(async (req, res) => {
  const permissions = await rbacService.getMyPermissions(Number(req.params.tenantId), req.user);
  return sendSuccess(res, permissions, 'Request successful.', 200);
});

module.exports = {
  createPermission,
  createRole,
  assignPermissionToRole,
  assignRoleToTenantUser,
  getMyPermissions
};