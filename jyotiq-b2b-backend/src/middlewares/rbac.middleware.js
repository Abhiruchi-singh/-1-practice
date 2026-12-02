const asyncHandler = require('../common/utils/async-handler');
const AppError = require('../common/errors/app-error');
const rbacRepository = require('../modules/rbac/rbac.repository');

const requirePermission = (permissionCode) => {
  return asyncHandler(async (req, res, next) => {
    const tenantId = Number(req.params.tenantId || req.headers['x-tenant-id']);

    if (!tenantId) {
      throw new AppError('Tenant context is required.', 400, '01');
    }

    const permissions = await rbacRepository.getEffectivePermissions(tenantId, req.user.userId);
    const permissionCodes = permissions.map((item) => item.permission_code);

    if (!permissionCodes.includes(permissionCode)) {
      throw new AppError('You do not have permission to perform this action.', 403, '06');
    }

    req.tenantId = tenantId;
    req.permissions = permissionCodes;

    next();
  });
};

module.exports = {
  requirePermission
};