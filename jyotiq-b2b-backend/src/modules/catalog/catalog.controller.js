const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const catalogService = require('./catalog.service');

const createProduct = asyncHandler(async (req, res) => {
  const result = await catalogService.createProduct(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Product created successfully.', 201);
});

const createProductEntity = asyncHandler(async (req, res) => {
  const result = await catalogService.createProductEntity(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Product entity created successfully.', 201);
});

const createFeature = asyncHandler(async (req, res) => {
  const result = await catalogService.createFeature(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Feature created successfully.', 201);
});

const createPlan = asyncHandler(async (req, res) => {
  const result = await catalogService.createPlan(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Plan created successfully.', 201);
});

const attachProductToPlan = asyncHandler(async (req, res) => {
  const result = await catalogService.attachProductToPlan(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Product attached to plan successfully.', 201);
});

const attachFeatureToPlan = asyncHandler(async (req, res) => {
  const result = await catalogService.attachFeatureToPlan(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Feature attached to plan successfully.', 201);
});

const addPlanEntitlement = asyncHandler(async (req, res) => {
  const result = await catalogService.addPlanEntitlement(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Plan entitlement added successfully.', 201);
});

const addPricingSlab = asyncHandler(async (req, res) => {
  const result = await catalogService.addPricingSlab(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Pricing slab added successfully.', 201);
});

const getPlanFullById = asyncHandler(async (req, res) => {
  const result = await catalogService.getPlanFullById(Number(req.params.planId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const createModule = asyncHandler(async (req, res) => {
  const result = await catalogService.createModule(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Module created successfully.', 201);
});

const attachModuleToPlan = asyncHandler(async (req, res) => {
  const result = await catalogService.attachModuleToPlan(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Module attached to plan successfully.', 201);
});

const getAllPlans = asyncHandler(async (req, res) => {
  const result = await catalogService.getAllPlans();
  return sendSuccess(res, result, 'Request successful.', 200);
});

module.exports = {
  createProduct,
  createProductEntity,
  createFeature,
  createPlan,
  attachProductToPlan,
  attachFeatureToPlan,
  addPlanEntitlement,
  addPricingSlab,
  getPlanFullById,
  createModule,
  attachModuleToPlan,
  getAllPlans
};