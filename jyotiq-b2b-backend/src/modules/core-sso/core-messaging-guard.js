/**
 * Core messaging guard — send-path enforcement for CORE-sourced tenants.
 *
 * Direct (DIRECT-sourced) tenants are completely unaffected: if the sending
 * account does not resolve to a CORE tenant this returns allowed immediately.
 *
 * For CORE tenants three rules apply, in order:
 *   1. Suspension — tenant status is not ACTIVE (Core switched the business
 *      off via provisioning, or Grovit suspended it): all sends blocked.
 *   2. Feature off — the ACTIVE CORE- subscription's entitlement snapshot
 *      carries is_enabled = 0 for a WhatsApp module/entity: all sends blocked.
 *   3. Message cap — the plan defines a finite monthly WhatsApp allowance
 *      (snapshot included_qty with hard limit, or tenant_quota service rows):
 *      sends are blocked once this IST month's billable count (from
 *      core-usage-ledger, the same truth Core is billed on) reaches it.
 *      Rows with overage_allowed = 1 and no hard limit are soft caps —
 *      not blocked here; Core bills the overage on its own invoice.
 *
 * Failure policy: fail-OPEN, same convention as MessagingGovernance and the
 * Meta tier-limit gate — a lookup error is logged and the send proceeds, so
 * an infrastructure hiccup can never block legitimate traffic. The two real
 * blocks (suspended tenant, exhausted cap) only fire on positively resolved
 * data, never on ambiguity.
 *
 * Read-only: nothing here writes usage or billing rows.
 */
const db = require('../../config/db');
const tenantRepository = require('../tenant/tenant.repository');
const pricingRepository = require('../pricing/pricing.repository');
const ledger = require('./core-usage-ledger');

/** service_code values a plan may use to meter WhatsApp sends (tenant_quota).
 *  Deliberately excludes generic 'MESSAGES'/'SMS' — a false match here could
 *  wrongly block or cap unrelated channels. */
const WA_CAP_SERVICE_CODES = ['WHATSAPP_MSGS', 'WHATSAPP_MESSAGES', 'WA_MESSAGES', 'WHATSAPP'];
/** access_code values that unambiguously name WhatsApp in snapshots. */
const WA_ACCESS_CODES = ['WHATSAPP_MARKETING', 'WHATSAPP_MSGS', 'WHATSAPP_MESSAGES', 'WA_MESSAGES', 'WHATSAPP', 'WHATSAPP_MESSAGING'];
/** The plan catalog's messaging entity is the generic code 'MESSAGE'
 *  (product_entities.entity_code; sp_subscription_generate_snapshots copies it
 *  verbatim as the ENTITY access_code). It is trusted as a WhatsApp allowance
 *  ONLY on a subscription that also carries a WhatsApp module row — this keeps
 *  a hypothetical non-WhatsApp 'MESSAGE' entity from capping WhatsApp sends. */
const GENERIC_MESSAGE_ENTITY = 'MESSAGE';

const REASONS = {
  DISABLED: {
    code: '09',
    reason: 'feature_disabled',
    message: 'WhatsApp messaging is not enabled on this account\'s plan.'
  },
  SUSPENDED: {
    code: '09',
    reason: 'account_suspended',
    message: 'This account is managed by the Core platform and is currently suspended. Sending is disabled.'
  },
  CAP_REACHED: {
    code: '10',
    reason: 'plan_cap_reached',
    message: 'This account has used all WhatsApp messages included in its plan for this month.'
  }
};

const allowed = () => ({ allowed: true });
const blocked = (kind, extra = {}) => ({ allowed: false, ...REASONS[kind], ...extra });

/**
 * Resolve the sending identity to a tenant.
 * @param {Object} scope
 * @param {number} [scope.tenantId]   - Grovit tenant id (whatsapp-api path)
 * @param {string} [scope.prmotoId]   - marketing us_code (executeTemplate/sendMessage path)
 * @param {string|number} [scope.userRef] - ambiguous marketing identity: tried as
 *        us_code first, then aks_user_login.pk_user_id (booking-bot/order paths)
 * @returns {Promise<{tenantId:number,status:string,source:string,prmotoId:string|null}|null>}
 */
