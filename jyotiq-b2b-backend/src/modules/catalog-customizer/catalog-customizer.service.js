// modules/catalog-customizer/catalog-customizer.service.js

const repo = require('./catalog-customizer.repository');

const CatalogCustomizerService = {

  // ── CONFIG ─────────────────────────────────────────────────

  async createConfig(tenantId, catalogId, payload) {
    const existing = await repo.getConfigByCatalog(catalogId, tenantId);
    if (existing) throw { status: 409, message: 'Config already exists for this catalog. Use PUT to update.' };
    return repo.createConfig(tenantId, catalogId, payload);
  },

  async updateConfig(configId, tenantId, payload) {
    const updated = await repo.updateConfig(configId, tenantId, payload);
    if (!updated) throw { status: 404, message: 'Config not found' };
    return updated;
  },

  async getConfig(catalogId, tenantId) {
    const config = await repo.getConfigByCatalog(catalogId, tenantId);
    if (!config) throw { status: 404, message: 'No customizer config found for this catalog' };
    return config;
  },

  async getFullConfig(catalogId, tenantId) {
    const full = await repo.getFullConfig(catalogId, tenantId);
    if (!full) throw { status: 404, message: 'No customizer config found for this catalog' };
    return full;
  },

  async deleteConfig(configId, tenantId) {
    const deleted = await repo.deleteConfig(configId, tenantId);
    if (!deleted) throw { status: 404, message: 'Config not found' };
    return { message: 'Config deactivated' };
  },

  // ── FLOWS ──────────────────────────────────────────────────

  async createOrUpdateFlow(configId, flowId, body) {
    const { name, description, is_default = false, steps = [] } = body;
    if (!name) throw { status: 400, message: 'Flow name is required' };
    if (!steps.length) throw { status: 400, message: 'At least one step is required' };

    this._validateSteps(steps);

    const id = await repo.upsertFlow(configId, flowId || null, name, description, is_default, steps);
    return repo.getFlowById(id);
  },

  async getFlows(configId) {
    return repo.getFlowsByConfig(configId);
  },

  async getFlow(flowId) {
    const flow = await repo.getFlowById(flowId);
    if (!flow) throw { status: 404, message: 'Flow not found' };
    return flow;
  },

  async deleteFlow(flowId, configId) {
    const deleted = await repo.deleteFlow(flowId, configId);
    if (!deleted) throw { status: 404, message: 'Flow not found' };
    return { message: 'Flow deleted' };
  },

  async cloneFlow(sourceFlowId, newName) {
    if (!newName) throw { status: 400, message: 'New flow name is required' };
    const newFlowId = await repo.cloneFlow(sourceFlowId, newName);
    return repo.getFlowById(newFlowId);
  },

  async setDefaultFlow(flowId, configId) {
    const flow = await repo.setDefaultFlow(flowId, configId);
    if (!flow) throw { status: 404, message: 'Flow not found' };
    return flow;
  },

  // ── STEPS ──────────────────────────────────────────────────

  async getStepRender(flowId, stepOrder) {
    const step = await repo.getStepRender(flowId, parseInt(stepOrder));
    if (!step) throw { status: 404, message: 'Step not found' };
    return step;
  },

  async updateStep(stepId, flowId, payload) {
    const step = await repo.updateStep(stepId, flowId, payload);
    if (!step) throw { status: 404, message: 'Step not found' };
    return step;
  },

  async reorderSteps(flowId, stepIds) {
    if (!Array.isArray(stepIds) || !stepIds.length) {
      throw { status: 400, message: 'stepIds must be a non-empty array' };
    }
    await repo.reorderSteps(flowId, stepIds);
    return repo.getFlowById(flowId);
  },

  // ── FORM FIELDS ────────────────────────────────────────────

  async getFormFields(stepId) {
    return repo.getFormFields(stepId);
  },

  async upsertFormField(stepId, fieldData) {
    this._validateFormField(fieldData);
    return repo.upsertFormField(stepId, fieldData);
  },

  async bulkUpsertFormFields(stepId, fields) {
    if (!Array.isArray(fields)) throw { status: 400, message: 'fields must be an array' };
    fields.forEach(f => this._validateFormField(f));
    return repo.bulkUpsertFormFields(stepId, fields);
  },

  async deleteFormField(fieldId, stepId) {
    const deleted = await repo.deleteFormField(fieldId, stepId);
    if (!deleted) throw { status: 404, message: 'Field not found' };
    return { message: 'Field deleted' };
  },

  // ── PRESETS ────────────────────────────────────────────────

  async getPresets() {
    return repo.getPresetTemplates();
  },

  async applyPreset(configId, presetId) {
    const presets = await repo.getPresetTemplates();
    const preset = presets.find(p => p.id === presetId);
    if (!preset) throw { status: 404, message: 'Preset not found' };
    return this.createOrUpdateFlow(configId, null, {
      name: preset.name,
      description: preset.description,
      is_default: false,
      steps: preset.steps,
    });
  },

  // ── VALIDATION HELPERS ─────────────────────────────────────

  _validateSteps(steps) {
    const validTypes = [
      'service_selection', 'sub_service_selection', 'provider_selection',
      'package_selection', 'schedule', 'personal_details', 'coupon', 'payment'
    ];
    const orders = steps.map(s => s.step_order);
    if (new Set(orders).size !== orders.length) {
      throw { status: 400, message: 'Duplicate step_order values detected' };
    }
    // Payment must be last
    const paymentSteps = steps.filter(s => s.step_type === 'payment');
    if (paymentSteps.length > 1) throw { status: 400, message: 'Only one payment step is allowed' };
    if (paymentSteps.length === 1) {
      const maxOrder = Math.max(...orders);
      if (paymentSteps[0].step_order !== maxOrder) {
        throw { status: 400, message: 'Payment step must be the last step' };
      }
    }
    steps.forEach(s => {
      if (!validTypes.includes(s.step_type)) {
        throw { status: 400, message: `Invalid step_type: ${s.step_type}` };
      }
    });
  },

  _validateFormField(field) {
    const required = ['field_key', 'field_label', 'field_type', 'field_order'];
    required.forEach(k => {
      if (!field[k]) throw { status: 400, message: `Form field missing: ${k}` };
    });
    const validTypes = ['text', 'email', 'tel', 'number', 'date', 'time', 'datetime', 'textarea', 'select', 'radio', 'checkbox', 'file', 'location'];
    if (!validTypes.includes(field.field_type)) {
      throw { status: 400, message: `Invalid field_type: ${field.field_type}` };
    }
  },
};

module.exports = CatalogCustomizerService;