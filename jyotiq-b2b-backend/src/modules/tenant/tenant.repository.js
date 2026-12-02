const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const db = require('../../config/db');

const createTenant = async (payload, connection) => {
  const result = await callProcedure(
    'sp_tenant_create',
    [
      payload.uuid,
      payload.tenantCode,
      payload.tenantName,
      payload.legalName,
      payload.email,
      payload.mobile,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const getTenantById = async (tenantId) => {
  const result = await callProcedure('sp_tenant_get_by_id', [tenantId]);
  return result[0][0] || null;
};

const listTenantsByUser = async (userId) => {
  const result = await callProcedure('sp_tenant_list_by_user', [userId]);
  return result[0] || [];
};

const addUserToTenant = async (payload, connection) => {
  const result = await callProcedure(
    'sp_tenant_add_user',
    [
      payload.tenantId,
      payload.userId,
      payload.memberCode,
      payload.membershipStatus,
      payload.isOwner
    ],
    connection
  );

  return result[0][0] || null;
};

const listTenantUsers = async (tenantId) => {
  const result = await callProcedure('sp_tenant_list_users', [tenantId]);
  return result[0] || [];
};

const getTenantDetails = async (tenantId) => {
  const result = await callProcedure(
    'sp_tenant_get_profile',
    [tenantId]
  );

  return result[0]?.[0] || null;
};


const updateTenantDetails = async (tenantId, payload) => {
  const result = await callProcedure(
    'sp_tenant_update_profile',
    [
      tenantId,
      payload.tenantName,
      payload.legalName,

      payload.email,
      payload.mobile,

      payload.countryCode,
      payload.currencyCode,

      payload.timezone,
      payload.languageCode,

      payload.websiteUrl,
      payload.logoUrl,

      payload.businessType,
      payload.businessDomain,

      payload.taxNumber,
      payload.billingEmail,

      payload.addressLine1,
      payload.addressLine2,

      payload.city,
      payload.state,

      payload.postalCode,
      payload.billingCountryCode
    ]
  );

  return result[0]?.[0] || null;
};

const updateMarketingAccountId = async (tenantId, marketingId) => {
  const [row] = await db.query(
    `UPDATE tenants SET prmoto_id = ?
     WHERE id = ?`,
    [marketingId, tenantId]
  );
  return row || null;
};

/**
 * Billing source stamp: 'DIRECT' (Grovit bills this tenant) or 'CORE' (the Core
 * platform owns pricing/subscription/invoicing). Defaults to 'DIRECT' so callers
 * stay safe on rows that predate the column.
 */
const getTenantSource = async (tenantId, connection) => {
  try {
    const [rows] = await (connection || db).query(
      'SELECT source FROM tenants WHERE id = ? LIMIT 1',
      [tenantId]
    );
    return (rows[0] && rows[0].source) || 'DIRECT';
  } catch (error) {
    // ER_BAD_FIELD_ERROR: code is live but migrations-024 is not applied yet —
    // every tenant behaves as DIRECT, exactly as before the column existed.
    if (error.code === 'ER_BAD_FIELD_ERROR') return 'DIRECT';
    throw error;
  }
};

const setTenantSource = async (tenantId, source, connection) => {
  try {
    await (connection || db).query(
      'UPDATE tenants SET source = ? WHERE id = ?',
      [source, tenantId]
    );
  } catch (error) {
    // ER_BAD_FIELD_ERROR: pre-migration database — skip the stamp rather than
    // fail the whole provisioning transaction; Core's push can retry later.
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      console.warn('tenants.source missing; run migrations-024.sql before stamping:', error.message);
      return;
    }
    throw error;
  }
};

/**
 * Source of the tenant this user owns (same "first owned tenant" rule as
 * core-sso listOwnedTenants). 'DIRECT' when the user owns no tenant.
 */
const getOwnedTenantSource = async (userId) => {
  // Owned tenants win when the user belongs to several; otherwise fall back to
  // any ACTIVE membership — a member (non-owner) of a CORE tenant must still
  // get source=CORE so the frontend hides Grovit billing for them too.
  const [rows] = await db.query(
    `SELECT t.source FROM tenant_users tu
       JOIN tenants t ON t.id = tu.tenant_id
      WHERE tu.user_id = ? AND tu.membership_status = 'ACTIVE'
      ORDER BY tu.is_owner DESC, tu.tenant_id
      LIMIT 1`,
    [userId]
  );
  return (rows[0] && rows[0].source) || 'DIRECT';
};

const getTenantConfiguration = async (tenantId) => {
  const result = await callProcedure(
    'sp_tenant_configuration_get_by_tenant_id',
    [tenantId]
  );

  return result[0]?.[0] || null;
};

const upsertTenantConfiguration = async (payload, connection = null) => {
  const result = await callProcedure(
    'sp_tenant_configuration_upsert',
    [
      payload.tenantId,
      payload.defaultCurrencyCode,
      payload.defaultCountryCode,
      payload.defaultTimezone,
      payload.defaultLanguageCode,
      payload.defaultLocale,
      payload.dateFormat,
      payload.timeFormat,
      payload.weekStartDay,
      payload.defaultMobileCountryIso2,
      payload.defaultWhatsappCountryCode,
      payload.defaultTaxCountryCode,
      payload.defaultTaxName,
      payload.defaultTaxPercentage,
      payload.defaultDecimalPlaces,
      payload.defaultThousandSeparator,
      payload.defaultDecimalSeparator,
      payload.bookingSlotIntervalMinutes,
      payload.bookingBufferBeforeMinutes,
      payload.bookingBufferAfterMinutes,
      payload.allowGuestBooking,
      payload.allowOnlinePayment,
      payload.defaultPaymentMode,
      payload.defaultCurrencySymbol,
      payload.updatedBy
    ],
    connection
  );

  return result[0]?.[0] || null;
};

module.exports = {
  createTenant,
  getTenantById,
  listTenantsByUser,
  addUserToTenant,
  listTenantUsers,
  updateMarketingAccountId,
  getTenantSource,
  setTenantSource,
  getOwnedTenantSource,
  getTenantDetails,
  updateTenantDetails,
  getTenantConfiguration,
  upsertTenantConfiguration
};