const { v4: uuidv4 } = require('uuid');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const subscriptionRepository = require('./subscription.repository');
const tenantRepository = require('../tenant/tenant.repository');
const authRepository = require('../auth/auth.repository');
const planRepository = require('../plan/plan.repository');
const addonsRepository = require('../addon/addon.repository');
const razorpayService = require('../../integrations/payments/razorpay.service');
const jyotiqService = require('../../integrations/products/jyotiq.service');
const bookingService = require('../astrology-catalog/astrology-catalog.service');
const catalogService = require('../product-catalog/catalog.service');
const invoiceService = require('../invoice/invoice.service');
const pricingService = require('../pricing/pricing.service');
const env = require('../../config/env');

/**
 * CORE-sourced tenants are billed by the Core platform; Grovit must never take
 * their money. Every self-serve Razorpay purchase path goes through this guard,
 * so a CORE tenant can never hold a Grovit-paid and a Core-managed subscription
 * at once (the "two rulebooks" guard).
 */
const assertSelfServeBilling = async (tenantId) => {
  const source = await tenantRepository.getTenantSource(tenantId);
  if (source === 'CORE') {
    throw new AppError(
      'Billing for this account is managed on the Core platform. Purchases are disabled in Grovit.',
      403,
      '03'
    );
  }
};

const createSubscription = async (payload, currentUser, meta) => {
  const result = await withTransaction(async (connection) => {
    const created = await subscriptionRepository.createSubscription(
      {
        tenantId: payload.tenantId,
        planId: payload.planId,
        subscriptionCode: payload.subscriptionCode || `SUB-${Date.now()}`,
        billingCycle: payload.billingCycle,
        baseAmount: payload.baseAmount,
        currencyCode: payload.currencyCode || 'INR',
        startsAt: payload.startsAt,
        endsAt: payload.endsAt || null,
        renewsAt: payload.renewsAt || null,
        createdBy: currentUser.userId
      },
      connection
    );

    const snapshots = await subscriptionRepository.generateSnapshot(
      {
        subscriptionId: created.id,
        tenantId: created.tenant_id,
        planId: created.plan_id
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: created.tenant_id,
        userId: currentUser.userId,
        eventName: 'subscription.created',
        entityType: 'SUBSCRIPTION',
        entityId: String(created.id),
        payloadJson: {
          subscriptionCode: created.subscription_code,
          planId: created.plan_id,
          snapshotCount: snapshots.length
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'subscription.created.v1',
        eventVersion: 1,
        aggregateType: 'SUBSCRIPTION',
        aggregateId: String(created.id),
        tenantId: created.tenant_id,
        payloadJson: {
          subscriptionId: created.id,
          tenantId: created.tenant_id,
          planId: created.plan_id
        },
        headersJson: {}
      },
      connection
    );

    return {
      subscription: created,
      snapshots
    };
  });

  return result;
};

const getActiveSubscriptionByTenant = async (tenantId) => {
  const subscription = await subscriptionRepository.getActiveByTenant(tenantId);

  if (!subscription) {
    throw new AppError('Active subscription not found.', 404, '04');
  }

  return subscription;
};

const cancelSubscription = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const canceled = await subscriptionRepository.cancelSubscription(
      {
        subscriptionId: payload.subscriptionId,
        cancelReason: payload.cancelReason,
        changedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: canceled.tenant_id,
        userId: currentUser.userId,
        eventName: 'subscription.canceled',
        entityType: 'SUBSCRIPTION',
        entityId: String(canceled.id),
        payloadJson: {
          cancelReason: payload.cancelReason
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return canceled;
  });
};

const changePlan = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const changed = await subscriptionRepository.changePlan(
      {
        subscriptionId: payload.subscriptionId,
        newPlanId: payload.newPlanId,
        newBillingCycle: payload.newBillingCycle,
        newBaseAmount: payload.newBaseAmount,
        changedBy: currentUser.userId
      },
      connection
    );

    const snapshots = await subscriptionRepository.generateSnapshot(
      {
        subscriptionId: changed.id,
        tenantId: changed.tenant_id,
        planId: changed.plan_id
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: changed.tenant_id,
        userId: currentUser.userId,
        eventName: 'subscription.plan_changed',
        entityType: 'SUBSCRIPTION',
        entityId: String(changed.id),
        payloadJson: {
          newPlanId: payload.newPlanId,
          snapshotCount: snapshots.length
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return {
      subscription: changed,
      snapshots
    };
  });
};

const addAddon = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const addon = await subscriptionRepository.addAddon(
      {
        subscriptionId: payload.subscriptionId,
        addonType: payload.addonType,
        productId: payload.productId || null,
        moduleId: payload.moduleId || null,
        featureId: payload.featureId || null,
        packageId: null,
        productEntityId: payload.productEntityId || null,
        addonName: payload.addonName,
        extraQty: payload.extraQty || 0,
        amount: payload.amount || 0,
        currencyCode: payload.currencyCode || 'INR',
        startsAt: payload.startsAt,
        endsAt: payload.endsAt || null,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'subscription.addon_added',
        entityType: 'SUBSCRIPTION_ADDON',
        entityId: String(addon.id),
        payloadJson: {
          subscriptionId: addon.subscription_id,
          addonType: addon.addon_type,
          addonName: addon.addon_name
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return addon;
  });
};

const buyPlan = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const plan = await pricingService.getSubscriptionPlanDetails(payload.planId);

  if (!plan) {
    throw new AppError('Plan not found.', 404, '04');
  }

  const amountInPaise = Math.round(Number(plan.total_amount) * 100);
  const receipt = `plan_${payload.tenantId}_${payload.planId}_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: plan.currency_code || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId),
      planId: String(payload.planId),
      billingCycle: payload.billingCycle || plan.billing_cycle,
      createdBy: String(currentUser.userId),
      appName: 'GrovIT'
    }
  });

  // ✅ Save pending payment
  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'PLAN_PURCHASE',
      status: 'PENDING',
      metadata: {
        ...plan,
        tenantId: payload.tenantId,
        planId: payload.planId,
        billingCycle: payload.billingCycle || plan.billing_cycle,
        baseAmount: plan.total_amount,
        currencyCode: plan.currency_code || 'INR',
        startsAt: payload.startsAt,
        endsAt: payload.endsAt || null,
        renewsAt: payload.renewsAt || null,
        subscriptionCode: payload.subscriptionCode || null,
        createdBy: currentUser.userId,
        isAdminInitiated: false
      }
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'subscription.plan_purchase_pending',
    entityType: 'PENDING_PAYMENT',
    entityId: order.id,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt,
      planId: plan.id
    },
    ipAddress: meta.ipAddress
  });

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(plan.total_amount)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent('https://grovit.ai/dashboard/dashboard-view')}`;

  return {
    tenantId: payload.tenantId,
    planId: payload.planId,
    planName: plan.plan_name,
    billingCycle: payload.billingCycle || plan.billing_cycle,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl
  };
};

