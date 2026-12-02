// modules/catalog-customizer/catalog-customizer.controller.js

const service = require('./catalog-customizer.service');
const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess, sendError } = require('../../common/utils/api-response');

const CatalogCustomizerController = {

    // ── CONFIG ─────────────────────────────────────────────────

    createConfig: asyncHandler(async (req, res) => {
        const { tenantId } = req.body;        // injected by auth middleware
        const { catalogId } = req.params;
        const data = await service.createConfig(tenantId, catalogId, req.body);
        return sendSuccess(res, data, 'Config created successfully.', 201);
    }),

    updateConfig: asyncHandler(async (req, res) => {
        const { tenantId } = req.body;
        const { configId } = req.params;
        const data = await service.updateConfig(configId, tenantId, req.body);
        return sendSuccess(res, data, 'Config updated successfully.');
    }),

    getConfig: asyncHandler(async (req, res) => {
        const { catalogId, tenantId } = req.params;
        const data = await service.getConfig(catalogId, tenantId);
        return sendSuccess(res, data, 'Config fetched successfully.');
    }),

    getFullConfig: asyncHandler(async (req, res) => {
        const { catalogId, tenantId } = req.params;
        const data = await service.getFullConfig(catalogId, tenantId);
        return sendSuccess(res, data, 'Full config fetched successfully.');
    }),

    deleteConfig: asyncHandler(async (req, res) => {
        const { configId, tenantId } = req.params;
        const data = await service.deleteConfig(configId, tenantId);
        return sendSuccess(res, data, 'Config deleted successfully.');
    }),

    // ── FLOWS ──────────────────────────────────────────────────

    createFlow: asyncHandler(async (req, res) => {
        const { configId } = req.params;
        const data = await service.createOrUpdateFlow(configId, null, req.body);
        return sendSuccess(res, data, 'Flow created successfully.', 201);
    }),

    updateFlow: asyncHandler(async (req, res) => {
        const { configId, flowId } = req.params;
        const data = await service.createOrUpdateFlow(configId, flowId, req.body);
        return sendSuccess(res, data, 'Flow updated successfully.');
    }),

    getFlows: asyncHandler(async (req, res) => {
        const { configId } = req.params;
        const data = await service.getFlows(configId);
        return sendSuccess(res, data, 'Flows fetched successfully.');
    }),

    getFlow: asyncHandler(async (req, res) => {
        const { flowId } = req.params;
        const data = await service.getFlow(flowId);
        return sendSuccess(res, data, 'Flow fetched successfully.');
    }),

    deleteFlow: asyncHandler(async (req, res) => {
        const { configId, flowId } = req.params;
        const data = await service.deleteFlow(flowId, configId);
        return sendSuccess(res, data, 'Flow deleted successfully.');
    }),

    cloneFlow: asyncHandler(async (req, res) => {
        const { flowId } = req.params;
        const { name } = req.body;
        const data = await service.cloneFlow(flowId, name);
        return sendSuccess(res, data, 'Flow cloned successfully.', 201);
    }),

    setDefaultFlow: asyncHandler(async (req, res) => {
        const { configId, flowId } = req.params;
        const data = await service.setDefaultFlow(flowId, configId);
        return sendSuccess(res, data, 'Default flow updated successfully.');
    }),

    // ── STEPS ──────────────────────────────────────────────────

    getStepRender: asyncHandler(async (req, res) => {
        const { flowId, stepOrder } = req.params;
        const data = await service.getStepRender(flowId, stepOrder);
        return sendSuccess(res, data, 'Step render fetched successfully.');
    }),

    updateStep: asyncHandler(async (req, res) => {
        const { flowId, stepId } = req.params;
        const data = await service.updateStep(stepId, flowId, req.body);
        return sendSuccess(res, data, 'Step updated successfully.');
    }),

    reorderSteps: asyncHandler(async (req, res) => {
        const { flowId } = req.params;
        const { step_ids } = req.body;
        const data = await service.reorderSteps(flowId, step_ids);
        return sendSuccess(res, data, 'Steps reordered successfully.');
    }),

    // ── FORM FIELDS ────────────────────────────────────────────

    getFormFields: asyncHandler(async (req, res) => {
        const { stepId } = req.params;
        const data = await service.getFormFields(stepId);
        return sendSuccess(res, data, 'Form fields fetched successfully.');
    }),

    upsertFormField: asyncHandler(async (req, res) => {
        const { stepId } = req.params;
        const data = await service.upsertFormField(stepId, req.body);
        return sendSuccess(res, data, 'Form field saved successfully.');
    }),

    bulkUpsertFormFields: asyncHandler(async (req, res) => {
        const { stepId } = req.params;
        const { fields } = req.body;
        const data = await service.bulkUpsertFormFields(stepId, fields);
        return sendSuccess(res, data, 'Form fields updated successfully.');
    }),

    deleteFormField: asyncHandler(async (req, res) => {
        const { stepId, fieldId } = req.params;
        const data = await service.deleteFormField(fieldId, stepId);
        return sendSuccess(res, data, 'Form field deleted successfully.');
    }),

    // ── PRESETS ────────────────────────────────────────────────

    getPresets: asyncHandler(async (req, res) => {
        const data = await service.getPresets();
        return sendSuccess(res, data, 'Presets fetched successfully.');
    }),

    applyPreset: asyncHandler(async (req, res) => {
        const { configId } = req.params;
        const { preset_id } = req.body;
        const data = await service.applyPreset(configId, preset_id);
        return sendSuccess(res, data, 'Preset applied successfully.', 201);
    }),
};

module.exports = CatalogCustomizerController;