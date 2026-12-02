const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const rbacController = require('./rbac.controller');
const {
  validateCreatePermission,
  validateCreateRole,
  validateAssignPermissionToRole,
  validateAssignRoleToTenantUser
} = require('./rbac.validator');

const router = express.Router();

router.post('/permissions', authMiddleware, validateCreatePermission, rbacController.createPermission);
router.post('/roles', authMiddleware, validateCreateRole, rbacController.createRole);
router.post('/role-permissions', authMiddleware, validateAssignPermissionToRole, rbacController.assignPermissionToRole);
router.post('/tenants/:tenantId/assign-role', authMiddleware, validateAssignRoleToTenantUser, rbacController.assignRoleToTenantUser);
router.get('/tenants/:tenantId/my-permissions', authMiddleware, rbacController.getMyPermissions);

module.exports = router;