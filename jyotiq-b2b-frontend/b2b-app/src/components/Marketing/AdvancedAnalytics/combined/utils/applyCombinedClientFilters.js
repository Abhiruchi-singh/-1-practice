import { parseAnalyticsNumber } from '../../utils/analyticsNormalize.js';

function rowMatchesCampaignId(row, campaignId) {
  if (!row || campaignId == null || campaignId === '') return false;
  const id = String(campaignId);
  return String(row.campaign_id ?? '') === id || String(row.id ?? '') === id;
}

function findCampaignRow(rows, campaignId) {
  if (!campaignId || !Array.isArray(rows)) return null;
  return rows.find((r) => rowMatchesCampaignId(r, campaignId)) || null;
}

function buildSummaryFromCampaign(campaignRow) {
  if (!campaignRow) return null;

  // The v2 campaign row already carries every count we need (uploaded is
  // mapped to `submitted`, plus `sent`, `delivered`, `read`, `failed`,
  // `responded`). No need to depend on the funnel row — doing so previously
  // caused wrong Pending (0) and Responded (0) when the funnel row was missing.
  const uploaded = parseAnalyticsNumber(campaignRow.submitted);
  const sent = parseAnalyticsNumber(campaignRow.sent);
  const delivered = parseAnalyticsNumber(campaignRow.delivered);
  const read = parseAnalyticsNumber(campaignRow.read);
  const failed = parseAnalyticsNumber(campaignRow.failed);
  const responded = parseAnalyticsNumber(campaignRow.responded);

  const pct = (n, d) => (d > 0 ? ((n / d) * 100).toFixed(2) : '0.00');

  return {
    total_campaigns: 1,
    total_submitted: uploaded,
    total_delivered: delivered,
    total_read: read,
    total_failed: failed,
    total_responded: responded,
    total_sent: sent,
    delivery_rate_pct: campaignRow.delivery_rate_pct ?? pct(delivered, uploaded),
    read_rate_pct: campaignRow.read_rate_pct ?? pct(read, delivered),
    earliest_campaign: campaignRow.campaign_start,
    latest_campaign: campaignRow.campaign_start,
    // Pending = uploaded - sent (consistent with calculated.notSent)
    pending: Math.max(0, uploaded - sent),
  };
}

function filterByTemplate(rows, templateId, templateKey = 'template_id') {
  if (!templateId || !Array.isArray(rows)) return rows;
  return rows.filter((r) => String(r[templateKey] || '') === String(templateId));
}

export function applyCombinedClientFilters(
  { summary, dailyTrend, campaignList, templatePerf, funnel },
  { campaignId, templateFilterId },
) {
  let nextSummary = summary;
  let nextDailyTrend = dailyTrend;
  let nextCampaignList = campaignList;
  let nextTemplatePerf = templatePerf;
  let nextFunnel = funnel;

  if (templateFilterId) {
    nextCampaignList = filterByTemplate(nextCampaignList, templateFilterId);
    nextFunnel = filterByTemplate(nextFunnel, templateFilterId);
    nextTemplatePerf = filterByTemplate(
      Array.isArray(templatePerf) ? templatePerf : [],
      templateFilterId,
      'template_id',
    );
  }

  if (campaignId) {
    nextCampaignList = Array.isArray(nextCampaignList)
      ? nextCampaignList.filter((r) => rowMatchesCampaignId(r, campaignId))
      : [];
    nextFunnel = Array.isArray(nextFunnel)
      ? nextFunnel.filter((r) => rowMatchesCampaignId(r, campaignId))
      : [];

    const campaignRow = findCampaignRow(campaignList, campaignId);
    nextSummary = buildSummaryFromCampaign(campaignRow) || summary;
  } else if (templateFilterId && Array.isArray(nextCampaignList) && nextCampaignList.length) {
    // Aggregate from the (already template-filtered) campaign list rather than
    // the funnel rows — the FUNNEL report returns failed=0 for campaigns where
    // CAMPAIGN_LIST returns the real failed count, so funnel aggregation would
    // understate Failed. The campaign list carries every count we need.
    const agg = {
      uploaded: 0,
      sent: 0,
      delivered: 0,
      read: 0,
      failed: 0,
      responded: 0,
    };
    nextCampaignList.forEach((r) => {
      agg.uploaded += parseAnalyticsNumber(r?.submitted);
      agg.sent += parseAnalyticsNumber(r?.sent);
      agg.delivered += parseAnalyticsNumber(r?.delivered);
      agg.read += parseAnalyticsNumber(r?.read);
      agg.failed += parseAnalyticsNumber(r?.failed);
      agg.responded += parseAnalyticsNumber(r?.responded);
    });
    const pct = (n, d) => (d > 0 ? ((n / d) * 100).toFixed(2) : '0.00');
    nextSummary = {
      total_campaigns: nextCampaignList.length,
      total_submitted: agg.uploaded,
      total_delivered: agg.delivered,
      total_read: agg.read,
      total_failed: agg.failed,
      total_responded: agg.responded,
      total_sent: agg.sent,
      delivery_rate_pct: pct(agg.delivered, agg.uploaded),
      read_rate_pct: pct(agg.read, agg.delivered),
      pending: Math.max(0, agg.uploaded - agg.sent),
    };
  }

  return {
    summary: nextSummary,
    dailyTrend: nextDailyTrend,
    campaignList: nextCampaignList,
    templatePerf: nextTemplatePerf,
    funnel: nextFunnel,
  };
}
