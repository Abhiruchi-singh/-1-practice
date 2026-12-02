const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const catalogController = require('./catalog.controller');
const {
  validateCreateProduct,
  validateCreateProductEntity,
  validateCreateFeature,
  validateCreatePlan,
  validateAttachProductToPlan,
  validateAttachFeatureToPlan,
  validateAddPlanEntitlement,
  validateAddPricingSlab,
  validateCreateModule,
  validateAttachModuleToPlan
} = require('./catalog.validator');

const router = express.Router();

router.get('/getAllPlans', catalogController.getAllPlans);
router.post('/products', authMiddleware, validateCreateProduct, catalogController.createProduct);
router.post('/product-entities', authMiddleware, validateCreateProductEntity, catalogController.createProductEntity);
router.post('/features', authMiddleware, validateCreateFeature, catalogController.createFeature);
router.post('/plans', authMiddleware, validateCreatePlan, catalogController.createPlan);
router.post('/plan-products', authMiddleware, validateAttachProductToPlan, catalogController.attachProductToPlan);
router.post('/plan-features', authMiddleware, validateAttachFeatureToPlan, catalogController.attachFeatureToPlan);
router.post('/plan-entitlements', authMiddleware, validateAddPlanEntitlement, catalogController.addPlanEntitlement);
router.post('/plan-pricing-slabs', authMiddleware, validateAddPricingSlab, catalogController.addPricingSlab);
router.get('/plans/:planId/full', authMiddleware, catalogController.getPlanFullById);
router.post('/modules', authMiddleware, validateCreateModule, catalogController.createModule);
router.post('/plan-modules', authMiddleware, validateAttachModuleToPlan, catalogController.attachModuleToPlan);

module.exports = router;