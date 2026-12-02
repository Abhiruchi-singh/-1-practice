// modules/catalog-customizer/catalog-customizer.routes.js

const express = require('express');
const router = express.Router();
const ctrl = require('./catalog-customizer.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

// ── CONFIG ─────────────────────────────────────────────────────
// POST   /catalog-customizer/catalogs/:catalogId/config       → create config
// GET    /catalog-customizer/catalogs/:catalogId/config       → get config (theme/topbar only)
// GET    /catalog-customizer/catalogs/:catalogId/config/full  → get full config (with flows + steps)
// PUT    /catalog-customizer/configs/:configId                → update config
// DELETE /catalog-customizer/configs/:configId                → soft delete config

router.post('/catalogs/:catalogId/config',        authMiddleware, ctrl.createConfig);
router.get('/tenants/:tenantId/catalogs/:catalogId/config',         authMiddleware, ctrl.getConfig);
router.get('/tenants/:tenantId/catalogs/:catalogId/config/full',    authMiddleware, ctrl.getFullConfig);
router.put('/configs/:configId',                  authMiddleware, ctrl.updateConfig);
router.delete('/tenants/:tenantId/configs/:configId',               authMiddleware, ctrl.deleteConfig);

// ── FLOWS ───────────────────────────────────────────────────────
// POST   /catalog-customizer/configs/:configId/flows              → create flow
// GET    /catalog-customizer/configs/:configId/flows              → list flows
// GET    /catalog-customizer/flows/:flowId                        → get flow with steps
// PUT    /catalog-customizer/configs/:configId/flows/:flowId      → update flow + steps (full replace)
// DELETE /catalog-customizer/configs/:configId/flows/:flowId      → delete flow
// POST   /catalog-customizer/flows/:flowId/clone                  → clone flow
// PATCH  /catalog-customizer/configs/:configId/flows/:flowId/default → set as default

router.post('/configs/:configId/flows',                        authMiddleware, ctrl.createFlow);
router.get('/configs/:configId/flows',                         authMiddleware, ctrl.getFlows);
router.get('/flows/:flowId',                                   authMiddleware, ctrl.getFlow);
router.put('/configs/:configId/flows/:flowId',                 authMiddleware, ctrl.updateFlow);
router.delete('/configs/:configId/flows/:flowId',              authMiddleware, ctrl.deleteFlow);
router.post('/flows/:flowId/clone',                            authMiddleware, ctrl.cloneFlow);
router.patch('/configs/:configId/flows/:flowId/default',       authMiddleware, ctrl.setDefaultFlow);

// ── STEPS ───────────────────────────────────────────────────────
// GET    /catalog-customizer/flows/:flowId/steps/:stepOrder/render → get step for rendering (public, no auth)
// PATCH  /catalog-customizer/flows/:flowId/steps/:stepId           → update single step config
// POST   /catalog-customizer/flows/:flowId/steps/reorder           → reorder steps

router.get('/flows/:flowId/steps/:stepOrder/render',  ctrl.getStepRender);   // public — called by catalog UI
router.patch('/flows/:flowId/steps/:stepId',          authMiddleware, ctrl.updateStep);
router.post('/flows/:flowId/steps/reorder',           authMiddleware, ctrl.reorderSteps);

// ── FORM FIELDS ─────────────────────────────────────────────────
// GET    /catalog-customizer/steps/:stepId/fields            → list fields
// POST   /catalog-customizer/steps/:stepId/fields            → upsert single field
// PUT    /catalog-customizer/steps/:stepId/fields/bulk       → bulk replace all fields
// DELETE /catalog-customizer/steps/:stepId/fields/:fieldId   → delete field

router.get('/steps/:stepId/fields',              authMiddleware, ctrl.getFormFields);
router.post('/steps/:stepId/fields',             authMiddleware, ctrl.upsertFormField);
router.put('/steps/:stepId/fields/bulk',         authMiddleware, ctrl.bulkUpsertFormFields);
router.delete('/steps/:stepId/fields/:fieldId',  authMiddleware, ctrl.deleteFormField);

// ── PRESETS ─────────────────────────────────────────────────────
// GET    /catalog-customizer/presets                          → list preset templates
// POST   /catalog-customizer/configs/:configId/presets/apply → apply preset to config

router.get('/presets',                                     authMiddleware, ctrl.getPresets);
router.post('/configs/:configId/presets/apply',            authMiddleware, ctrl.applyPreset);

module.exports = router;