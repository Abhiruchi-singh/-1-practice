/**
 * Read-only usage and entitlements for Core (billing category A).
 *
 *   GET /api/auth/core/usage          — month-to-date service counters + member roster
 *   GET /api/auth/core/entitlements   — what the Business's plan currently allows
 *
 * Authenticated by a short-lived JWT Core signs (typ "provision+jwt", purpose
 * "usage" / "entitlements", business_id claim), the same scheme as the contact
 * sync and analytics routes. The tenant is resolved from core_business_provisioning,
 * so Core can only ever read the Business named in its own token — never another's.
 * Nothing here writes: Grovit reports, Core prices and invoices.
 */
const oidc = require('./core-sso.oidc');
const repo = require('./core-sso.repository');
const reporter = require('./core-usage-reporter');
const entitlementService = require('../entitlement/entitlement.service');
const { refuse } = require('./core-sso.contacts');

/** Verifies the token and resolves the Core Business to its Grovit tenant. */
const businessTenant = async (token, purpose) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, purpose);
  const businessId = claims.business_id ? String(claims.business_id) : '';
  if (!businessId) throw refuse(400, 'invalid_request', 'Token names no Business.');

  const row = await repo.getProvisioningByBusiness(businessId);
  if (!row || !row.tenant_id) {
    throw refuse(409, 'not_provisioned', 'Grovit is not switched on for this Business.');
  }

  return {
    businessId,
    tenantId: row.tenant_id,
    enabled: Boolean(row.enabled),
    planCode: row.plan_code || null
  };
};

const usage = async (token) => {
  const scope = await businessTenant(token, 'usage');
  const report = await reporter.buildPayload({
    core_business_id: scope.businessId,
    tenant_id: scope.tenantId
  });
  return {
    business_id: scope.businessId,
    enabled: scope.enabled,
    plan_code: scope.planCode,
    month: report.month,
    period: report.period,
    messaging: report.messaging,
    warnings: report.warnings,
    usage_unavailable: report.usage_unavailable,
    services: report.services,
    members: report.members
  };
};

const entitlements = async (token) => {
  const scope = await businessTenant(token, 'entitlements');

  let effective;
  try {
    effective = await entitlementService.getEffectiveEntitlements(scope.tenantId);
  } catch (error) {
    // No active subscription mirror yet: the Business exists but holds no plan.
    if (error.statusCode !== 404) throw error;
    return {
      business_id: scope.businessId,
      enabled: scope.enabled,
      plan_code: scope.planCode,
      entitlements: [],
      reason: 'plan_unavailable'
    };
  }

  return {
    business_id: scope.businessId,
    enabled: scope.enabled,
    plan_code: scope.planCode || effective.subscription.plan_code || null,
    subscription_status: effective.subscription.status,
    entitlements: effective.entitlements.map((row) => ({
      access_type: row.accessType,
      access_code: row.accessCode,
      enabled: row.isEnabled,
      included_qty: row.includedQty,
      addon_qty: row.addonQty,
      total_qty: row.totalQty,
      overage_allowed: row.overageAllowed,
      hard_limit: row.hardLimitEnabled,
      sources: row.sources
    }))
  };
};

module.exports = { usage, entitlements };