const resolveTenant = async ({ tenantId, prmotoId, userRef }) => {
  if (tenantId) {
    const [rows] = await db.query('SELECT id, status, prmoto_id FROM tenants WHERE id = ? LIMIT 1', [tenantId]);
    if (!rows.length) return null;
    return { tenantId: rows[0].id, status: rows[0].status, prmotoId: rows[0].prmoto_id, source: await tenantRepository.getTenantSource(rows[0].id) };
  }
  const ref = prmotoId || userRef;
  if (ref === undefined || ref === null) return null;
  let rows;
  [rows] = await db.query('SELECT id, status, prmoto_id FROM tenants WHERE prmoto_id = ? LIMIT 1', [String(ref)]);
  if (rows.length) {
    return { tenantId: rows[0].id, status: rows[0].status, prmotoId: rows[0].prmoto_id, source: await tenantRepository.getTenantSource(rows[0].id) };
  }
  // Not a us_code — try pk_user_id via aks_user_login.
  [rows] = await db.query(
    'SELECT t.id, t.status, t.prmoto_id FROM aks_user_login u JOIN tenants t ON t.prmoto_id = u.us_code WHERE u.pk_user_id = ? LIMIT 1',
    [ref]
  );
  if (!rows.length) return null;
  return { tenantId: rows[0].id, status: rows[0].status, prmotoId: rows[0].prmoto_id, source: await tenantRepository.getTenantSource(rows[0].id) };
};

/**
 * Resolve the tenant's WhatsApp policy from its ACTIVE CORE- subscription
 * entitlement snapshot + tenant_quota mirror.
 *
 * Snapshot rows (access_type MODULE/ENTITY, access_code in WA_ACCESS_CODES)
 * carry the plan's real intent:
 *   - is_enabled = 0        → WhatsApp off → hard block
 *   - included_qty > 0      → monthly cap (with overage_allowed/hard_limit_enabled)
 * tenant_quota rows (service_code in WA_CAP_SERVICE_CODES) are the second
 * source — base_limit -1 means unlimited.
 *
 * @returns {Promise<{disabled:boolean, cap:number|null}>}
 *   disabled → block all sends; cap → finite monthly limit, null → unmetered
 */