const buyPlanWithAddons = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const plan = await pricingService.getSubscriptionPlanDetails(payload.planId);

  if (!plan) {
    throw new AppError('Plan not found.', 404, '04');
  }

  let addonTotal = 0;
  const addonDetails = [];

  for (const addon of payload.addons || []) {

    const pricing =
      await subscriptionRepository.getModuleAddonPricingByIdV2(
        addon.moduleId,
        plan.country_code
      );

    addonTotal += Number(pricing.total_amount);

    addonDetails.push(pricing);
  }

  console.log(addonDetails);


  const planAmount =
    Number(plan.total_amount);

  const grandTotal =
    planAmount + addonTotal;

  const amountInPaise = Math.round(Number(grandTotal) * 100);
  const receipt = `plan_${payload.tenantId}_${payload.planId}_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: plan.currency_code || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId),
      planId: String(payload.planId),
      billingCycle: payload.billingCycle || plan.billing_cycle,
      createdBy: String(currentUser.userId),
      appName: 'GrovIT'
    }
  });

  // ✅ Save pending payment
  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'PLAN_PURCHASE',
      status: 'PENDING',
      metadata: {
        ...plan,
        tenantId: payload.tenantId,
        planId: payload.planId,
        billingCycle: payload.billingCycle || plan.billing_cycle,
        baseAmount: grandTotal,
        addon_amount: addonTotal,
        currencyCode: plan.currency_code || 'INR',
        startsAt: payload.startsAt,
        endsAt: payload.endsAt || null,
        renewsAt: payload.renewsAt || null,
        subscriptionCode: payload.subscriptionCode || null,
        createdBy: currentUser.userId,
        isAdminInitiated: false,
        addons: addonDetails.map(a => ({
          addonType: 'MODULE',

          moduleId: a.id,

          addonName: a.module_name,

          amount: a.base_amount,

          taxAmount: a.tax_amount,

          totalAmount: a.total_amount,

          currencyCode: a.currency_code
        }))
      }
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'subscription.plan_purchase_pending',
    entityType: 'PENDING_PAYMENT',
    entityId: order.id,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt,
      planId: plan.id
    },
    ipAddress: meta.ipAddress
  });

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(grandTotal)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent('https://grovit.ai/dashboard/dashboard-view')}`;

  return {
    tenantId: payload.tenantId,
    planId: payload.planId,
    planName: plan.plan_name,
    billingCycle: payload.billingCycle || plan.billing_cycle,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl
  };
};

