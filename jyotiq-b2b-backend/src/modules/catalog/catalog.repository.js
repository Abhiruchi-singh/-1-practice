const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const pool = require('../../config/db');

const createProduct = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_create_product',
    [
      payload.productCode,
      payload.productName,
      payload.description
    ],
    connection
  );

  return result[0][0] || null;
};

const createProductEntity = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_create_product_entity',
    [
      payload.productId,
      payload.entityCode,
      payload.entityName,
      payload.billingType,
      payload.resetPeriod
    ],
    connection
  );

  return result[0][0] || null;
};

const createFeature = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_create_feature',
    [
      payload.productId,
      payload.moduleId,
      payload.featureCode,
      payload.featureName,
      payload.description
    ],
    connection
  );

  return result[0][0] || null;
};

const createPlan = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_create_plan',
    [
      payload.planCode,
      payload.planName,
      payload.billingCycle,
      payload.basePrice,
      payload.currencyCode,
      payload.description
    ],
    connection
  );

  return result[0][0] || null;
};

const attachProductToPlan = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_attach_product_to_plan',
    [
      payload.planId,
      payload.productId
    ],
    connection
  );

  return result[0][0] || null;
};

const attachFeatureToPlan = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_attach_feature_to_plan',
    [
      payload.planId,
      payload.featureId,
      payload.isEnabled
    ],
    connection
  );

  return result[0][0] || null;
};

const addPlanEntitlement = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_add_plan_entitlement',
    [
      payload.planId,
      payload.productEntityId,
      payload.includedQty,
      payload.overageAllowed,
      payload.hardLimitEnabled
    ],
    connection
  );

  return result[0][0] || null;
};

const addPricingSlab = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_add_pricing_slab',
    [
      payload.planId,
      payload.productEntityId,
      payload.slabFrom,
      payload.slabTo,
      payload.unitPrice,
      payload.currencyCode
    ],
    connection
  );

  return result[0][0] || null;
};

const getPlanFullById = async (planId) => {
  const [planRows] = await pool.query(
    `SELECT id, plan_code, plan_name, billing_cycle, base_price, currency_code, description, status, created_at, updated_at
     FROM plans
     WHERE id = ?`,
    [planId]
  );

  if (!planRows.length) {
    return null;
  }

  const plan = planRows[0];

  // 1. Get plan_modules + modules + products for this plan
  const [planModuleRows] = await pool.query(
    `SELECT pm.plan_id, pm.module_id, pm.is_enabled,
            m.id AS module_id, m.product_id, m.module_code, m.module_name, m.description AS module_description, m.status AS module_status,
            p.product_code, p.product_name, p.description AS product_description, p.status AS product_status
     FROM plan_modules pm
     INNER JOIN modules m ON m.id = pm.module_id
     INNER JOIN products p ON p.id = m.product_id
     WHERE pm.plan_id = ?
     ORDER BY pm.module_id`,
    [planId]
  );

  // 2. Extract all module IDs for feature query
  const moduleIds = planModuleRows.map((row) => row.module_id);

  if (moduleIds.length === 0) {
    return {
      plan,
      modules: [],
      entitlements: [],
      pricingSlabs: []
    };
  }

  // 3. Get all features for these modules
  const [featureRows] = await pool.query(
    `SELECT f.id, f.product_id, f.module_id, f.feature_code, f.feature_name, f.description, f.status, f.display_category, f.display_group, f.tooltip, f.display_order
     FROM features f
     WHERE f.module_id IN (?)`,
    [moduleIds]
  );

  // 4. Build module → features map
  const moduleFeatureMap = new Map();
  for (const mod of planModuleRows) {
    moduleFeatureMap.set(mod.module_id, {
      id: mod.module_id,
      module_code: mod.module_code,
      module_name: mod.module_name,
      product_id: mod.product_id,
      product_code: mod.product_code,
      product_name: mod.product_name,
      module_description: mod.module_description,
      module_status: mod.module_status,
      product_status: mod.product_status,
      is_enabled: mod.is_enabled,
      features: []
    });
  }

  for (const feat of featureRows) {
    const mod = moduleFeatureMap.get(feat.module_id);
    if (mod) {
      mod.features.push({
        id: feat.id,
        feature_code: feat.feature_code,
        feature_name: feat.feature_name,
        description: feat.description,
        status: feat.status,
        display_category: feat.display_category,
        display_group: feat.display_group,
        tooltip: feat.tooltip,
        display_order: feat.display_order
      });
    }
  }

  const modules = Array.from(moduleFeatureMap.values());

  // 5. Get entitlements and pricing slabs (same as your current code)

  const [entitlementRows] = await pool.query(
    `SELECT pe.id, pe.plan_id, pe.product_entity_id, pe.included_qty, pe.overage_allowed, pe.hard_limit_enabled,
            e.product_id, e.entity_code, e.entity_name, e.billing_type, e.reset_period
     FROM plan_entitlements pe
     INNER JOIN product_entities e ON e.id = pe.product_entity_id
     WHERE pe.plan_id = ?`,
    [planId]
  );

  const [slabRows] = await pool.query(
    `SELECT id, plan_id, product_entity_id, slab_from, slab_to, unit_price, currency_code
     FROM plan_pricing_slabs
     WHERE plan_id = ?
     ORDER BY product_entity_id, slab_from ASC`,
    [planId]
  );

  return {
    plan,
    modules,
    entitlements: entitlementRows,
    pricingSlabs: slabRows
  };
};

const createModule = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_create_module',
    [
      payload.productId,
      payload.moduleCode,
      payload.moduleName,
      payload.description
    ],
    connection
  );

  return result[0][0] || null;
};

