import { parseAnalyticsNumber } from '../../utils/analyticsNormalize.js';

/**
 * Normalizes the new v2 analytics API response shape into the flat shape the
 * combined dashboard mappers and UI already consume.
 *
 * Backend change (Aug 2026): the response is now grouped into nested objects
 * (`counts`, `calculated`, `percentages`, `campaign`, `meta`) instead of flat
 * fields. This transformer keeps the rest of the dashboard code (mappers, UI,
 * shared normalize utils) unchanged — only the fetch layer calls into it.
 *
 * Fields intentionally NOT mapped per product decision:
 *   - counts.duplicate
 *   - counts.submitted
 *   - counts.accepted
 *
 * Consequences of the exclusions, confirmed with product:
 *   - "Total Sent" KPI and percentage base now use `counts.uploaded`.
 *   - "Pending" KPI uses `calculated.notSent` (API-provided).
 *   - Funnel starts at "Uploaded" and drops the Submitted & Accepted stages:
 *        Uploaded -> Sent -> Delivered -> Read -> Responded.
 */

const num = (v) => parseAnalyticsNumber(v);

/** Percentage of `part` over `whole`, guarded against zero division. */
const computePct = (part, whole) => (whole > 0 ? ((part / whole) * 100).toFixed(2) : '0.00');

function mapCounts(counts = {}) {
  const uploaded = num(counts.uploaded);
  // The backend only populates `counts.uploaded` in CAMPAIGN_LIST and SUMMARY
  // reports. TEMPLATE_PERF, DAILY_TREND, and FUNNEL return uploaded=0 while
  // `submitted` carries the real audience total. Fall back to `submitted` so
  // "Audience Size" is never zero when there is data. `submitted` is used
  // strictly as an internal fallback — it is never shown as a UI label.
  const submitted = num(counts.submitted);
  return {
    uploaded: uploaded > 0 ? uploaded : submitted,
    sent: num(counts.sent),
    delivered: num(counts.delivered),
    read: num(counts.read),
    failed: num(counts.failed),
    responded: num(counts.responded),
    // duplicate / accepted intentionally excluded from output
  };
}

function mapCalculated(c = {}) {
  return {
    notAccepted: num(c.notAccepted),
    notSent: num(c.notSent),
    notDelivered: num(c.notDelivered),
    notRead: num(c.notRead),
    notResponded: num(c.notResponded),
  };
}

function mapPercentages(p = {}) {
  return {
    acceptedOfSubmitted: num(p.acceptedOfSubmitted),
    sentOfSubmitted: num(p.sentOfSubmitted),
    deliveredOfSubmitted: num(p.deliveredOfSubmitted),
    readOfSubmitted: num(p.readOfSubmitted),
    failedOfSubmitted: num(p.failedOfSubmitted),
    respondedOfSubmitted: num(p.respondedOfSubmitted),
    deliveredOfSent: num(p.deliveredOfSent),
    readOfDelivered: num(p.readOfDelivered),
    respondedOfRead: num(p.respondedOfRead),
  };
}

/**
 * SUMMARY: nested object -> flat summary the mappers expect.
 * `total_submitted` is repurposed to carry `uploaded` (the new total base),
 * so every existing "total / base" calculation keeps working unchanged.
 */
export function mapSummaryResponse(data) {
  if (!data || typeof data !== 'object') return null;
  const counts = mapCounts(data.counts);
  const calc = mapCalculated(data.calculated);
  const pct = mapPercentages(data.percentages);
  const camp = data.campaign || {};

  return {
    total_submitted: counts.uploaded,
    total_delivered: counts.delivered,
    total_read: counts.read,
    total_responded: counts.responded,
    total_failed: counts.failed,
    total_sent: counts.sent,
    // total_accepted intentionally omitted (excluded)
    total_campaigns: num(camp.totalCampaigns),
    total_users: num(camp.totalUsers),
    total_estimated_cost: num(camp.totalEstimatedCost),
    earliest_campaign: camp.earliestCampaign || null,
    latest_campaign: camp.latestCampaign || null,
    // Recompute against `uploaded` (the new Total Sent base) instead of
    // percentages.deliveredOfSubmitted, which references the excluded
    // `submitted` field and would be inconsistent with the KPI base.
    delivery_rate_pct: computePct(counts.delivered, counts.uploaded),
    read_rate_pct: pct.readOfDelivered,
    // Pending driven by API's calculated.notSent
    pending: calc.notSent,
  };
}

/**
 * DAILY_TREND: array of nested rows -> flat rows `normalizeDailyTrend` expects.
 * The "Sent" series uses `uploaded` to stay consistent with the Total Sent KPI.
 */