const buyAddonModule = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const addon = await subscriptionRepository.getModuleAddonPricingById(payload.subscriptionId, payload.moduleId);

  if (!addon) {
    throw new AppError('Module addon pricing not found.', 404, '04');
  }

  const amountInPaise = Math.round(Number(addon.total_amount) * 100);
  const productId = payload.productId || null;
  const moduleId = payload.moduleId;
  const subscriptionId = payload.subscriptionId;

  const receipt = `addon_module_${subscriptionId}_${moduleId}_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: addon.currency_code || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId),
      subscriptionId: String(subscriptionId),
      productId: productId ? String(productId) : null,
      moduleId: String(moduleId),
      addonType: 'MODULE',
      createdBy: String(currentUser.userId)
    }
  });

  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'ADDON_MODULE',
      status: 'PENDING',
      metadata: {
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId,
        productId: productId,
        moduleId: moduleId,
        addonType: 'MODULE',
        addonName: addon.addon_name || addon.module_name || 'Module Addon',
        extraQty: payload.extraQty || 0,
        amount: addon.total_amount,
        currencyCode: addon.currency_code || 'INR',
        startsAt: payload.startsAt || null,
        endsAt: payload.endsAt || null,
        createdBy: currentUser.userId,
        isAdminInitiated: false
      }
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'subscription.addon_module_purchase_initialized',
    entityType: 'SUBSCRIPTION_ADDON',
    entityId: `${subscriptionId}_module_${moduleId}`,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt,
      productId,
      moduleId
    },
    ipAddress: meta.ipAddress
  });

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(addon.total_amount)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent('https://grovit.ai/dashboard/dashboard-view')}`;

  return {
    subscriptionId: payload.subscriptionId,
    productId,
    moduleId,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl
  };
};

const buyAddonFeature = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const addon = await subscriptionRepository.getFeatureAddonPricingById(payload.subscriptionId, payload.featureId);

  if (!addon) {
    throw new AppError('Feature addon pricing not found.', 404, '04');
  }
  const amountInPaise = Math.round(Number(addon.total_amount) * 100);
  const productId = payload.productId || null;
  const featureId = payload.featureId;
  const subscriptionId = payload.subscriptionId;

  const receipt = `addon_feature_${subscriptionId}_${featureId}_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: addon.currency_code || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId),
      subscriptionId: String(subscriptionId),
      productId: productId ? String(productId) : null,
      featureId: String(featureId),
      addonType: 'FEATURE',
      createdBy: String(currentUser.userId)
    }
  });

  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'ADDON_FEATURE',
      status: 'PENDING',
      metadata: {
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId,
        productId: productId,
        featureId: featureId,
        addonType: 'FEATURE',
        addonName: addon.addon_name || addon.feature_name || 'Feature Addon',
        extraQty: payload.extraQty || 0,
        amount: addon.total_amount,
        currencyCode: addon.currency_code || 'INR',
        startsAt: payload.startsAt || null,
        endsAt: payload.endsAt || null,
        createdBy: currentUser.userId,
        isAdminInitiated: false
      }
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'subscription.addon_feature_purchase_initialized',
    entityType: 'SUBSCRIPTION_ADDON',
    entityId: `${subscriptionId}_feature_${featureId}`,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt,
      productId,
      featureId
    },
    ipAddress: meta.ipAddress
  });

  let redirectUrl = payload.redirectUrl || 'https://grovit.ai/dashboard/dashboard-view';

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(addon.total_amount)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent(redirectUrl)}`;

  return {
    subscriptionId: payload.subscriptionId,
    productId,
    featureId,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl
  };
};

