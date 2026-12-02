const AppError = require('../../common/errors/app-error');

const validateCreatePermission = (req, res, next) => {
  const { permissionCode, permissionName, moduleName } = req.body;

  if (!permissionCode || !permissionName || !moduleName) {
    return next(new AppError('permissionCode, permissionName and moduleName are required.', 400, '01'));
  }

  next();
};

const validateCreateRole = (req, res, next) => {
  const { roleCode, roleName } = req.body;

  if (!roleCode || !roleName) {
    return next(new AppError('roleCode and roleName are required.', 400, '01'));
  }

  next();
};

const validateAssignPermissionToRole = (req, res, next) => {
  const { roleId, permissionId } = req.body;

  if (!roleId || !permissionId) {
    return next(new AppError('roleId and permissionId are required.', 400, '01'));
  }

  next();
};

const validateAssignRoleToTenantUser = (req, res, next) => {
  const { userId, roleId } = req.body;

  if (!userId || !roleId) {
    return next(new AppError('userId and roleId are required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCreatePermission,
  validateCreateRole,
  validateAssignPermissionToRole,
  validateAssignRoleToTenantUser
};