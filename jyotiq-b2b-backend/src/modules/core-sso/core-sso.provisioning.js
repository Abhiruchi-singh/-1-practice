/**
 * Core -> Grovit provisioning. When the super admin switches Grovit on for a Business (or changes
 * its plan, or switches it off), Core POSTs a signed token here. Grovit then creates the owner's
 * user, the business and the link up front, so the distributor's first visit lands straight on
 * the dashboard with no signup and no onboarding.
 *
 * Idempotent: Core may send the same push again (retries), and an older push arriving after a
 * newer one (by `version`) is ignored.
 *
 * Plans: `plan` is a plans.plan_code or null (no plan). Grovit only ever replaces or cancels a
 * subscription this sync created (code CORE-...). If the business already has a plan it bought
 * itself, that plan is left alone and the push reports plan_conflict.
 */
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const authRepository = require('../auth/auth.repository');
const subscriptionRepository = require('../subscription/subscription.repository');
const tenantRepository = require('../tenant/tenant.repository');
const pricingService = require('../pricing/pricing.service');
const accounts = require('./core-sso.accounts');
const oidc = require('./core-sso.oidc');
const repo = require('./core-sso.repository');

const CORE_SUBSCRIPTION_PREFIX = 'CORE-';

const str = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

const parsePush = (claims) => {
  const business = claims.business || {};
  const owner = claims.owner || {};
  const push = {
    version: Number(claims.version),
    enabled: claims.enabled === true,
    plan: claims.plan === null || claims.plan === undefined ? null : str(claims.plan, 50),
    business: {
      id: str(business.id, 64),
      name: str(business.name, 200),
      email: str(business.contact_email, 150),
      phone: str(business.contact_phone, 20),
      countryCode: str(business.country_code, 2) || 'IN'
    },
    owner: {
      memberId: str(owner.member_id, 64),
      userId: str(owner.user_id, 64),
      name: str(owner.name, 150),
      email: str(owner.email, 150),
      emailVerified: owner.email_verified === true,
      phone: str(owner.phone, 20)
    },
    domainId: str(claims.domain_id, 64)
  };
  if (!Number.isSafeInteger(push.version) || push.version <= 0 || !push.business.id || !push.owner.memberId || !push.owner.userId) {
    throw new AppError('Provisioning push is missing the Business, owner or version.', 400, '01');
  }
  return push;
};

/** Makes the business's subscription match the plan the super admin chose. Returns subscription id or null. */
const applyPlan = async (state, push, tenantId, userId, connection) => {
  const active = await repo.getActiveSubscription(tenantId, connection);
  const ours = active && active.subscription_code.startsWith(CORE_SUBSCRIPTION_PREFIX);

  if (!push.plan) {
    if (ours) {
      await subscriptionRepository.cancelSubscription(
        { subscriptionId: active.id, cancelReason: 'Plan removed by platform admin (Core).', changedBy: userId },
        connection
      );
    }
    return { subscriptionId: null, planChanged: Boolean(ours) };
  }

  if (active && active.plan_code === push.plan) {
    return { subscriptionId: active.id, planChanged: false };
  }
  if (active && !ours) {
    const error = new AppError(`Business already has its own plan ${active.plan_code}; left unchanged.`, 409, '01');
    error.provisionReason = 'plan_conflict';
    throw error;
  }

  const plan = await repo.getActivePlanByCode(push.plan, connection);
  if (!plan) {
    const error = new AppError(`No active Grovit plan with code ${push.plan}.`, 422, '01');
    error.provisionReason = 'unknown_plan';
    throw error;
  }

  if (ours) {
    await subscriptionRepository.cancelSubscription(
      { subscriptionId: active.id, cancelReason: `Plan changed to ${plan.plan_code} by platform admin (Core).`, changedBy: userId },
      connection
    );
  }
  const created = await subscriptionRepository.createSubscriptionV2(
    {
      tenantId,
      planId: plan.id,
      countryCode: push.business.countryCode,
      subscriptionCode: `${CORE_SUBSCRIPTION_PREFIX}${tenantId}-${Date.now()}`,
      createdBy: userId,
      addons: [],
      addon_amount: 0
    },
    connection
  );
  if (!created || !created.id) throw new AppError('Subscription was not created.', 500, '99');
  await subscriptionRepository.generateSubscriptionSnapshots(
    { subscriptionId: created.id, tenantId, planId: plan.id },
    connection
  );
  await authRepository.insertAuditLog(
    {
      tenantId,
      userId,
      eventName: 'subscription.assigned_by_core',
      entityType: 'SUBSCRIPTION',
      entityId: String(created.id),
      payloadJson: { planCode: plan.plan_code, coreBusinessId: push.business.id, previous: active ? active.plan_code : null },
      ipAddress: 'core-provisioning'
    },
    connection
  );
  return { subscriptionId: created.id, planChanged: true, planId: plan.id };
};

const result = (row, extra = {}) => ({
  coreBusinessId: row.core_business_id,
  enabled: Boolean(row.enabled),
  userId: row.user_id || null,
  tenantId: row.tenant_id || null,
  plan: row.plan_code || null,
  marketing: row.marketing_status,
  ...extra
});

