const { v4: uuidv4 } = require('uuid');
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const rbacRepository = require('./rbac.repository');
const authRepository = require('../auth/auth.repository');

const createPermission = async (payload, currentUser, meta) => {
  const permission = await withTransaction(async (connection) => {
    const created = await rbacRepository.createPermission(
      {
        permissionCode: payload.permissionCode,
        permissionName: payload.permissionName,
        moduleName: payload.moduleName,
        description: payload.description || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'rbac.permission_created',
        entityType: 'PERMISSION',
        entityId: String(created.id),
        payloadJson: { permissionCode: created.permission_code },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'rbac.permission_created.v1',
        eventVersion: 1,
        aggregateType: 'PERMISSION',
        aggregateId: String(created.id),
        payloadJson: { permissionId: created.id, permissionCode: created.permission_code },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return permission;
};

const createRole = async (payload, currentUser, meta) => {
  const role = await withTransaction(async (connection) => {
    const created = await rbacRepository.createRole(
      {
        roleCode: payload.roleCode,
        roleName: payload.roleName,
        description: payload.description || null,
        isSystemRole: payload.isSystemRole ? 1 : 0
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'rbac.role_created',
        entityType: 'ROLE',
        entityId: String(created.id),
        payloadJson: { roleCode: created.role_code },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'rbac.role_created.v1',
        eventVersion: 1,
        aggregateType: 'ROLE',
        aggregateId: String(created.id),
        payloadJson: { roleId: created.id, roleCode: created.role_code },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return role;
};

const assignPermissionToRole = async (payload, currentUser, meta) => {
  const mapped = await withTransaction(async (connection) => {
    const created = await rbacRepository.assignPermissionToRole(
      {
        roleId: payload.roleId,
        permissionId: payload.permissionId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'rbac.permission_assigned_to_role',
        entityType: 'ROLE_PERMISSION',
        entityId: String(created.id),
        payloadJson: {
          roleId: payload.roleId,
          permissionId: payload.permissionId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return mapped;
};

const assignRoleToTenantUser = async (tenantId, payload, currentUser, meta) => {
  const tenantUser = await rbacRepository.getTenantUserByUserId(tenantId, payload.userId);

  if (!tenantUser) {
    throw new AppError('Tenant user not found.', 404, '04');
  }

  const assigned = await withTransaction(async (connection) => {
    const created = await rbacRepository.assignRoleToTenantUser(
      {
        tenantId,
        tenantUserId: tenantUser.id,
        roleId: payload.roleId,
        assignedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'rbac.role_assigned_to_tenant_user',
        entityType: 'TENANT_USER_ROLE',
        entityId: String(created.id),
        payloadJson: {
          tenantId,
          tenantUserId: tenantUser.id,
          roleId: payload.roleId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'rbac.role_assigned.v1',
        eventVersion: 1,
        aggregateType: 'TENANT_USER_ROLE',
        aggregateId: String(created.id),
        tenantId,
        payloadJson: {
          tenantId,
          tenantUserId: tenantUser.id,
          roleId: payload.roleId
        },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return assigned;
};

const getMyPermissions = async (tenantId, currentUser) => {
  return rbacRepository.getEffectivePermissions(tenantId, currentUser.userId);
};

module.exports = {
  createPermission,
  createRole,
  assignPermissionToRole,
  assignRoleToTenantUser,
  getMyPermissions
};