export function mapDailyTrendResponse(data) {
  if (!Array.isArray(data)) return null;
  return data.map((row) => {
    const counts = mapCounts(row.counts);
    const pct = mapPercentages(row.percentages);
    const calc = mapCalculated(row.calculated);
    const meta = row.meta || {};
    return {
      campaign_date: meta.campaignDate || null,
      campaigns_run: num(meta.campaignsRun),
      submitted: counts.uploaded,
      sent: counts.sent,
      delivered: counts.delivered,
      read: counts.read,
      failed: counts.failed,
      responded: counts.responded,
      // accepted / submitted counts intentionally excluded
      delivery_rate_pct: computePct(counts.delivered, counts.uploaded),
      read_rate_pct: pct.readOfDelivered,
      daily_cost: num(meta.dailyCost),
      cost_per_delivered: meta.costPerDelivered ?? null,
      pending: calc.notSent,
    };
  });
}

/** CAMPAIGN_LIST: array of nested rows -> flat campaign rows. */
export function mapCampaignListResponse(data) {
  if (!Array.isArray(data)) return null;
  return data.map((row) => {
    const counts = mapCounts(row.counts);
    const pct = mapPercentages(row.percentages);
    const camp = row.campaign || {};
    return {
      campaign_id: camp.campaignId,
      campaign_name: camp.campaignName,
      campaign_alias: camp.campaignAlias,
      channel: camp.channel,
      template_id: camp.templateId,
      template_category: camp.templateCategory,
      campaign_start: camp.campaignStart,
      campaign_end: camp.campaignEnd,
      estimated_cost: num(camp.estimatedCost),
      health_status: camp.healthStatus,
      // base/total uses uploaded; submitted/accepted excluded
      submitted: counts.uploaded,
      sent: counts.sent,
      delivered: counts.delivered,
      read: counts.read,
      failed: counts.failed,
      responded: counts.responded,
      delivery_rate_pct: computePct(counts.delivered, counts.uploaded),
      read_rate_pct: pct.readOfDelivered,
      drop_submit_to_accept: camp.dropSubmitToAccept,
      overall_funnel_pct: camp.overallFunnelPct,
    };
  });
}

/** TEMPLATE_PERF: array of nested rows -> flat template rows. */
export function mapTemplatePerfResponse(data) {
  if (!Array.isArray(data)) return null;
  return data.map((row) => {
    const counts = mapCounts(row.counts);
    const pct = mapPercentages(row.percentages);
    const meta = row.meta || {};
    return {
      template_id: meta.templateId,
      template_category: meta.templateCategory,
      // total_submitted uses uploaded; submitted/accepted excluded
      total_submitted: counts.uploaded,
      total_sent: counts.sent,
      total_delivered: counts.delivered,
      total_read: counts.read,
      total_failed: counts.failed,
      total_responded: counts.responded,
      delivery_rate_pct: computePct(counts.delivered, counts.uploaded),
      read_rate_pct: pct.readOfDelivered,
      total_cost: num(meta.dailyCost),
      cost_per_delivered: meta.costPerDelivered ?? null,
      campaigns_run: num(meta.campaignsRun),
    };
  });
}

/**
 * FUNNEL: array of nested rows -> flat funnel rows with a 5-stage funnel
 * (Uploaded -> Sent -> Delivered -> Read -> Responded).
 * Submitted & Accepted stages are dropped per product decision.
 *
 * Stage keys are NEW (stage_uploaded, stage_sent, ...) and are consumed only by
 * the combined-dashboard mappers — the shared `aggregateFunnelRows`/FUNNEL_STAGES
 * (used by other analytics tabs) are intentionally left untouched.
 */
export function mapFunnelResponse(data) {
  if (!Array.isArray(data)) return null;
  return data.map((row) => {
    const counts = mapCounts(row.counts);
    const camp = row.campaign || {};
    return {
      campaign_id: camp.campaignId,
      campaign_name: camp.campaignName,
      campaign_alias: camp.campaignAlias,
      template_id: camp.templateId,
      channel: camp.channel,
      campaign_start: camp.campaignStart,
      campaign_end: camp.campaignEnd,
      // 5-stage funnel
      stage_uploaded: counts.uploaded,
      stage_sent: counts.sent,
      stage_delivered: counts.delivered,
      stage_read: counts.read,
      stage_responded: counts.responded,
      failed: counts.failed,
      drop_submit_to_accept: camp.dropSubmitToAccept,
      overall_funnel_pct: camp.overallFunnelPct,
    };
  });
}