const buyAddonQuotaPackages = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const package = await addonsRepository.getAddonsQuotaAddonsPackageById(payload.subscriptionId, payload.packageId);

  if (!package) {
    throw new AppError('package pricing not found.', 404, '04');
  }

  const amountInPaise = Math.round(Number(package.total_amount) * 100);
  const subscriptionId = payload.subscriptionId;
  const packageId = payload.packageId;

  const receipt = `addon_module_${subscriptionId}_${packageId}_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: package.currency_code || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId),
      subscriptionId: String(subscriptionId),
      addonType: 'ENTITY_QUOTA',
      createdBy: String(currentUser.userId)
    }
  });

  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'ADDON_QUOTA_PACKAGE',
      status: 'PENDING',
      metadata: {
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId,
        packageId : payload.packageId,
        addonType: 'ENTITY_QUOTA',
        addonName: package.addon_name || package.module_name || 'Module Addon',
        extraQty: payload?.extraQty || 0,
        amount: package.total_amount,
        currencyCode: package.currency_code || 'INR',
        startsAt: payload.startsAt || null,
        endsAt: payload.endsAt || null,
        createdBy: currentUser.userId,
        isAdminInitiated: false
      }
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'subscription.addon_module_purchase_initialized',
    entityType: 'SUBSCRIPTION_ADDON',
    entityId: `${subscriptionId}_module_${packageId}`,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt,
      packageId
    },
    ipAddress: meta.ipAddress
  });

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(package.total_amount)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent(payload.redirectUrl || 'https://grovit.ai/dashboard/dashboard-view')}`;

  return {
    subscriptionId: payload.subscriptionId,
    packageId,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl
  };
};

const buyJyotiqFlames = async (payload, currentUser, meta) => {
  await assertSelfServeBilling(payload.tenantId);
  const amountInPaise = Math.round(Number(payload.amount) * 100);

  const receipt = `addon_flames_${Date.now()}`;

  const order = await razorpayService.createOrder({
    amount: amountInPaise,
    currency: payload.currency || 'INR',
    receipt,
    notes: {
      tenantId: String(payload.tenantId)
    }
  });

  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: 'ADDON_FLAMES',
      status: 'PENDING',
      metadata: {
        tenantId: payload.tenantId,
        ...payload
      }
    },
    meta
  );

  let redirectUrl = payload.redirectUrl || 'https://grovit.ai/dashboard/dashboard-view';

  const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
    + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
    + `&email=${encodeURIComponent('info@astroraaga.com')}`
    + `&mobile=${encodeURIComponent('9168805979')}`
    + `&orderid=${encodeURIComponent(order.id)}`
    + `&amount=${encodeURIComponent(payload.amount)}`
    + `&currency=${encodeURIComponent('INR')}`
    + `&callback=${encodeURIComponent(redirectUrl)}`;

  return {
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt,
    paymentUrl,
    ...payload
  };
};

const calculateSubscriptionDates = (billingCycle, inputStartsAt = null) => {
  const startsAt = inputStartsAt ? new Date(inputStartsAt) : new Date();

  if (Number.isNaN(startsAt.getTime())) {
    throw new AppError('Invalid startsAt value.', 400, '01');
  }

  const endsAt = new Date(startsAt);

  if (billingCycle === 'MONTHLY') {
    endsAt.setMonth(endsAt.getMonth() + 1);
  } else if (billingCycle === 'YEARLY') {
    endsAt.setFullYear(endsAt.getFullYear() + 1);
  } else {
    throw new AppError('Unsupported billingCycle. Use MONTHLY or YEARLY.', 400, '01');
  }

  const startsAtDateOnly = startsAt.toISOString().split("T")[0];
  const endsAtDateOnly = endsAt.toISOString().split("T")[0];

  return {
    startsAt: startsAtDateOnly,
    endsAt: endsAtDateOnly
  };
};

