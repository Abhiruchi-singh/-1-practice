const asyncHandler = require('../../common/utils/async-handler');
const AppError = require('../../common/errors/app-error');
const rbacRepository = require('../rbac/rbac.repository');

const requireTenantMember = asyncHandler(async (req, res, next) => {
  const tenantId = Number(req.params.tenantId || req.headers['x-tenant-id']);
  if (!tenantId) {
    throw new AppError('Tenant context is required.', 400, '01');
  }

  const tenantUser = await rbacRepository.getTenantUserByUserId(tenantId, req.user.userId);
  if (!tenantUser || tenantUser.membership_status !== 'ACTIVE') {
    throw new AppError('You are not an active member of this tenant.', 403, '06');
  }

  req.tenantId = tenantId;
  req.tenantUser = tenantUser;
  next();
});

module.exports = {
  requireTenantMember
};
