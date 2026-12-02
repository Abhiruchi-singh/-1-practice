const AppError = require('../../common/errors/app-error');
const env = require('../../config/env');
const subscriptionRepository = require('../subscription/subscription.repository');
const subscriptionService = require('../subscription/subscription.service');
const addonsRepository = require('../addon/addon.repository');
const tenantRepository = require('../tenant/tenant.repository');
const authRepository = require('../auth/auth.repository');
const pricingService = require('../pricing/pricing.service');
const bookingService = require('../astrology-catalog/astrology-catalog.service');
const catalogService = require('../product-catalog/catalog.service');
const jyotiqService = require('../../integrations/products/jyotiq.service');
const razorpayService = require('../../integrations/payments/razorpay.service');

const SUPPORTED_SOURCE_TYPES = [
  'PLAN_PURCHASE',
  'ADDON_MODULE',
  'ADDON_FEATURE',
  'ADDON_QUOTA_PACKAGE'
];

// Same guard as subscription.service: CORE tenants are billed by Core, never by Grovit.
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

/*
 * Server-side price resolution. The client never sends an amount — it sends
 * what it wants to buy, we look up the price. Metadata shape matches the
 * existing buy* functions so the shared finalize* functions work unchanged.
 */
const resolveOrderDetails = async (payload, currentUser) => {
  switch (payload.sourceType) {
    case 'PLAN_PURCHASE': {
      if (!payload.planId) throw new AppError('planId is required.', 400, '01');

      const plan = await pricingService.getSubscriptionPlanDetails(payload.planId);
      if (!plan) throw new AppError('Plan not found.', 404, '04');

      return {
        amountInPaise: Math.round(Number(plan.total_amount) * 100),
        currency: plan.currency_code || 'INR',
        receipt: `plan_${payload.tenantId}_${payload.planId}_${Date.now()}`,
        notes: {
          tenantId: String(payload.tenantId),
          planId: String(payload.planId),
          billingCycle: payload.billingCycle || plan.billing_cycle,
          createdBy: String(currentUser.userId),
          appName: 'GrovIT'
        },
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
          isAdminInitiated: false,
          addons: []
        }
      };
    }

    case 'ADDON_MODULE': {
      if (!payload.subscriptionId || !payload.moduleId) {
        throw new AppError('subscriptionId and moduleId are required.', 400, '01');
      }

      const addon = await subscriptionRepository.getModuleAddonPricingById(
        payload.subscriptionId,
        payload.moduleId
      );
      if (!addon) throw new AppError('Module addon pricing not found.', 404, '04');

      return {
        amountInPaise: Math.round(Number(addon.total_amount) * 100),
        currency: addon.currency_code || 'INR',
        receipt: `addon_module_${payload.subscriptionId}_${payload.moduleId}_${Date.now()}`,
        notes: {
          tenantId: String(payload.tenantId),
          subscriptionId: String(payload.subscriptionId),
          productId: payload.productId ? String(payload.productId) : null,
          moduleId: String(payload.moduleId),
          addonType: 'MODULE',
          createdBy: String(currentUser.userId)
        },
        metadata: {
          tenantId: payload.tenantId,
          subscriptionId: payload.subscriptionId,
          productId: payload.productId || null,
          moduleId: payload.moduleId,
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
      };
    }

    case 'ADDON_FEATURE': {
      if (!payload.subscriptionId || !payload.featureId) {
        throw new AppError('subscriptionId and featureId are required.', 400, '01');
      }

      const addon = await subscriptionRepository.getFeatureAddonPricingById(
        payload.subscriptionId,
        payload.featureId
      );
      if (!addon) throw new AppError('Feature addon pricing not found.', 404, '04');

      return {
        amountInPaise: Math.round(Number(addon.total_amount) * 100),
        currency: addon.currency_code || 'INR',
        receipt: `addon_feature_${payload.subscriptionId}_${payload.featureId}_${Date.now()}`,
        notes: {
          tenantId: String(payload.tenantId),
          subscriptionId: String(payload.subscriptionId),
          productId: payload.productId ? String(payload.productId) : null,
          featureId: String(payload.featureId),
          addonType: 'FEATURE',
          createdBy: String(currentUser.userId)
        },
        metadata: {
          tenantId: payload.tenantId,
          subscriptionId: payload.subscriptionId,
          productId: payload.productId || null,
          featureId: payload.featureId,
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
      };
    }

    case 'ADDON_QUOTA_PACKAGE': {
      if (!payload.subscriptionId || !payload.packageId) {
        throw new AppError('subscriptionId and packageId are required.', 400, '01');
      }

      const package = await addonsRepository.getAddonsQuotaAddonsPackageById(
        payload.subscriptionId,
        payload.packageId
      );
      if (!package) throw new AppError('package pricing not found.', 404, '04');

      return {
        amountInPaise: Math.round(Number(package.total_amount) * 100),
        currency: package.currency_code || 'INR',
        receipt: `addon_module_${payload.subscriptionId}_${payload.packageId}_${Date.now()}`,
        notes: {
          tenantId: String(payload.tenantId),
          subscriptionId: String(payload.subscriptionId),
          addonType: 'ENTITY_QUOTA',
          createdBy: String(currentUser.userId)
        },
        metadata: {
          tenantId: payload.tenantId,
          subscriptionId: payload.subscriptionId,
          packageId: payload.packageId,
          addonType: 'ENTITY_QUOTA',
          addonName: package.addon_name || package.module_name || 'Module Addon',
          extraQty: payload.extraQty || 0,
          amount: package.total_amount,
          currencyCode: package.currency_code || 'INR',
          startsAt: payload.startsAt || null,
          endsAt: payload.endsAt || null,
          createdBy: currentUser.userId,
          isAdminInitiated: false
        }
      };
    }

    default:
      throw new AppError('Unsupported sourceType.', 400, '01');
  }
};

const createPaymentOrder = async (payload, currentUser, meta) => {
  if (!payload.tenantId) {
    throw new AppError('tenantId is required.', 400, '01');
  }
  if (!SUPPORTED_SOURCE_TYPES.includes(payload.sourceType)) {
    throw new AppError(
      `Unsupported sourceType. Use one of: ${SUPPORTED_SOURCE_TYPES.join(', ')}.`,
      400,
      '01'
    );
  }

  await assertSelfServeBilling(payload.tenantId);

  const orderDetails = await resolveOrderDetails(payload, currentUser);

  const order = await razorpayService.createOrder({
    amount: orderDetails.amountInPaise,
    currency: orderDetails.currency,
    receipt: orderDetails.receipt,
    notes: orderDetails.notes
  });

  await subscriptionRepository.insertPendingPayment(
    {
      tenantId: payload.tenantId,
      razorpayOrderId: order.id,
      sourceType: payload.sourceType,
      status: 'PENDING',
      metadata: orderDetails.metadata
    },
    meta
  );

  await authRepository.insertAuditLog({
    tenantId: payload.tenantId,
    userId: currentUser.userId,
    eventName: 'payments.order_initialized',
    entityType: 'PENDING_PAYMENT',
    entityId: order.id,
    payloadJson: {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      sourceType: payload.sourceType
    },
    ipAddress: meta.ipAddress
  });

  return {
    sourceType: payload.sourceType,
    tenantId: payload.tenantId,
    amount: order.amount,
    currency: order.currency,
    razorpayOrderId: order.id,
    razorpayKey: env.razorpayKeyId,
    receipt: order.receipt
  };
};

/*
 * Instant UX check only — verifies the checkout signature and reports the
 * pending_payment status. Fulfillment happens exclusively via the webhook.
 */
const verifyPayment = async (payload) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = payload;

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new AppError(
      'razorpayOrderId, razorpayPaymentId and razorpaySignature are required.',
      400,
      '01'
    );
  }

  const verified = razorpayService.verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature
  });

  const pending = await subscriptionRepository.getPendingPaymentByOrderId(razorpayOrderId);

  return {
    verified,
    razorpayOrderId,
    paymentStatus: pending ? pending.status : 'NOT_FOUND',
    sourceType: pending ? pending.source_type : null
  };
};