const finalizePlanPurchase = async (metadata, paymentInfo) => {
  return withTransaction(async (connection) => {
    const { startsAt, endsAt } = calculateSubscriptionDates(
      metadata.billingCycle,
      metadata.startsAt || null
    );
    const created = await subscriptionRepository.createSubscriptionV2(
      {
        tenantId: metadata.tenantId,
        planId: metadata.planId,
        countryCode: metadata.countryCode || 'IN',
        subscriptionCode:
          metadata.subscriptionCode || `SUB-${Date.now()}`,
        createdBy: metadata.createdBy,
        addons: metadata.addons || [],
        addon_amount: metadata.addon_amount
      },
      connection
    );

    await pricingService.initializeTenantQuota(metadata.tenantId, metadata.planId);

    /*
     * Generate entitlement snapshots
     * Skip this if sp_subscription_create
     * already calls sp_subscription_generate_snapshots.
     */
    await subscriptionRepository.generateSubscriptionSnapshots(
      {
        subscriptionId: created.id,
        tenantId: metadata.tenantId,
        planId: metadata.planId
      },
      connection
    );

    await invoiceService.generateInvoice({
      tenantId: metadata.tenantId,
      sourceType: 'SUBSCRIPTION',
      sourceId: created.id,
      createdBy: metadata.createdBy || 1,
      sendEmail: true
    });






    /*
    const snapshots = await subscriptionRepository.generateSnapshot(
      {
        subscriptionId: created.id,
        tenantId: created.tenant_id,
        planId: created.plan_id
      },
      connection
    );

    */

    await authRepository.insertAuditLog(
      {
        tenantId: created.tenant_id,
        userId: metadata.createdBy,
        eventName: 'subscription.plan_purchase_completed',
        entityType: 'SUBSCRIPTION',
        entityId: String(created.id),
        payloadJson: {
          razorpayOrderId: paymentInfo.razorpayOrderId,
          razorpayPaymentId: paymentInfo.razorpayPaymentId,
          planId: created.plan_id,
          // snapshotCount: snapshots.length
        },
        ipAddress: 'razorpay-webhook' // or store from original request IP
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'subscription.created.v1',
        eventVersion: 1,
        aggregateType: 'SUBSCRIPTION',
        aggregateId: String(created.id),
        tenantId: created.tenant_id,
        payloadJson: {
          subscriptionId: created.id,
          tenantId: created.tenant_id,
          planId: created.plan_id,
          razorpayOrderId: paymentInfo.razorpayOrderId,
          razorpayPaymentId: paymentInfo.razorpayPaymentId
        },
        headersJson: {}
      },
      connection
    );

    const addons = Array.isArray(metadata.addons)
      ? metadata.addons
      : JSON.parse(metadata.addons || '[]');

    for (const addon of addons || []) {

      const addon11 = await subscriptionRepository.addAddon(
        {
          subscriptionId: created.id,
          addonType: 'MODULE',
          productId: metadata.productId || 1,
          moduleId: addon.moduleId,
          featureId: null,
          packageId: null,
          productEntityId: null,
          addonName: addon.addonName,
          extraQty: addon.extraQty || 0,
          amount: addon.totalAmount,
          currencyCode: addon.currencyCode || 'INR',
          startsAt: metadata.startsAt,
          endsAt: metadata.endsAt || null,
          createdBy: metadata.createdBy
        },
        connection
      );
    }

    return {
      subscription: created,
      // snapshots,
      payment: {
        razorpayOrderId: paymentInfo.razorpayOrderId,
        razorpayPaymentId: paymentInfo.razorpayPaymentId,
        verified: true
      }
    };
  });
};

// Similar pattern for addon modules / features
const finalizeAddonModulePurchase = async (metadata, paymentInfo) => {
  return withTransaction(async (connection) => {
    const addon = await subscriptionRepository.addAddon(
      {
        subscriptionId: metadata.subscriptionId,
        addonType: 'MODULE',
        productId: metadata.productId || null,
        moduleId: metadata.moduleId,
        featureId: null,
        productEntityId: null,
        addonName: metadata.addonName,
        extraQty: metadata.extraQty || 0,
        amount: metadata.amount,
        currencyCode: metadata.currencyCode || 'INR',
        startsAt: metadata.startsAt,
        endsAt: metadata.endsAt || null,
        createdBy: metadata.createdBy
      },
      connection
    );

    await subscriptionRepository.addEntitlementSnapshot(
      {
        subscriptionId: addon.subscription_id,

        accessType: 'MODULE',

        productId: addon.product_id,
        moduleId: addon.module_id,
        featureId: null,
        packageId: null,
        productEntityId: null,

        accessCode: addon.access_code,

        includedQty: 0,
        overageAllowed: 0,
        hardLimitEnabled: 0,

        sourceType: 'ADDON'
      },
      connection
    );

    invoiceService.generateInvoice({
      tenantId: metadata.tenantId, sourceType: "ADDON_PURCHASE", sourceId: addon.id,
      createdBy: 1, sendEmail: true
    });

    await authRepository.insertAuditLog(
      {
        userId: metadata.createdBy,
        eventName: 'subscription.addon_module_purchase_completed',
        entityType: 'SUBSCRIPTION_ADDON',
        entityId: String(addon.id),
        payloadJson: {
          subscriptionId: addon.subscription_id,
          addonType: addon.addon_type,
          moduleId: addon.module_id,
          razorpayOrderId: paymentInfo.razorpayOrderId,
          razorpayPaymentId: paymentInfo.razorpayPaymentId
        },
        ipAddress: 'razorpay-webhook'
      },
      connection
    );

    return {
      addon,
      payment: {
        razorpayOrderId: paymentInfo.razorpayOrderId,
        razorpayPaymentId: paymentInfo.razorpayPaymentId,
        verified: true
      }
    };
  });
};

