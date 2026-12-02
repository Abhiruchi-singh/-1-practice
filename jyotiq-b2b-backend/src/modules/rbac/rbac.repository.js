const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createPermission = async (payload, connection) => {
  const result = await callProcedure(
    'sp_rbac_create_permission',
    [
      payload.permissionCode,
      payload.permissionName,
      payload.moduleName,
      payload.description
    ],
    connection
  );

  return result[0][0] || null;
};

const createRole = async (payload, connection) => {
  const result = await callProcedure(
    'sp_rbac_create_role',
    [
      payload.roleCode,
      payload.roleName,
      payload.description,
      payload.isSystemRole
    ],
    connection
  );

  return result[0][0] || null;
};

const assignPermissionToRole = async (payload, connection) => {
  const result = await callProcedure(
    'sp_rbac_assign_permission_to_role',
    [payload.roleId, payload.permissionId],
    connection
  );

  return result[0][0] || null;
};

const assignRoleToTenantUser = async (payload, connection) => {
  const result = await callProcedure(
    'sp_rbac_assign_role_to_tenant_user',
    [
      payload.tenantId,
      payload.tenantUserId,
      payload.roleId,
      payload.assignedBy
    ],
    connection
  );

  return result[0][0] || null;
};

const getEffectivePermissions = async (tenantId, userId) => {
  const result = await callProcedure('sp_rbac_get_effective_permissions', [tenantId, userId]);
  return result[0] || [];
};

const getTenantUserByUserId = async (tenantId, userId) => {
  const result = await callProcedure('sp_tenant_get_tenant_user_by_user_id', [tenantId, userId]);
  return result[0][0] || null;
};

module.exports = {
  createPermission,
  createRole,
  assignPermissionToRole,
  assignRoleToTenantUser,
  getEffectivePermissions,
  getTenantUserByUserId
};