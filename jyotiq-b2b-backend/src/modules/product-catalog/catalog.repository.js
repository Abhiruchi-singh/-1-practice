// catalog.repository.js
const db = require('../../config/db');
const { callProcedure } = require('../../infrastructure/database/stored-procedure');
// ── Services ──
const createService = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_service_create', [
    payload.tenantId, payload.parentId || null, payload.externalId || null,
    payload.name, payload.description || null, payload.icon || null,
    payload.catalogType, payload.mode || 'SOLO', payload.sortOrder || 0,
    payload.discountType || null, payload.discountValue || 0,
    payload.discountLabel || null, payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listServices = async (tenantId, parentId, catalogType, status) => {
  const result = await callProcedure('sp_catalog_service_list', [
    tenantId, parentId ?? null, catalogType || null, status || null
  ]);
  return result[0] || [];
};

const updateService = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_service_update', [
    payload.id, payload.name, payload.description || null,
    payload.icon || null, payload.sortOrder || 0,
    payload.discountType || null, payload.discountValue || 0,
    payload.discountLabel || null, payload.status || 'ACTIVE'
  ], connection);
  return result[0][0] || null;
};

const deleteService = async (id, connection) => {
  const result = await callProcedure('sp_catalog_service_delete', [id], connection);
  return result[0][0] || null;
};

// ── Providers ──
const createProvider = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_provider_create', [
    payload.tenantId, payload.userId || null, payload.externalId || null,
    payload.name, payload.description || null, payload.profileImage || null,
    payload.meta ? JSON.stringify(payload.meta) : null, payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listProviders = async (tenantId, status) => {
  const result = await callProcedure('sp_catalog_provider_list', [tenantId, status || null]);
  return result[0] || [];
};

const updateProvider = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_provider_update', [
    payload.id, payload.name, payload.description || null,
    payload.profileImage || null,
    payload.meta ? JSON.stringify(payload.meta) : null,
    payload.status || 'ACTIVE'
  ], connection);
  return result[0][0] || null;
};

const addProviderToService = async (serviceId, providerId, sortOrder, connection) => {
  const result = await callProcedure('sp_catalog_service_provider_add', [
    serviceId, providerId, sortOrder || 0
  ], connection);
  return result[0][0] || null;
};

const removeProviderFromService = async (serviceId, providerId, connection) => {
  const result = await callProcedure('sp_catalog_service_provider_remove', [
    serviceId, providerId
  ], connection);
  return result[0][0] || null;
};

// ── Variants ──
const createVariant = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_variant_create', [
    payload.tenantId, payload.serviceId, payload.providerId || null,
    payload.externalId || null, payload.name, payload.description || null,
    payload.durationMinutes || null, payload.quantity || null,
    payload.unit || null, payload.price, payload.currencyCode || 'INR',
    payload.discountType || null, payload.discountValue || 0,
    payload.discountLabel || null, payload.sortOrder || 0, payload.createdBy, payload.isAddon || 0
  ], connection);
  return result[0][0] || null;
};

const listVariants = async (serviceId, providerId, status) => {
  const result = await callProcedure('sp_catalog_variant_list', [
    serviceId, providerId ?? null, status || null
  ]);
  return result[0] || [];
};

const listVariantsById = async (variantId) => {
  const result = await callProcedure('sp_catalog_variant_list_by_id', [
    variantId
  ]);
  return result[0] || [];
};

const updateVariant = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_variant_update', [
    payload.id, payload.name, payload.description || null,
    payload.durationMinutes || null, payload.quantity || null,
    payload.unit || null, payload.price,
    payload.discountType || null, payload.discountValue || 0,
    payload.discountLabel || null, payload.sortOrder || 0,
    payload.status || 'ACTIVE', payload.isAddon || null
  ], connection);
  return result[0][0] || null;
};

// ── Offers ──
const createOffer = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_offer_create', [
    payload.tenantId, payload.serviceId || null,
    payload.offerType, payload.name, payload.description || null,
    payload.buyQuantity || null, payload.getQuantity || 1,
    payload.loyaltyThreshold || null, payload.firstNCount || null,
    payload.discountType || null, payload.discountValue || 0,
    payload.minOrderAmount || 0, payload.maxDiscountCap || null,
    payload.appliesTo || 'ALL_VARIANTS', payload.variantId || null,
    payload.usageLimit || null, payload.perClientLimit || null,
    payload.validFrom || null, payload.validUntil || null,
    payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listOffers = async (tenantId, serviceId, status) => {
  const result = await callProcedure('sp_catalog_offer_list', [
    tenantId, serviceId || null, status || null
  ]);
  return result[0] || [];
};

const listAllOffers = async (tenantId, serviceId, status) => {
  const result = await callProcedure('sp_catalog_all_offer_list', [
    tenantId, serviceId || null, status || null
  ]);
  return result[0] || [];
};