const finalizeAddonFeaturePurchase = async (metadata, paymentInfo) => {
  return withTransaction(async (connection) => {
    const addon = await subscriptionRepository.addAddon(
      {
        subscriptionId: metadata.subscriptionId,
        addonType: 'FEATURE',
        productId: metadata.productId || null,
        moduleId: null,
        featureId: metadata.featureId,
        packageId: null,
        productEntityId: null,
        addonName: metadata.addonName,
        extraQty: metadata.extraQty || 0,
        amount: metadata.amount,
        currencyCode: metadata.currencyCode || 'INR',
        startsAt: metadata.startsAt,
        endsAt: metadata.endsAt || null,
        createdBy: metadata.createdBy
      },
      connection
    );

    await subscriptionRepository.addEntitlementSnapshot(
      {
        subscriptionId: addon.subscription_id,

        accessType: 'FEATURE',

        productId: addon.product_id,
        moduleId: addon.module_id,
        featureId: addon.feature_id,
        productEntityId: null,

        accessCode: addon.access_code,

        includedQty: 0,
        overageAllowed: 0,
        hardLimitEnabled: 0,

        sourceType: 'ADDON'
      },
      connection
    );

    invoiceService.generateInvoice({
      tenantId: metadata.tenantId, sourceType: "ADDON_PURCHASE", sourceId: addon.id,
      createdBy: metadata.tenantId, sendEmail: true
    });


    await authRepository.insertAuditLog(
      {
        userId: metadata.createdBy,
        eventName: 'subscription.addon_feature_purchase_completed',
        entityType: 'SUBSCRIPTION_ADDON',
        entityId: String(addon.id),
        payloadJson: {
          subscriptionId: addon.subscription_id,
          addonType: addon.addon_type,
          featureId: addon.feature_id,
          razorpayOrderId: paymentInfo.razorpayOrderId,
          razorpayPaymentId: paymentInfo.razorpayPaymentId
        },
        ipAddress: 'razorpay-webhook'
      },
      connection
    );

    return {
      addon,
      payment: {
        razorpayOrderId: paymentInfo.razorpayOrderId,
        razorpayPaymentId: paymentInfo.razorpayPaymentId,
        verified: true
      }
    };
  });
};

const finalizeAddonQuotaPackagePurchase = async (metadata, paymentInfo) => {
  return withTransaction(async (connection) => {
    const addon = await subscriptionRepository.addAddon(
      {
        subscriptionId: metadata.subscriptionId,
        addonType: 'ENTITY_QUOTA',
        productId: metadata.productId || null,
        moduleId: null,
        featureId: null,
        packageId: metadata.packageId,
        productEntityId: null,
        addonName: metadata.addonName,
        extraQty: metadata.extraQty || 0,
        amount: metadata.amount,
        currencyCode: metadata.currencyCode || 'INR',
        startsAt: metadata.startsAt,
        endsAt: metadata.endsAt || null,
        createdBy: metadata.createdBy
      },
      connection
    );

    await pricingService.addQuotaAddonByPackageId(metadata.tenantId,metadata.packageId);

    invoiceService.generateInvoice({
      tenantId: metadata.tenantId, sourceType: "ADDON_PURCHASE", sourceId: addon.id,
      createdBy: 1, sendEmail: true
    });

    await authRepository.insertAuditLog(
      {
        userId: metadata.createdBy,
        eventName: 'subscription.addon_module_purchase_completed',
        entityType: 'SUBSCRIPTION_ADDON',
        entityId: String(addon.id),
        payloadJson: {
          subscriptionId: addon.subscription_id,
          addonType: addon.addon_type,
          moduleId: addon.module_id,
          razorpayOrderId: paymentInfo.razorpayOrderId,
          razorpayPaymentId: paymentInfo.razorpayPaymentId
        },
        ipAddress: 'razorpay-webhook'
      },
      connection
    );

    return {
      addon,
      payment: {
        razorpayOrderId: paymentInfo.razorpayOrderId,
        razorpayPaymentId: paymentInfo.razorpayPaymentId,
        verified: true
      }
    };
  });
};

