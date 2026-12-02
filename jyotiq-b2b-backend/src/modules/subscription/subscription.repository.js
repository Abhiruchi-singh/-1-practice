const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const pool = require('../../config/db');

const createSubscription = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_create',
    [
      payload.tenantId,
      payload.planId,
      payload.countryCode,
      payload.subscriptionCode,
      payload.createdBy
    ],
    connection
  );

  return result?.[0]?.[0] || null;
};

const createSubscriptionV2 = async (payload, connection) => {
  console.log("create purchase");
  console.log(payload);
  
  const result = await callProcedure(
    'sp_subscription_create_v2',
    [
      payload.tenantId,
      payload.planId,
      payload.countryCode,
      payload.subscriptionCode,
      payload.createdBy,
      JSON.stringify(payload.addons),
      payload.addon_amount
    ],
    connection
  );

  return result?.[0]?.[0] || null;
};

const generateSubscriptionSnapshots = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_generate_snapshots',
    [
      payload.subscriptionId,
      payload.tenantId,
      payload.planId
    ],
    connection
  );

  return result;
};

const getActiveByTenant = async (tenantId) => {
  const result = await callProcedure('sp_subscription_get_active_by_tenant', [tenantId]);
  return result[0][0] || null;
};

const cancelSubscription = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_cancel',
    [
      payload.subscriptionId,
      payload.cancelReason,
      payload.changedBy
    ],
    connection
  );

  return result[0][0] || null;
};

const changePlan = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_change_plan',
    [
      payload.subscriptionId,
      payload.newPlanId,
      payload.newBillingCycle,
      payload.newBaseAmount,
      payload.changedBy
    ],
    connection
  );

  return result[0][0] || null;
};

const addAddon = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_add_addon',
    [
      payload.subscriptionId,
      payload.addonType,
      payload.productId,
      payload.moduleId,
      payload.featureId,
      payload.packageId,
      payload.productEntityId,
      payload.addonName,
      payload.extraQty,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const addEntitlementSnapshot = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_add_entitlement_snapshot',
    [
      payload.subscriptionId,
      payload.accessType,

      payload.productId,
      payload.moduleId,
      payload.featureId,
      payload.productEntityId,

      payload.accessCode,

      payload.includedQty || 0,
      payload.overageAllowed || 0,
      payload.hardLimitEnabled || 0,

      payload.sourceType || 'ADDON'
    ],
    connection
  );

  return result?.[0]?.[0] || null;
};

const generateSnapshot = async (payload, connection) => {
  const result = await callProcedure(
    'sp_subscription_generate_snapshot',
    [
      payload.subscriptionId,
      payload.tenantId,
      payload.planId
    ],
    connection
  );

  return result[0] || [];
};

const getModuleAddonPricingById = async (
  subscriptionId,
  moduleId,
  connection = null
) => {
  const result = await callProcedure(
    'sp_module_get_addon_pricing',
    [subscriptionId, moduleId],
    connection
  );

  return result?.[0]?.[0] || null;
};

const getModuleAddonPricingByIdV2 = async (moduleId,
  countryCode,
  connection = null
) => {
  const result = await callProcedure(
    'sp_module_get_addon_pricing_v2',
    [moduleId, countryCode],
    connection
  );

  return result?.[0]?.[0] || null;
};

const getFeatureAddonPricingById = async (
  subscriptionId,
  featureId,
  connection = null
) => {
  const result = await callProcedure(
    'sp_feature_get_addon_pricing',
    [subscriptionId, featureId],
    connection
  );

  return result?.[0]?.[0] || null;
};

const insertPendingPayment = async (payload, meta) => {
  const created_at = new Date();
  const { tenantId, razorpayOrderId, sourceType, status, metadata } = payload;

  const sql = `
    INSERT INTO pending_payments (
      tenant_id,
      razorpay_order_id,
      source_type,
      status,
      metadata,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const [result] = await pool.query(sql, [
    tenantId,
    razorpayOrderId,
    sourceType,
    status,
    JSON.stringify(metadata),
    created_at
  ]);

  return result.insertId;
};

const getPendingPaymentByOrderId = async (orderId) => {
  const [rows] = await pool.query(
    `SELECT id, tenant_id, subscription_id, addon_id, razorpay_order_id,
            source_type, status, metadata, created_at
     FROM pending_payments
     WHERE razorpay_order_id = ?`,
    [orderId]
  );

  return rows[0] || null;
};

const markPaymentAsPaid = async (orderId, payload) => {
  const { razorpayPaymentId, webhookEvent: event } = payload;

  const [rows] = await pool.query(
    `SELECT id, status, metadata
     FROM pending_payments
     WHERE razorpay_order_id = ?`,
    [orderId]
  );

  console.log(rows);


  if (!rows.length) {
    throw new Error(`No pending payment found for order ${orderId}`);
  }

  if (rows[0].status !== 'PENDING') {
    console.warn(
      `Order ${orderId}: payment already ${rows[0].status}, not updating`
    );
    return;
  }


  console.log("step 5 ");

  const upsql = `
    UPDATE pending_payments
    SET status = 'PAID',
        razorpay_payment_id = ?,
        metadata = JSON_SET(metadata, '$.event', ?)
    WHERE razorpay_order_id = ?
  `;


  console.log("step 5.3");

  console.log(upsql);
  console.log({ razorpayPaymentId, event, orderId });

  await pool.query(upsql, [razorpayPaymentId, event, orderId]);
};


module.exports = {
  createSubscription,
  getActiveByTenant,
  cancelSubscription,
  changePlan,
  addAddon,
  generateSnapshot,
  getModuleAddonPricingById,
  getFeatureAddonPricingById,
  insertPendingPayment,
  getPendingPaymentByOrderId,
  markPaymentAsPaid,
  generateSubscriptionSnapshots,
  getModuleAddonPricingByIdV2,
  createSubscriptionV2,
  addEntitlementSnapshot
};