const attachModuleToPlan = async (payload, connection) => {
  const result = await callProcedure(
    'sp_catalog_attach_module_to_plan',
    [
      payload.planId,
      payload.moduleId,
      payload.isEnabled
    ],
    connection
  );

  return result[0][0] || null;
};

const getAllPlans = async () => {
  // 1. Get all plans
  const [planRows] = await pool.query(
    `SELECT id, plan_code, plan_name, billing_cycle, base_price, currency_code, description, status, created_at, updated_at
     FROM plans
     WHERE status = 'ACTIVE'`
  );

  if (!planRows.length) {
    return [];
  }

  const planIds = planRows.map((p) => p.id);

  // 2. Get all plan_modules + modules + products for these plans
  const [planModuleRows] = await pool.query(
    `SELECT pm.plan_id, pm.module_id, pm.is_enabled,
            m.id AS module_id, m.product_id, m.module_code, m.module_name, m.description AS module_description, m.status AS module_status,
            p.product_code, p.product_name, p.description AS product_description, p.status AS product_status
     FROM plan_modules pm
     INNER JOIN modules m ON m.id = pm.module_id
     INNER JOIN products p ON p.id = m.product_id
     WHERE pm.plan_id IN (?)
     ORDER BY pm.plan_id, pm.module_id`,
    [planIds]
  );

  const moduleIds = planModuleRows.map((row) => row.module_id);

  const moduleFeatureMap = new Map();

  planModuleRows.forEach((row) => {
    if (!moduleFeatureMap.has(row.module_id)) {
      moduleFeatureMap.set(row.module_id, {
        id: row.module_id,
        module_code: row.module_code,
        module_name: row.module_name,
        product_id: row.product_id,
        product_code: row.product_code,
        product_name: row.product_name,
        module_description: row.module_description,
        module_status: row.module_status,
        product_status: row.product_status,
        is_enabled: row.is_enabled,
        features: []
      });
    }
  });

  if (moduleIds.length === 0) {
    return planRows.map((plan) => ({
      plan,
      modules: [],
      entitlements: [],
      pricingSlabs: []
    }));
  }

  // 3. Get all features for these modules
  const [featureRows] = await pool.query(
    `SELECT f.id, f.product_id, f.module_id, f.feature_code, f.feature_name, f.description, f.status, f.display_category, f.display_group, f.tooltip, f.display_order
     FROM features f
     WHERE f.module_id IN (?)`,
    [moduleIds]
  );

  for (const feat of featureRows) {
    const mod = moduleFeatureMap.get(feat.module_id);
    if (mod) {
      mod.features.push({
        id: feat.id,
        feature_code: feat.feature_code,
        feature_name: feat.feature_name,
        description: feat.description,
        status: feat.status,
        display_category: feat.display_category,
        display_group: feat.display_group,
        tooltip: feat.tooltip,
        display_order: feat.display_order
      });
    }
  }

  // 4. Group modules by plan_id
  const planModuleMap = new Map();
  planIds.forEach((id) => planModuleMap.set(id, []));

  planModuleRows.forEach((row) => {
    const mod = moduleFeatureMap.get(row.module_id);
    if (mod) {
      const modules = planModuleMap.get(row.plan_id);
      modules.push(mod);
    }
  });

  // 5. Get entitlements and pricing slabs for all plans

  const [entitlementRows] = await pool.query(
    `SELECT pe.id, pe.plan_id, pe.product_entity_id, pe.included_qty, pe.overage_allowed, pe.hard_limit_enabled,
            e.product_id, e.entity_code, e.entity_name, e.billing_type, e.reset_period
     FROM plan_entitlements pe
     INNER JOIN product_entities e ON e.id = pe.product_entity_id
     WHERE pe.plan_id IN (?)`,
    [planIds]
  );

  const entitlementByPlan = new Map();
  planIds.forEach((id) => entitlementByPlan.set(id, []));

  entitlementRows.forEach((row) => {
    entitlementByPlan.get(row.plan_id).push(row);
  });

  const [slabRows] = await pool.query(
    `SELECT id, plan_id, product_entity_id, slab_from, slab_to, unit_price, currency_code
     FROM plan_pricing_slabs
     WHERE plan_id IN (?)
     ORDER BY plan_id, product_entity_id, slab_from ASC`,
    [planIds]
  );

  const pricingSlabsByPlan = new Map();
  planIds.forEach((id) => pricingSlabsByPlan.set(id, []));

  slabRows.forEach((row) => {
    pricingSlabsByPlan.get(row.plan_id).push(row);
  });

  // 6. Build final result
  const finalPlans = planRows.map((plan) => ({
    plan,
    modules: planModuleMap.get(plan.id) || [],
    entitlements: entitlementByPlan.get(plan.id) || [],
    pricingSlabs: pricingSlabsByPlan.get(plan.id) || []
  }));

  // 7. Dynamically aggregate and inject Enterprise Plan (API-driven without polluting DB)
  // We attach ALL available modules to Enterprise, so the frontend UI can dynamically render it.
  const allAvailableModules = Array.from(moduleFeatureMap.values());
  const enterprisePlan = {
    plan: {
      id: 'enterprise',
      plan_code: 'ENTERPRISE_CUSTOM',
      plan_name: 'Enterprise',
      billing_cycle: 'YEARLY',
      base_price: '0.00',
      currency_code: 'INR',
      description: 'Custom tailored enterprise solution',
      status: 'ACTIVE'
    },
    modules: allAvailableModules,
    entitlements: [],
    pricingSlabs: []
  };
  
  finalPlans.push(enterprisePlan);

  return finalPlans;
};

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