const whatsappPolicy = async (tenantId) => {
  // 1) Entitlement snapshot of the active CORE- subscription (authoritative).
  //    Fetch WhatsApp-named rows AND the generic 'MESSAGE' entity; the latter
  //    only counts when its own subscription enables a WhatsApp module.
  const [snapRows] = await db.query(
    `SELECT s.subscription_id, s.access_type, s.access_code, s.is_enabled,
            s.included_qty, s.overage_allowed, s.hard_limit_enabled
     FROM subscription_entitlement_snapshots s
     JOIN subscriptions sub ON sub.id = s.subscription_id
     WHERE s.tenant_id = ? AND sub.status = 'ACTIVE' AND sub.subscription_code LIKE 'CORE-%'
       AND s.access_type IN ('MODULE','ENTITY')
       AND UPPER(s.access_code) IN (${[...WA_ACCESS_CODES, GENERIC_MESSAGE_ENTITY].map(() => '?').join(',')})`,
    [tenantId, ...WA_ACCESS_CODES, GENERIC_MESSAGE_ENTITY]
  );

  // Subscriptions whose WhatsApp module is switched on — generic 'MESSAGE'
  // entities on these subs are WhatsApp allowances. A WhatsApp module row that
  // is itself disabled blocks everything outright (checked below).
  const waModuleSubIds = new Set(
    snapRows
      .filter((r) => r.access_type === 'MODULE' && WA_ACCESS_CODES.includes(String(r.access_code).toUpperCase()) && Number(r.is_enabled))
      .map((r) => r.subscription_id)
  );

  const isWhatsAppRow = (r) => {
    const code = String(r.access_code).toUpperCase();
    if (WA_ACCESS_CODES.includes(code)) return true;
    return code === GENERIC_MESSAGE_ENTITY && r.access_type === 'ENTITY' && waModuleSubIds.has(r.subscription_id);
  };
  const waRows = snapRows.filter(isWhatsAppRow);

  if (waRows.some((r) => !Number(r.is_enabled))) {
    return { disabled: true, cap: null };
  }

  // included_qty = plan's monthly allowance (0 = unset). Per-row semantics:
  //   overage_allowed=1 AND hard_limit=0 → soft cap: Grovit does NOT block,
  //     Core bills overage — but the qty is still the plan's "included" number
  //   anything else with qty>0            → hard cap at that qty
  // Track both: `cap` is what Grovit enforces, `included` is what the plan
  // advertises (soft or hard) so Core can compute overage = used - included.
  let snapCap = null;
  let snapIncluded = null;
  for (const r of waRows) {
    const qty = Number(r.included_qty);
    if (!Number.isFinite(qty) || qty <= 0) continue;
    snapIncluded = snapIncluded === null ? qty : Math.min(snapIncluded, qty);
    const soft = Number(r.overage_allowed) === 1 && !Number(r.hard_limit_enabled);
    if (soft) continue;
    snapCap = snapCap === null ? qty : Math.min(snapCap, qty);
  }

  // 2) tenant_quota mirror — service_code rows seeded from pricing_plan_limits.
  //    Read via the repository (not pricing.service) so this guard stays
  //    dependency-light on the hot send path.
  const { quotas } = await pricingRepository.getUsageSummary(tenantId);
  const quotaRows = (quotas || []).filter((row) =>
    WA_CAP_SERVICE_CODES.includes(String(row.service_code || '').toUpperCase())
  );
  // base_limit -1 is the quota system's "unlimited" marker — not a cap.
  // effective_limit = base_limit + addon_limit (same math as getUsage).
  const metered = quotaRows.filter((row) => Number(row.base_limit) !== -1);
  const quotaCaps = metered
    .map((row) => Number(row.base_limit) + Number(row.addon_limit))
    .filter((n) => Number.isFinite(n) && n > 0);
  const quotaCap = quotaCaps.length ? Math.min(...quotaCaps) : null;

  // Both sources present → stricter (smaller) cap wins; either absent → other.
  const cap = snapCap !== null && quotaCap !== null
    ? Math.min(snapCap, quotaCap)
    : (snapCap !== null ? snapCap : quotaCap);

  // The plan's advertised included amount for Core's overage math — the softer
  // of the two sources (quota base_limit is also an "included" figure).
  const quotaIncluded = metered.length
    ? Math.min(...metered.map((row) => Number(row.base_limit) + Number(row.addon_limit)).filter((n) => Number.isFinite(n) && n > 0))
    : null;
  const included = snapIncluded !== null && quotaIncluded !== null
    ? Math.min(snapIncluded, quotaIncluded)
    : (snapIncluded !== null ? snapIncluded : quotaIncluded);

  return { disabled: false, cap, included };
};

/**
 * May this account send WhatsApp right now?
 *
 * @param {Object} scope - { tenantId } or { prmotoId } or { pkUserId }
 * @returns {Promise<{allowed:true}|{allowed:false,code,reason,message,used?,limit?}>}
 */
const checkMessagingAllowed = async (scope) => {
  try {
    const tenant = await resolveTenant(scope);
    if (!tenant || tenant.source !== 'CORE') return allowed();

    if (tenant.status !== 'ACTIVE') return blocked('SUSPENDED');

    const policy = await whatsappPolicy(tenant.tenantId);
    if (policy.disabled) return blocked('DISABLED');
    if (policy.cap === null) return allowed();

    // Identity for the usage count: the resolved tenant's own prmoto_id is
    // authoritative — a stale scope ref must not count a different account.
    const used = await ledger.countWhatsAppUsed(tenant.tenantId, tenant.prmotoId || scope.prmotoId || scope.userRef || null);
    if (used === null) return allowed(); // counting unavailable → fail-open

    if (used >= policy.cap) return blocked('CAP_REACHED', { used, limit: policy.cap });
    return allowed();
  } catch (error) {
    // Fail-open: never let a guard bug block sends (same as governance).
    console.error('[coreMessagingGuard] check failed — allowing send:', error.message);
    return allowed();
  }
};

module.exports = { checkMessagingAllowed, whatsappPolicy };