const handleRazorpayWebhook = async (req) => {
  const event = req.body; // JSON.parse(rawBody.toString('utf8'));

  const eventName = event.event;

  const paymentEntity = event.payload?.payment?.entity;

  const orderEntity = event.payload?.payment?.entity;

  console.log(event);
  console.log(orderEntity);
  

  if (!paymentEntity || !orderEntity || !orderEntity.id) {
    return;
  }

  if (eventName !== 'payment.captured' && eventName !== 'order.paid') {
    return;
  }

  const pendingPayment = await subscriptionRepository.getPendingPaymentByOrderId(orderEntity.order_id);

  if (!pendingPayment) {
    return;
  }

  if (pendingPayment.status !== 'PENDING') {
    return;
  }

  const metadata = typeof pendingPayment.metadata === 'string'
    ? JSON.parse(pendingPayment.metadata)
    : pendingPayment.metadata;

  await subscriptionRepository.markPaymentAsPaid(orderEntity.order_id,
    {
      razorpayOrderId: orderEntity.order_id,
      razorpayPaymentId: paymentEntity.id,
      webhookEvent: eventName
    }
  );

  if (pendingPayment.source_type === 'PLAN_PURCHASE') {
    await finalizePlanPurchase(
      metadata,
      {
        razorpayOrderId: orderEntity.order_id,
        razorpayPaymentId: paymentEntity.id
      }
    );
    return;
  }

  if (pendingPayment.source_type === 'ADDON_MODULE') {
    await finalizeAddonModulePurchase(
      metadata,
      {
        razorpayOrderId: orderEntity.order_id,
        razorpayPaymentId: paymentEntity.id
      }
    );
    return;
  }

  if (pendingPayment.source_type === 'ADDON_FEATURE') {
    await finalizeAddonFeaturePurchase(
      metadata,
      {
        razorpayOrderId: orderEntity.order_id,
        razorpayPaymentId: paymentEntity.id
      }
    );
  }

   if (pendingPayment.source_type === 'ADDON_QUOTA_PACKAGE') {
    await finalizeAddonQuotaPackagePurchase(
      metadata,
      {
        razorpayOrderId: orderEntity.order_id,
        razorpayPaymentId: paymentEntity.id
      }
    );
    return;
  }


  if (pendingPayment.source_type === 'ASTRO_BOOKING') {
    // const metadata = JSON.parse(pending.metadata);
    console.log("Booking payment");
    // console.log(pending)
    await bookingService.confirmBookingPayment(orderEntity.order_id, paymentEntity.id, metadata);
  }

  if (pendingPayment.source_type === 'CATALOG_BOOKING' || pendingPayment.source_type === 'CATALOG_ORDER') {
    // const metadata = JSON.parse(pending.metadata);
    console.log("Catalog Booking payment");
    // console.log(pending)
    await catalogService.updatePaymentStatus({...metadata, id: metadata.catalog_id, paymentStatus: "PAID" });
  }

  if (pendingPayment.source_type === 'BILL_PAYMENT' || pendingPayment.source_type === 'bill_payment') {
    // const metadata = JSON.parse(pending.metadata);
    console.log("Bill Payment payment success");
    // console.log(pending)
    await pricingService.updateBillPaymentStatus(metadata.billId, "PAID");
  }

  if (pendingPayment.source_type === 'ADDON_FLAMES') {
    const res = await jyotiqService.purchasePackage(metadata.mobile, metadata.country_code, metadata._id, metadata.amount)

    console.log(res);
  }
};

module.exports = {
  createSubscription,
  getActiveSubscriptionByTenant,
  cancelSubscription,
  changePlan,
  addAddon,
  buyPlan,
  buyAddonModule,
  buyAddonFeature,
  finalizePlanPurchase,
  finalizeAddonModulePurchase,
  finalizeAddonFeaturePurchase,
  finalizeAddonQuotaPackagePurchase,
  handleRazorpayWebhook,
  buyJyotiqFlames,
  buyPlanWithAddons,
  buyAddonQuotaPackages
};