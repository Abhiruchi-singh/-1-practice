const AppError = require('../../common/errors/app-error');

const validateCreateProduct = (req, res, next) => {
  const { productCode, productName } = req.body;

  if (!productCode || !productName) {
    return next(new AppError('productCode and productName are required.', 400, '01'));
  }

  next();
};

const validateCreateProductEntity = (req, res, next) => {
  const { productId, entityCode, entityName } = req.body;

  if (!productId || !entityCode || !entityName) {
    return next(new AppError('productId, entityCode and entityName are required.', 400, '01'));
  }

  next();
};

const validateCreateFeature = (req, res, next) => {
  const { productId, moduleId, featureCode, featureName } = req.body;

  if (!productId || !moduleId || !featureCode || !featureName) {
    return next(new AppError('productId, moduleId, featureCode and featureName are required.', 400, '01'));
  }

  next();
};

const validateCreatePlan = (req, res, next) => {
  const { planCode, planName } = req.body;

  if (!planCode || !planName) {
    return next(new AppError('planCode and planName are required.', 400, '01'));
  }

  next();
};

const validateAttachProductToPlan = (req, res, next) => {
  const { planId, productId } = req.body;

  if (!planId || !productId) {
    return next(new AppError('planId and productId are required.', 400, '01'));
  }

  next();
};

const validateAttachFeatureToPlan = (req, res, next) => {
  const { planId, featureId } = req.body;

  if (!planId || !featureId) {
    return next(new AppError('planId and featureId are required.', 400, '01'));
  }

  next();
};

const validateAddPlanEntitlement = (req, res, next) => {
  const { planId, productEntityId } = req.body;

  if (!planId || !productEntityId) {
    return next(new AppError('planId and productEntityId are required.', 400, '01'));
  }

  next();
};

const validateAddPricingSlab = (req, res, next) => {
  const { planId, productEntityId, slabFrom, slabTo, unitPrice } = req.body;

  if (
    !planId ||
    !productEntityId ||
    slabFrom === undefined ||
    slabTo === undefined ||
    unitPrice === undefined
  ) {
    return next(new AppError('planId, productEntityId, slabFrom, slabTo and unitPrice are required.', 400, '01'));
  }

  next();
};

const validateCreateModule = (req, res, next) => {
  const { productId, moduleCode, moduleName } = req.body;

  if (!productId || !moduleCode || !moduleName) {
    return next(new AppError('productId, moduleCode and moduleName are required.', 400, '01'));
  }

  next();
};

const validateAttachModuleToPlan = (req, res, next) => {
  const { planId, moduleId } = req.body;

  if (!planId || !moduleId) {
    return next(new AppError('planId and moduleId are required.', 400, '01'));
  }

  next();
};

module.exports = {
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
};