const getOrderStatus = async (orderId) => {
  const pending = await subscriptionRepository.getPendingPaymentByOrderId(orderId);

  if (!pending) {
    throw new AppError('Order not found.', 404, '04');
  }

  return {
    razorpayOrderId: orderId,
    status: pending.status,
    sourceType: pending.source_type,
    createdAt: pending.created_at
  };
};

const dispatchFulfillment = async (sourceType, metadata, paymentInfo) => {
  switch (sourceType) {
    case 'PLAN_PURCHASE':
      return subscriptionService.finalizePlanPurchase(metadata, paymentInfo);
    case 'ADDON_MODULE':
      return subscriptionService.finalizeAddonModulePurchase(metadata, paymentInfo);
    case 'ADDON_FEATURE':
      return subscriptionService.finalizeAddonFeaturePurchase(metadata, paymentInfo);
    case 'ADDON_QUOTA_PACKAGE':
      return subscriptionService.finalizeAddonQuotaPackagePurchase(metadata, paymentInfo);
    case 'ASTRO_BOOKING':
      return bookingService.confirmBookingPayment(
        paymentInfo.razorpayOrderId,
        paymentInfo.razorpayPaymentId,
        metadata
      );
    case 'CATALOG_BOOKING':
    case 'CATALOG_ORDER':
      return catalogService.updatePaymentStatus({
        ...metadata,
        id: metadata.catalog_id,
        paymentStatus: 'PAID'
      });
    case 'BILL_PAYMENT':
    case 'bill_payment':
      return pricingService.updateBillPaymentStatus(metadata.billId, 'PAID');
    case 'ADDON_FLAMES':
      return jyotiqService.purchasePackage(
        metadata.mobile,
        metadata.country_code,
        metadata._id,
        metadata.amount
      );
    default:
      console.warn(`Unknown payment source_type: ${sourceType}`);
      return null;
  }
};

