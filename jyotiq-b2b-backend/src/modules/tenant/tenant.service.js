const { v4: uuidv4 } = require('uuid');
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const tenantRepository = require('./tenant.repository');
const authRepository = require('../auth/auth.repository');
const pricingCervice = require('../pricing/pricing.service');
const prmotoService = require('../../integrations/products/prmoto.service');

const createTenant = async (payload, currentUser, meta) => {
  const tenant = await withTransaction(async (connection) => {
    const createdTenant = await tenantRepository.createTenant(
      {
        uuid: uuidv4(),
        tenantCode: payload.tenantCode,
        tenantName: payload.tenantName,
        legalName: payload.legalName || null,
        email: payload.email || null,
        mobile: payload.mobile || null,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: createdTenant.id,
        userId: currentUser.userId,
        eventName: 'tenant.created',
        entityType: 'TENANT',
        entityId: String(createdTenant.id),
        payloadJson: {
          tenantCode: createdTenant.tenant_code,
          tenantName: createdTenant.tenant_name
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'tenant.created.v1',
        eventVersion: 1,
        aggregateType: 'TENANT',
        aggregateId: String(createdTenant.id),
        tenantId: createdTenant.id,
        payloadJson: {
          tenantId: createdTenant.id,
          tenantCode: createdTenant.tenant_code,
          tenantName: createdTenant.tenant_name,
          ownerUserId: currentUser.userId
        },
        headersJson: {}
      },
      connection
    );

    const resResponse = await prmotoService.register(createdTenant.id,payload.mobile,payload.email,payload.tenantName,"91");
    console.log(resResponse);
    
    if(resResponse.responseCode=="00"){
      tenantRepository.updateMarketingAccountId(createdTenant.id,resResponse.response?.userid);
    }


    return createdTenant;
  });

  return tenant;
};

const getTenantById = async (tenantId) => {
  const tenant = await tenantRepository.getTenantById(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenant;
};

const getMyTenants = async (currentUser) => {
  return tenantRepository.listTenantsByUser(currentUser.userId);
};

const addUserToTenant = async (tenantId, payload, currentUser, meta) => {
  const tenant = await tenantRepository.getTenantById(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  const createdMember = await withTransaction(async (connection) => {
    const member = await tenantRepository.addUserToTenant(
      {
        tenantId,
        userId: payload.userId,
        memberCode: payload.memberCode || `MEM-${tenantId}-${payload.userId}`,
        membershipStatus: payload.membershipStatus || 'ACTIVE',
        isOwner: payload.isOwner ? 1 : 0
      },
      connection
    );


    await pricingCervice.incrementUsage(tenantId,"USERS",1);
    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'tenant.user_added',
        entityType: 'TENANT_USER',
        entityId: String(member.id),
        payloadJson: {
          tenantId,
          userId: payload.userId
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'tenant.user_added.v1',
        eventVersion: 1,
        aggregateType: 'TENANT_USER',
        aggregateId: String(member.id),
        tenantId,
        payloadJson: {
          tenantId,
          userId: payload.userId,
          membershipStatus: member.membership_status
        },
        headersJson: {}
      },
      connection
    );

    return member;
  });

  return createdMember;
};

const listTenantUsers = async (tenantId) => {
  const tenant = await tenantRepository.getTenantById(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenantRepository.listTenantUsers(tenantId);
};

const getTenantDetail = async (tenantId) => {
  const tenant = await tenantRepository.getTenantDetails(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenant;
};

const updateTenantDetails = async (tenantId,payload) => {
  const tenant = await tenantRepository.updateTenantDetails(tenantId,payload);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenant;
};

const getTenantConfiguration = async (tenantId) => {
  const tenant = await tenantRepository.getTenantById(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  const config = await tenantRepository.getTenantConfiguration(tenantId);

  if (!config) {
    return null;
  }

  return config;
};

const upsertTenantConfiguration = async (tenantId, payload, currentUser) => {
  const tenant = await tenantRepository.getTenantById(tenantId);

  if (!tenant) {
    throw new AppError('Tenant not found.', 404, '04');
  }

  return tenantRepository.upsertTenantConfiguration({
    tenantId,
    defaultCurrencyCode: payload.defaultCurrencyCode,
    defaultCountryCode: payload.defaultCountryCode,
    defaultTimezone: payload.defaultTimezone,
    defaultLanguageCode: payload.defaultLanguageCode,
    defaultLocale: payload.defaultLocale,
    dateFormat: payload.dateFormat,
    timeFormat: payload.timeFormat,
    weekStartDay: payload.weekStartDay,
    defaultMobileCountryIso2: payload.defaultMobileCountryIso2,
    defaultWhatsappCountryCode: payload.defaultWhatsappCountryCode,
    defaultTaxCountryCode: payload.defaultTaxCountryCode,
    defaultTaxName: payload.defaultTaxName,
    defaultTaxPercentage: payload.defaultTaxPercentage,
    defaultDecimalPlaces: payload.defaultDecimalPlaces,
    defaultThousandSeparator: payload.defaultThousandSeparator,
    defaultDecimalSeparator: payload.defaultDecimalSeparator,
    bookingSlotIntervalMinutes: payload.bookingSlotIntervalMinutes,
    bookingBufferBeforeMinutes: payload.bookingBufferBeforeMinutes,
    bookingBufferAfterMinutes: payload.bookingBufferAfterMinutes,
    allowGuestBooking: payload.allowGuestBooking,
    allowOnlinePayment: payload.allowOnlinePayment,
    defaultPaymentMode: payload.defaultPaymentMode,
    defaultCurrencySymbol: payload.defaultCurrencySymbol,
    updatedBy: currentUser.userId
  });
};

module.exports = {
  createTenant,
  getTenantById,
  getMyTenants,
  addUserToTenant,
  listTenantUsers,
  getTenantDetail,
  updateTenantDetails,
    getTenantConfiguration,
  upsertTenantConfiguration
};