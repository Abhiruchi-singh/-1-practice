/**
 * Grovit user + business for a Core Business owner. Shared by the provisioning push from Core
 * (super admin switched Grovit on) and the first-login fallback (push never arrived).
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const AppError = require('../../common/errors/app-error');
const authRepository = require('../auth/auth.repository');
const tenantRepository = require('../tenant/tenant.repository');
const prmotoService = require('../../integrations/products/prmoto.service');
const repo = require('./core-sso.repository');

const denied = (reason, message) => {
  const error = new AppError(message, 403, '01');
  error.ssoReason = reason;
  return error;
};

/** Core stores E.164 (+919876543210). Grovit and prmoto use the national number + country code. */
const splitPhone = (e164) => {
  if (typeof e164 !== 'string' || !e164) return { mobile: null, countryCode: '91' };
  const india = /^\+91(\d{10})$/.exec(e164);
  if (india) return { mobile: india[1], countryCode: '91' };
  return { mobile: e164.replace(/^\+/, '').slice(0, 20), countryCode: '' };
};

/**
 * Finds or creates the Grovit user linked to this Core Member. Returns { id, email, created }.
 * identity: { coreMemberId, coreUserId, coreBusinessId, coreDomainId, email, emailVerified, name, phone }
 */
const ensureLinkedUser = async (identity, connection) => {
  const link = await repo.getLinkByMember(identity.coreMemberId);
  if (link) {
    const user = await authRepository.getUserById(link.user_id);
    if (!user) throw denied('account_missing', 'Linked Grovit user no longer exists.');
    // Same phone number as in Finance: fill it in if Grovit has none (never overwrite one).
    const { mobile } = splitPhone(identity.phone);
    if (mobile) await repo.fillUserMobile(user.id, mobile, connection);
    return { id: user.id, email: user.email, created: false };
  }

  const email = identity.email ? String(identity.email).trim().toLowerCase() : '';
  if (!email) {
    // users.email is NOT NULL UNIQUE. Phone-only Core accounts must add an email first.
    throw denied('email_required', 'Core account has no email.');
  }

  const linkRow = {
    coreMemberId: identity.coreMemberId,
    coreUserId: identity.coreUserId,
    coreBusinessId: identity.coreBusinessId,
    coreDomainId: identity.coreDomainId || null
  };

  const existing = await authRepository.getUserByEmail(email);
  if (existing) {
    // The distributor signed up on Grovit before with the same email. Link it only when Core has
    // verified the email, otherwise anyone could claim someone else's Grovit account.
    if (!identity.emailVerified) throw denied('email_unverified', 'Email not verified in Core.');
    if (existing.status !== 'ACTIVE') throw denied('account_inactive', 'Grovit user is not active.');
    if (existing.role === 'influencer') throw denied('email_in_use', 'Email belongs to an influencer account.');
    if (await repo.getLinkByUser(existing.id)) throw denied('email_in_use', 'Grovit user is linked to another Core account.');
    const tenants = await repo.countTenants(existing.id);
    const owned = await repo.listOwnedTenants(existing.id);
    if (tenants > 0 && owned.length === 0) {
      throw denied('email_in_use', 'Grovit user is a team member, not a business owner.');
    }
    await repo.createLink({ ...linkRow, userId: existing.id }, connection);
    const { mobile } = splitPhone(identity.phone);
    if (mobile) await repo.fillUserMobile(existing.id, mobile, connection);
    return { id: existing.id, email: existing.email, created: false, linkedExisting: true };
  }

  // New Grovit user. The password is random and never used: the password lives only in Core,
  // and password login / reset on Grovit are refused for linked users (auth.service).
  const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  const user = await authRepository.registerUser(
    {
      uuid: uuidv4(),
      fullName: (identity.name || email).slice(0, 150),
      email,
      mobile: splitPhone(identity.phone).mobile,
      passwordHash,
      role: 'admin'
    },
    connection
  );
  await repo.createLink({ ...linkRow, userId: user.id }, connection);
  return { id: user.id, email, created: true };
};

/**
 * Returns the Grovit business (tenant) this user owns, creating it if there is none.
 * Unlike tenantService.createTenant, the prmoto marketing sign-up is NOT inside the
 * transaction: a prmoto failure must not roll back the business (see ensureMarketingAccount).
 */
const ensureTenant = async (userId, business, meta, connection) => {
  const owned = await repo.listOwnedTenants(userId);
  if (owned.length) return { tenantId: owned[0].tenant_id, created: false };

  const name = (business.name || business.email || 'Business').slice(0, 150);
  const { mobile } = splitPhone(business.phone);
  const tenant = await tenantRepository.createTenant(
    {
      uuid: uuidv4(),
      tenantCode: `CORE-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      tenantName: name,
      legalName: (business.legalName || name).slice(0, 200),
      email: business.email || null,
      mobile,
      createdBy: userId
    },
    connection
  );
  await authRepository.insertAuditLog(
    {
      tenantId: tenant.id,
      userId,
      eventName: 'tenant.created',
      entityType: 'TENANT',
      entityId: String(tenant.id),
      payloadJson: { tenantCode: tenant.tenant_code, tenantName: tenant.tenant_name, source: 'core' },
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
      aggregateId: String(tenant.id),
      tenantId: tenant.id,
      payloadJson: { tenantId: tenant.id, tenantCode: tenant.tenant_code, tenantName: tenant.tenant_name, ownerUserId: userId },
      headersJson: {}
    },
    connection
  );
  return { tenantId: tenant.id, created: true };
};

/**
 * Signs the business up for its prmoto marketing account if it has none yet.
 * Never throws: returns 'DONE' or 'FAILED'. Retried on the next push from Core and on each
 * Finance sign-in, so a prmoto outage only delays the marketing account.
 */
const ensureMarketingAccount = async (tenantId, contact) => {
  try {
    const tenant = await repo.getTenantRow(tenantId);
    if (!tenant) return 'FAILED';
    if (tenant.prmoto_id) return 'DONE';
    const { mobile, countryCode } = splitPhone(contact.phone);
    const response = await prmotoService.register(
      tenantId,
      mobile || tenant.mobile,
      contact.email || tenant.email,
      contact.name || tenant.tenant_name,
      countryCode || '91'
    );
    if (response && response.responseCode === '00' && response.response && response.response.userid) {
      await tenantRepository.updateMarketingAccountId(tenantId, response.response.userid);
      return 'DONE';
    }
    console.error('core-sso: prmoto sign-up refused', tenantId, response && response.responseMessage);
    return 'FAILED';
  } catch (error) {
    console.error('core-sso: prmoto sign-up failed', tenantId, error.message);
    return 'FAILED';
  }
};

module.exports = {
  denied,
  splitPhone,
  ensureLinkedUser,
  ensureTenant,
  ensureMarketingAccount
};
