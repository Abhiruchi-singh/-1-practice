const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');
const controller = require('./design-studio.controller');
const AppError = require('../../common/errors/app-error');
const {
  validateGenerate,
  validateResume,
  validateRetry,
  validateUpsertPillars,
  validateStatusQuery
} = require('./design-studio.validator');

const router = express.Router();

// Enforce auth and extract tenant context for all Design Studio operations
router.use(authMiddleware);
router.use((req, res, next) => {
  const tenantId = Number(req.headers['x-tenant-id']);
  if (!tenantId) {
    return next(new AppError('Tenant context (x-tenant-id header) is required.', 400, '01'));
  }
  req.user.tenantId = tenantId;
  next();
});

// General Design Studio Operations
router.post('/generate', validateGenerate, controller.generate);
router.get('/status/:threadUuid', validateStatusQuery, controller.getStatus);
router.post('/resume/:threadUuid', validateResume, controller.resume);
router.post('/retry/:threadUuid', validateRetry, controller.retry);
router.get('/templates/:threadUuid', validateStatusQuery, controller.getTemplate);

// Tenant contexts endpoints requiring permissions
router.get('/threads', requirePermission('design_studio.read'), controller.listThreads);
router.get('/pillars/:businessProfileId', requirePermission('design_studio.read'), validateUpsertPillars, controller.getPillars);
router.put('/pillars/:businessProfileId', requirePermission('design_studio.manage'), validateUpsertPillars, controller.upsertPillars);

module.exports = router;
