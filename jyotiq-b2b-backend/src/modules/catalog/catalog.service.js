const { v4: uuidv4 } = require('uuid');
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const catalogRepository = require('./catalog.repository');
const authRepository = require('../auth/auth.repository');

const createProduct = async (payload, currentUser, meta) => {
  const product = await withTransaction(async (connection) => {
    const created = await catalogRepository.createProduct(
      {
        productCode: payload.productCode,
        productName: payload.productName,
        description: payload.description || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.product_created',
        entityType: 'PRODUCT',
        entityId: String(created.id),
        payloadJson: {
          productCode: created.product_code,
          productName: created.product_name
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'catalog.product_created.v1',
        eventVersion: 1,
        aggregateType: 'PRODUCT',
        aggregateId: String(created.id),
        payloadJson: {
          productId: created.id,
          productCode: created.product_code
        },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return product;
};

const createProductEntity = async (payload, currentUser, meta) => {
  const entity = await withTransaction(async (connection) => {
    const created = await catalogRepository.createProductEntity(
      {
        productId: payload.productId,
        entityCode: payload.entityCode,
        entityName: payload.entityName,
        billingType: payload.billingType || 'QUOTA',
        resetPeriod: payload.resetPeriod || 'MONTHLY'
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.product_entity_created',
        entityType: 'PRODUCT_ENTITY',
        entityId: String(created.id),
        payloadJson: {
          productId: created.product_id,
          entityCode: created.entity_code
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'catalog.product_entity_created.v1',
        eventVersion: 1,
        aggregateType: 'PRODUCT_ENTITY',
        aggregateId: String(created.id),
        payloadJson: {
          productEntityId: created.id,
          productId: created.product_id,
          entityCode: created.entity_code
        },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return entity;
};

const createFeature = async (payload, currentUser, meta) => {
  const feature = await withTransaction(async (connection) => {
    const created = await catalogRepository.createFeature(
      {
        productId: payload.productId,
        moduleId: payload.moduleId,
        featureCode: payload.featureCode,
        featureName: payload.featureName,
        description: payload.description || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.feature_created',
        entityType: 'FEATURE',
        entityId: String(created.id),
        payloadJson: {
          productId: created.product_id,
          moduleId: created.module_id,
          featureCode: created.feature_code
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return feature;
};

const createPlan = async (payload, currentUser, meta) => {
  const plan = await withTransaction(async (connection) => {
    const created = await catalogRepository.createPlan(
      {
        planCode: payload.planCode,
        planName: payload.planName,
        billingCycle: payload.billingCycle || 'MONTHLY',
        basePrice: payload.basePrice || 0,
        currencyCode: payload.currencyCode || 'INR',
        description: payload.description || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.plan_created',
        entityType: 'PLAN',
        entityId: String(created.id),
        payloadJson: {
          planCode: created.plan_code,
          planName: created.plan_name
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'catalog.plan_created.v1',
        eventVersion: 1,
        aggregateType: 'PLAN',
        aggregateId: String(created.id),
        payloadJson: {
          planId: created.id,
          planCode: created.plan_code
        },
        headersJson: {}
      },
      connection
    );

    return created;
  });

  return plan;
};

const attachProductToPlan = async (payload, currentUser, meta) => {
  const mapping = await withTransaction(async (connection) => {
    const created = await catalogRepository.attachProductToPlan(
      {
        planId: payload.planId,
        productId: payload.productId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.plan_product_attached',
        entityType: 'PLAN_PRODUCT',
        entityId: String(created.id),
        payloadJson: {
          planId: payload.planId,
          productId: payload.productId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return mapping;
};

const attachFeatureToPlan = async (payload, currentUser, meta) => {
  const mapping = await withTransaction(async (connection) => {
    const created = await catalogRepository.attachFeatureToPlan(
      {
        planId: payload.planId,
        featureId: payload.featureId,
        isEnabled: payload.isEnabled ? 1 : 0
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.plan_feature_attached',
        entityType: 'PLAN_FEATURE',
        entityId: String(created.id),
        payloadJson: {
          planId: payload.planId,
          featureId: payload.featureId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return mapping;
};

const addPlanEntitlement = async (payload, currentUser, meta) => {
  const entitlement = await withTransaction(async (connection) => {
    const created = await catalogRepository.addPlanEntitlement(
      {
        planId: payload.planId,
        productEntityId: payload.productEntityId,
        includedQty: payload.includedQty || 0,
        overageAllowed: payload.overageAllowed ? 1 : 0,
        hardLimitEnabled: payload.hardLimitEnabled ? 1 : 0
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.plan_entitlement_added',
        entityType: 'PLAN_ENTITLEMENT',
        entityId: String(created.id),
        payloadJson: {
          planId: payload.planId,
          productEntityId: payload.productEntityId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return entitlement;
};

const addPricingSlab = async (payload, currentUser, meta) => {
  const slab = await withTransaction(async (connection) => {
    const created = await catalogRepository.addPricingSlab(
      {
        planId: payload.planId,
        productEntityId: payload.productEntityId,
        slabFrom: payload.slabFrom,
        slabTo: payload.slabTo,
        unitPrice: payload.unitPrice,
        currencyCode: payload.currencyCode || 'INR'
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.pricing_slab_added',
        entityType: 'PLAN_PRICING_SLAB',
        entityId: String(created.id),
        payloadJson: {
          planId: payload.planId,
          productEntityId: payload.productEntityId,
          slabFrom: payload.slabFrom,
          slabTo: payload.slabTo
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return slab;
};

const getPlanFullById = async (planId) => {
  const result = await catalogRepository.getPlanFullById(planId);

  if (!result) {
    throw new AppError('Plan not found.', 404, '04');
  }

  return result;
};

const createModule = async (payload, currentUser, meta) => {
  const moduleRecord = await withTransaction(async (connection) => {
    const created = await catalogRepository.createModule(
      {
        productId: payload.productId,
        moduleCode: payload.moduleCode,
        moduleName: payload.moduleName,
        description: payload.description || null
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.module_created',
        entityType: 'MODULE',
        entityId: String(created.id),
        payloadJson: {
          productId: created.product_id,
          moduleCode: created.module_code
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return moduleRecord;
};

const attachModuleToPlan = async (payload, currentUser, meta) => {
  const mapping = await withTransaction(async (connection) => {
    const created = await catalogRepository.attachModuleToPlan(
      {
        planId: payload.planId,
        moduleId: payload.moduleId,
        isEnabled: payload.isEnabled ? 1 : 0
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'catalog.plan_module_attached',
        entityType: 'PLAN_MODULE',
        entityId: String(created.id),
        payloadJson: {
          planId: payload.planId,
          moduleId: payload.moduleId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });

  return mapping;
};

const getAllPlans = async () => {
  const result = await catalogRepository.getAllPlans();

  if (!result) {
    throw new AppError('Plan not found.', 404, '04');
  }

  return result;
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