const provision = async (token, meta = {}) => {
  oidc.assertEnabled();
  const push = parsePush(await oidc.verifyProvisionToken(token, 'provision'));
  const auditMeta = { ipAddress: meta.ipAddress || 'core-provisioning' };

  const outcome = await withTransaction(async (connection) => {
    const row = await repo.lockProvisioning(push.business.id, push.owner.memberId, connection);
    if (Number(row.version) > push.version) {
      return { stale: true, row };
    }

    if (!push.enabled) {
      if (row.tenant_id) await repo.setTenantStatus(row.tenant_id, 'INACTIVE', connection);
      await repo.updateProvisioning(push.business.id, { enabled: 0, version: push.version, last_error: null }, connection);
      return { row: { ...row, enabled: 0 } };
    }

    const user = await accounts.ensureLinkedUser(
      {
        coreMemberId: push.owner.memberId,
        coreUserId: push.owner.userId,
        coreBusinessId: push.business.id,
        coreDomainId: push.domainId,
        email: push.owner.email,
        emailVerified: push.owner.emailVerified,
        name: push.owner.name,
        phone: push.owner.phone
      },
      connection
    );
    const { tenantId } = await accounts.ensureTenant(
      user.id,
      {
        name: push.business.name,
        email: push.business.email || push.owner.email,
        phone: push.business.phone || push.owner.phone
      },
      auditMeta,
      connection
    );
    await repo.setTenantStatus(tenantId, 'ACTIVE', connection);
    // Core owns billing for this tenant: the stamp routes it to Core's rulebook
    // (also heals pre-stamp tenants on any later push).
    await tenantRepository.setTenantSource(tenantId, 'CORE', connection);

    // A plan problem (unknown code, the business bought its own plan) must not undo the account:
    // the distributor still gets in, and Core's admin screen shows the plan error.
    let plan;
    let planError = null;
    try {
      plan = await applyPlan(row, push, tenantId, user.id, connection);
    } catch (error) {
      if (!error.provisionReason) throw error;
      planError = `${error.provisionReason}: ${error.message}`.slice(0, 255);
      plan = { subscriptionId: row.subscription_id || null, planChanged: false };
    }

    const fields = {
      core_member_id: push.owner.memberId,
      user_id: user.id,
      tenant_id: tenantId,
      enabled: 1,
      plan_code: planError ? row.plan_code : push.plan,
      subscription_id: plan.subscriptionId,
      version: push.version,
      last_error: planError
    };
    await repo.updateProvisioning(push.business.id, fields, connection);
    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: user.id,
        eventName: 'tenant.provisioned_by_core',
        entityType: 'TENANT',
        entityId: String(tenantId),
        payloadJson: { coreBusinessId: push.business.id, plan: push.plan, userCreated: user.created },
        ipAddress: auditMeta.ipAddress
      },
      connection
    );
    return { row: { ...row, ...fields }, plan, planError };
  }).catch(async (error) => {
    // The transaction rolled back. Remember why outside it, so Core's admin screen can show it;
    // then let Core see the failure and retry.
    const reason = error.provisionReason || error.ssoReason || 'failed';
    await repo.recordProvisioningError(push.business.id, push.owner.memberId, `${reason}: ${error.message}`)
      .catch(() => {});
    error.provisionReason = reason;
    throw error;
  });

  if (outcome.stale) return result(outcome.row, { stale: true });

  const row = outcome.row;
  if (row.enabled && outcome.plan && outcome.plan.planId) {
    // Same as a paid plan purchase: set the plan's quotas (outside the transaction, like finalizePlanPurchase).
    try {
      await pricingService.initializeTenantQuota(row.tenant_id, outcome.plan.planId);
    } catch (error) {
      console.error('core-sso: quota init failed', row.tenant_id, error.message);
    }
  }
  if (row.enabled && row.marketing_status !== 'DONE') {
    // In the background: prmoto can take longer than Core waits (15 s), and the account is ready
    // without it. The status lands in core_business_provisioning; retried on the next push/sign-in.
    const contact = {
      name: push.business.name || push.owner.name,
      email: push.business.email || push.owner.email,
      phone: push.business.phone || push.owner.phone
    };
    accounts.ensureMarketingAccount(row.tenant_id, contact)
      .then((status) => repo.updateProvisioning(push.business.id, { marketing_status: status }))
      .catch((error) => console.error('core-sso: marketing status update failed', error.message));
  }
  return result(row, outcome.planError ? { plan_error: outcome.planError } : {});
};

/** Active Grovit plans, for the super admin's plan picker in Core. */
const listPlans = async (token) => {
  oidc.assertEnabled();
  await oidc.verifyProvisionToken(token, 'list_plans');
  const plans = await repo.listActivePlans();
  return plans.map((plan) => ({
    code: plan.plan_code,
    name: plan.plan_name,
    billing_cycle: plan.billing_cycle,
    price: Number(plan.base_price),
    currency: plan.currency_code,
    description: plan.description || ''
  }));
};

module.exports = {
  provision,
  listPlans,
  // exported for tests
  parsePush,
  CORE_SUBSCRIPTION_PREFIX
};