const handleRazorpayWebhook = async (req) => {
  const signature = req.headers['x-razorpay-signature'];

  if (!env.razorpayWebhookSecret) {
    throw new AppError('Razorpay webhook secret is not configured.', 500, '01');
  }

  if (!signature || !req.rawBody) {
    throw new AppError('Missing webhook signature.', 401, '01');
  }

  if (!razorpayService.verifyWebhookSignature(req.rawBody, signature)) {
    throw new AppError('Invalid webhook signature.', 401, '01');
  }

  const event = JSON.parse(req.rawBody.toString('utf8'));
  const eventName = event.event;
  const paymentEntity = event.payload?.payment?.entity;

  if (!paymentEntity || !paymentEntity.order_id) {
    return;
  }

  if (eventName !== 'payment.captured' && eventName !== 'order.paid') {
    return;
  }

  const pendingPayment = await subscriptionRepository.getPendingPaymentByOrderId(
    paymentEntity.order_id
  );

  if (!pendingPayment || pendingPayment.status !== 'PENDING') {
    return;
  }

  const metadata = typeof pendingPayment.metadata === 'string'
    ? JSON.parse(pendingPayment.metadata)
    : pendingPayment.metadata;

  // Claim first, then fulfill — replays hit the PENDING guard and exit.
  await subscriptionRepository.markPaymentAsPaid(paymentEntity.order_id, {
    razorpayOrderId: paymentEntity.order_id,
    razorpayPaymentId: paymentEntity.id,
    webhookEvent: eventName
  });

  try {
    await dispatchFulfillment(pendingPayment.source_type, metadata, {
      razorpayOrderId: paymentEntity.order_id,
      razorpayPaymentId: paymentEntity.id
    });
  } catch (err) {
    console.error(
      `Payment webhook fulfillment failed for order ${paymentEntity.order_id} (${pendingPayment.source_type})`,
      err
    );
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getOrderStatus,
  handleRazorpayWebhook
};
