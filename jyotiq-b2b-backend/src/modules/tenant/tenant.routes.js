const express = require('express');
const tenantController = require('./tenant.controller');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');
const { validateCreateTenant, validateAddTenantUser } = require('./tenant.validator');

const router = express.Router();

router.post('/', authMiddleware, tenantController.createTenant);
router.get('/my', authMiddleware, tenantController.getMyTenants);
router.get('/:tenantId', authMiddleware, 
  // requirePermission('tenant.read'), 
  tenantController.getTenantById);
router.post(
  '/:tenantId/users',
  authMiddleware,
  // requirePermission('tenant.user.add'),
  validateAddTenantUser,
  tenantController.addUserToTenant
);
router.get(
  '/:tenantId/users',
  authMiddleware,
  // requirePermission('tenant.user.list'),
  tenantController.listTenantUsers
);
router.get(
  '/:tenantId/details',
  authMiddleware,
  // requirePermission('tenant.user.list'),
  tenantController.getTenantDetails
);

router.post(
  '/:tenantId/update',
  authMiddleware,
  // requirePermission('tenant.user.list'),
  tenantController.updateTenantDetails
);

router.get(
  '/:tenantId/configuration',
  authMiddleware,
  tenantController.getTenantConfiguration
);

router.post(
  '/:tenantId/configuration',
  authMiddleware,
  tenantController.upsertTenantConfiguration
);

module.exports = router;