// ── Public Catalog ──
const getPublicCatalog = async (tenantId, catalogType, providerId) => {
  const result = await callProcedure('sp_catalog_public_get', [
    tenantId, catalogType || null, providerId || null
  ]);
  return {
    services: result[0] || [],
    subservices: result[1] || [],
    providers: result[2] || [],
    variants: result[3] || [],
    offers: result[4] || []
  };
};

// ── Orders ──
const getPaymentMethodFeeConfig = async (tenantId, paymentMethod) => {
  const result = await callProcedure('sp_tenant_payment_method_fee_get', [
    tenantId,
    paymentMethod
  ]);
  return result[0][0] || null;
};

const createOrder = async (payload, connection) => {
  console.log(payload);
  
  const result = await callProcedure('sp_catalog_order_create', [
    payload.tenantId,
    payload.bookingMethod || 'CATALOG',
    payload.catalogType,
    payload.paymentMethod,
    payload.serviceId,
    payload.subserviceId || null,
    payload.providerId || null,
    payload.variantId,
    payload.offerId || null,
    payload.referralCodeId || null,
    payload.referralCode || null,
    payload.referralDiscount || 0,
    payload.influencerId || null,
    payload.influencerName || null,
    payload.clientUserId || null,
    payload.clientName,
    payload.clientMobile,
    payload.clientEmail || null,
    payload.scheduledDate || null,
    payload.scheduledStart || null,
    payload.scheduledEnd || null,
    payload.quantity || 1,
    payload.unitPrice,
    payload.discountAmount || 0,
    payload.offerDiscount || 0,
    payload.totalDiscount || 0,
    payload.totalTax || 0,
    payload.paymentMethodFee || 0,
    payload.hasExtraPurchase ? 1 : 0,
    payload.extraPurchaseNotes || null,
    payload.extraPurchaseAmount || 0,
    payload.totalAmount,
    payload.amountPaid != null ? payload.amountPaid : (payload.bookingAmount || 0),
    payload.currencyCode || 'INR',
    payload.notes || null,
    payload.meta ? JSON.stringify(payload.meta) : null,
    payload.createdBy || null
  ], connection);

  return result[0][0] || null;
};

const updateOrderStatusSave = async (payload, connection) => {

  console.log(payload);

  const result = await callProcedure('sp_catalog_order_update_status', [
    payload.id, payload.orderStatus || null, payload.paymentStatus || null,
    payload.razorpayOrderId || null, payload.razorpayPaymentId || null, payload.amountPaid, payload.paymentMethod || null
  ], connection);
  return result[0][0] || null;
};

const updateOrderStatus = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_order_update_status', [
    payload.id,
    payload.orderStatus || null,
    payload.paymentStatus || null,
    payload.razorpayOrderId || null,
    payload.razorpayPaymentId || null,
    payload.amountPaid != null ? payload.amountPaid : null,
    payload.paymentMethod || null,
    payload.paymentMethodFee != null ? payload.paymentMethodFee : null,
    payload.totalAmount != null ? payload.totalAmount : null,
    payload.balanceAmount != null ? payload.balanceAmount : null,
    payload.paymentStage || null
  ], connection);

  return result[0][0] || null;
};

const listOrders = async (filters) => {
  const result = await callProcedure('sp_catalog_order_list', [
    filters.tenantId, filters.serviceId || null,
    filters.providerId || null, filters.orderStatus || null,
    filters.fromDate || null, filters.toDate || null,
    filters.clientMobile || null
  ]);
  return result[0] || [];
};

const bookedSlot = async (filters) => {
  const result = await callProcedure('sp_catalog_booked_slot', [
    filters.tenantId
  ]);
  return result[0] || [];
};

const getOrderByRazorpay = async (razorpayOrderId) => {
  const result = await callProcedure('sp_catalog_order_get_by_razorpay', [razorpayOrderId]);
  return result[0][0] || null;
};

// ── Loyalty ──
const updateLoyalty = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_loyalty_update', [
    payload.tenantId, payload.serviceId, payload.providerId || null,
    payload.clientMobile, payload.clientUserId || null, payload.threshold
  ], connection);
  return result[0][0] || null;
};

// ── Webhooks ──
const upsertWebhook = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_webhook_upsert', [
    payload.tenantId, payload.serviceId || null, payload.providerId || null,
    payload.eventName, payload.url, payload.secret || null, payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listWebhooks = async (tenantId, serviceId) => {
  const result = await callProcedure('sp_catalog_webhook_list', [
    tenantId, serviceId || null
  ]);
  return result[0] || [];
};

const getBookingCommunicationConfig = async (tenantId, purpose) => {
  const result = await callProcedure('sp_get_booking_communication_config', [
    tenantId, purpose || null
  ]);
  return result[0][0] || null;
};

// catalog.repository.js

