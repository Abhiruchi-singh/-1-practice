/**
 * Grovit -> Core usage reporter (billing category A).
 *
 * Core owns pricing and invoicing for CORE-sourced tenants; Grovit only reports
 * what each Business consumed and who holds access, so Core can price the `usage`
 * and `seat` lines on its consolidated monthly invoice.
 *
 * What is sent, per enabled Core business, each run:
 *   - month-to-date service counters from the tenant quota store (current_usage,
 *     included limit, overage units) — a full snapshot, so re-sending the same
 *     day is naturally idempotent and late reports self-correct;
 *   - the active member roster, so Core can reconcile Grovit seats (G4).
 *
 * DRAFT CONTRACT: the exact endpoint/shape is agreed with the Core team (their
 * C6 ingest API is still open). Until CORE_USAGE_INGEST_URL is configured the
 * reporter is inert and posts nothing.
 *
 * Runs on an interval like the outbox dispatcher; a tenant that fails is logged
 * and skipped so one bad row never stalls the rest.
 */
const axios = require('axios');
const env = require('../../config/env');
const repo = require('./core-sso.repository');
const pricingService = require('../pricing/pricing.service');
const ledger = require('./core-usage-ledger');
const coreMessagingGuard = require('./core-messaging-guard');

const HTTP_TIMEOUT_MS = 10000;

const isEnabled = () => Boolean(env.coreUsageReport.ingestUrl);

/**
 * Payload = IST-month messaging counts from the send-log ledger (the invoice
 * numbers) + quota-store counters for non-message entities (USERS etc.) +
 * the member roster for seat reconciliation. `messaging` is the billable
 * truth; `services` stays for reference since quota rows never track sends.
 */
const buildPayload = async ({ core_business_id: businessId, tenant_id: tenantId }) => {
  const tenant = await repo.getTenantRow(tenantId);
  const [usageResult, members, ledgerResult] = await Promise.all([
    pricingService.getUsage(tenantId).catch(() => ({ summary: [] })),
    repo.listActiveTenantMembers(tenantId).catch(() => []),
    ledger.buildUsageLedger(tenantId, tenant && tenant.prmoto_id)
  ]);

  const summary = usageResult.summary || [];

  // The plan's WhatsApp policy (included cap / disabled) — the same rules the
  // send-path guard enforces, so Core sees the contract Grovit enforces.
  // Fail-open: a policy lookup error must never break the usage report.
  let whatsappPolicy = null;
  try {
    whatsappPolicy = await coreMessagingGuard.whatsappPolicy(tenantId);
  } catch (_) { /* leave null — report counts without the policy echo */ }

  const period = summary.reduce((acc, row) => {
    const start = row.billing_cycle_start;
    const end = row.billing_cycle_end;
    if (start && (!acc.start || start < acc.start)) acc.start = start;
    if (end && (!acc.end || end > acc.end)) acc.end = end;
    return acc;
  }, { start: null, end: null });

  return {
    business_id: String(businessId),
    month: ledgerResult.month,
    period: ledgerResult.period,
    quota_period: period,
    messaging: {
      ...ledgerResult.messaging,
      // Plan context for whatsapp — included cap (null = unmetered/soft) and
      // disabled flag, so Core sees inside-plan vs overage without re-deriving.
      whatsapp_msgs: ledgerResult.messaging && ledgerResult.messaging.whatsapp_msgs
        ? {
            ...ledgerResult.messaging.whatsapp_msgs,
            // The plan's included allowance (soft or hard) — Core's overage
            // math is max(0, billable_count - included).
            included: whatsappPolicy && whatsappPolicy.included != null ? whatsappPolicy.included : null,
            // The cap Grovit actually blocks at (null = soft/unmetered — no
            // send-time block; overage is for Core to bill).
            enforced_cap: whatsappPolicy && whatsappPolicy.cap != null ? whatsappPolicy.cap : null,
            plan_disabled: !!(whatsappPolicy && whatsappPolicy.disabled)
          }
        : ledgerResult.messaging && ledgerResult.messaging.whatsapp_msgs
    },
    warnings: ledgerResult.warnings,
    usage_unavailable: ledgerResult.usage_unavailable,
    services: summary.map((row) => ({
      service_code: row.service_code,
      used: Number(row.current_usage) || 0,
      included: row.effective_limit === -1 ? null : Number(row.effective_limit) || 0,
      overage_units: Number(row.overage_units) || 0
    })),
    members: members.map((m) => ({
      email: m.email,
      name: m.name,
      is_owner: Boolean(m.is_owner),
      since: m.joined_at
    }))
  };
};

const postReport = async (payload) => {
  const headers = { 'Content-Type': 'application/json' };
  if (env.coreUsageReport.token) {
    headers.Authorization = `Bearer ${env.coreUsageReport.token}`;
  }
  await axios.post(env.coreUsageReport.ingestUrl, payload, { headers, timeout: HTTP_TIMEOUT_MS });
};

const reportOnce = async () => {
  if (!isEnabled()) return { sent: 0, failed: 0, skipped: true };

  const tenants = await repo.listEnabledCoreTenants();
  let sent = 0;
  let failed = 0;

  for (const row of tenants) {
    try {
      await postReport(await buildPayload(row));
      sent += 1;
    } catch (error) {
      failed += 1;
      console.error(
        `core-usage-report: failed for business ${row.core_business_id} (tenant ${row.tenant_id}):`,
        error.message
      );
    }
  }

  return { sent, failed };
};

const startScheduler = () => {
  if (!isEnabled()) return;
  // First report shortly after boot, then on the interval (default 6 h; the
  // intended cadence is a nightly run before Core's 06:00 IST period close).
  setTimeout(() => reportOnce().catch((e) => console.error('core-usage-report:', e.message)), 30 * 1000);
  setInterval(() => reportOnce().catch((e) => console.error('core-usage-report:', e.message)), env.coreUsageReport.intervalMs);
};

module.exports = {
  isEnabled,
  reportOnce,
  startScheduler,
  // exported for tests
  buildPayload
};