const getServiceById = async (serviceId) => {
  const result = await callProcedure('sp_catalog_service_get_by_id', [serviceId]);
  return result[0][0] || null;
};

const getTaxConfigByCurrencyCode = async (currencyCode) => {
  const result = await callProcedure('sp_country_tax_config_by_currency', [currencyCode]);
  return result[0][0] || null;
};

const createOrderItem = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_order_item_create', [
    payload.orderId,
    payload.variantId,
    payload.variantName,
    payload.quantity || 1,
    payload.unitPrice || 0,
    payload.discountAmount || 0,
    payload.taxPercentage || 0,
    payload.taxAmount || 0,
    payload.lineTotal || 0,
    payload.meta ? JSON.stringify(payload.meta) : null
  ], connection);

  return result[0][0] || null;
};

const updateOrderReferral = async (payload, connection) => {
  const result = await callProcedure('sp_catalog_order_update_referral', [
    payload.orderId,
    payload.referralCodeId,
    payload.referralCode,
    payload.referralDiscount || 0,
    payload.influencerId || null,
    payload.influencerName || null,
    payload.totalDiscount,
    payload.totalAmount,
    payload.updatedBy || null
  ], connection);

  return result[0][0] || null;
};

const getOrderById = async (orderId, connection) => {
  const result = await callProcedure('sp_catalog_order_get_by_id', [
    orderId
  ], connection);

  // CALL returns [rows]; normalize to a single order row (or null)
  const rows = result[0] || [];
  return Array.isArray(rows) ? (rows[0] || null) : rows;
};

const updateOfferStatus = async (
  id,
  tenantId,
  validFrom,
  validUntil,
  status,
  updatedBy
) => {
  const result = await callProcedure('sp_catalog_offer_update_status', [
    id,
    tenantId,
    validFrom || null,
    validUntil || null,
    status,
    updatedBy
  ]);

  return result[0]?.[0] || null;
};

const getTenantPaymentMethodFees = async (tenantId) => {
  const result = await callProcedure('sp_tenant_payment_method_fee_get_all', [tenantId]);
  return result[0] || [];
};

const addOrUpdateTenantPaymentMethodFee = async (payload, connection) => {
  const result = await callProcedure('sp_tenant_payment_method_fee_upsert', [
    payload.tenantId,
    payload.paymentMethod,
    payload.feeType,
    payload.feeValue,
    payload.status || 'ACTIVE',
    payload.createdBy || null
  ], connection);

  return result[0][0] || null;
};

const deleteTenantPaymentMethodFee = async (tenantId, paymentMethod, connection) => {
  const result = await callProcedure('sp_tenant_payment_method_fee_delete', [
    tenantId,
    paymentMethod
  ], connection);

  return result[0][0] || null;
};

const findOrderById = async (tenantId, orderId) => {
  const [rows] = await db.query(
    `
      SELECT *
      FROM catalog_orders
      WHERE id = ? AND tenant_id = ?
      LIMIT 1
    `,
    [orderId, tenantId]
  );

  return rows[0] || null;
};

const updateOrderFields = async (tenantId, orderId, updateData) => {
  const fields = Object.keys(updateData);

  if (!fields.length) {
    throw {
      message: 'No valid fields provided for update',
      status: 400
    };
  }

  const setClause = fields.map((field) => `${field} = ?`).join(', ');
  const values = fields.map((field) => updateData[field]);

  const [result] = await db.query(
    `
      UPDATE catalog_orders
      SET ${setClause}
      WHERE id = ? AND tenant_id = ?
    `,
    [...values, orderId, tenantId]
  );

  if (!result.affectedRows) {
    throw {
      message: 'Order not found.',
      status: 404
    };
  }

  return true;
};

const getOrderDetails = async (tenantId, orderId) => {
  const [results] = await db.query(
    `CALL sp_catalog_order_details(?, ?)`,
    [tenantId, orderId]
  );

  const order = results?.[0]?.[0] || null;
  const items = results?.[1] || [];

  return { order, items };
};


module.exports = {
  createService, listServices, updateService, deleteService,
  createProvider, listProviders, updateProvider,
  addProviderToService, removeProviderFromService,
  createVariant, listVariants, updateVariant,
  createOffer, listOffers,
  getPublicCatalog,
  createOrder, updateOrderStatus, listOrders, getOrderByRazorpay,
  updateLoyalty, getPaymentMethodFeeConfig,
  getTenantPaymentMethodFees,
  addOrUpdateTenantPaymentMethodFee,
  deleteTenantPaymentMethodFee,
  upsertWebhook, listWebhooks, getBookingCommunicationConfig, listVariantsById, bookedSlot,
  getServiceById, getTaxConfigByCurrencyCode, createOrderItem, updateOrderReferral,
  getOrderById, listAllOffers, updateOfferStatus,
  findOrderById, updateOrderFields, getOrderDetails

};