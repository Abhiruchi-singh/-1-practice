import {
  aggregateFunnelRows,
  formatAnalyticsDate,
  formatCount,
  formatPercent,
  normalizeDailyTrend,
  parseAnalyticsNumber,
} from '../../utils/analyticsNormalize.js';

const STATUS_COLORS = {
  Delivered: '#22c55e',
  Read: '#3b82f6',
  Responded: '#8b5cf6',
  Failed: '#f97316',
  Pending: '#cbd5e1',
};

const CHANNEL_PALETTE = ['#22c55e', '#16a34a', '#a855f7', '#3b82f6', '#f97316', '#cbd5e1'];

const FUNNEL_SEGMENT_COLORS = ['#22c55e', '#3b82f6', '#8b5cf6', '#f97316', '#0ea5e9', '#10b981'];

function pctOf(total, part, digits = 2) {
  if (part == null || !total) return '—';
  const value = (part / total) * 100;
  if (!Number.isFinite(value) || value < 0 || value > 100) return '—';
  return `${value.toFixed(digits)}%`;
}

function pctLabel(count, total) {
  return `${formatCount(count)} (${pctOf(total, count)})`;
}

function computePending(summary) {
  // Prefer the API-provided pending (calculated.notSent from the v2 response)
  // when present; fall back to the legacy derived formula otherwise.
  if (summary?.pending != null) return parseAnalyticsNumber(summary.pending);
  const submitted = parseAnalyticsNumber(summary?.total_submitted);
  const delivered = parseAnalyticsNumber(summary?.total_delivered);
  const failed = parseAnalyticsNumber(summary?.total_failed);
  return Math.max(0, submitted - delivered - failed);
}

function computeResponseRatePct(summary) {
  const delivered = parseAnalyticsNumber(summary?.total_delivered);
  const responded = parseAnalyticsNumber(summary?.total_responded);
  if (!delivered) return 0;
  return (responded / delivered) * 100;
}

function buildFunnelLookup(funnelRows) {
  const map = new Map();
  if (!Array.isArray(funnelRows)) return map;
  funnelRows.forEach((row) => {
    if (row?.campaign_id != null) {
      map.set(String(row.campaign_id), row);
    }
  });
  return map;
}

function formatCompactDateRange(from, to, language = 'en', { includeYear = true } = {}) {
  if (!from || !to) return '—';
  const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };
  const locale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en;
  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) return '—';

  const fmt = (d, opts) => d.toLocaleDateString(locale, opts);

  if (from === to) {
    return fmt(fromDate, includeYear
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric' });
  }

  const sameYear = fromDate.getFullYear() === toDate.getFullYear();
  const sameMonth = sameYear && fromDate.getMonth() === toDate.getMonth();

  if (!includeYear) {
    if (sameMonth) {
      return `${fmt(fromDate, { month: 'short', day: 'numeric' })} – ${fmt(toDate, { day: 'numeric' })}`;
    }
    return `${fmt(fromDate, { month: 'short', day: 'numeric' })} – ${fmt(toDate, { month: 'short', day: 'numeric' })}`;
  }

  if (sameMonth) {
    return `${fmt(fromDate, { month: 'short', day: 'numeric' })} – ${fmt(toDate, { day: 'numeric', year: 'numeric' })}`;
  }
  if (sameYear) {
    return `${fmt(fromDate, { month: 'short', day: 'numeric' })} – ${fmt(toDate, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
  return `${formatAnalyticsDate(from, language)} – ${formatAnalyticsDate(to, language)}`;
}

export function mapDateRangeLabel(customRange, filterMode, language) {
  if (filterMode !== 'custom') {
    const labelKeys = {
      today: 'presetToday',
      weekly: 'periodLast7',
      monthly: 'periodLast30',
    };
    return { type: 'key', key: labelKeys[filterMode] || 'periodSelected' };
  }

  const from = customRange?.from;
  const to = customRange?.to;
  if (from && to) {
    return { type: 'text', text: formatCompactDateRange(from, to, language) };
  }
  return { type: 'key', key: 'periodCustomRange' };
}

export function mapStatsCards(summary) {
  if (!summary) return [];

  const count = (value) => value == null ? '—' : formatCount(value);
  const rate = (value) => value == null ? '—' : formatPercent(value);

  return [
    {
      labelKey: 'funnelAudienceSize', label: 'Audience Size', value: count(summary.total_submitted),
      iconKey: 'send', iconBg: 'bg-blue-50', iconColor: 'text-blue-600',
    },
    {
      labelKey: 'statDelivered', label: 'Delivered', value: count(summary.total_delivered), delta: rate(summary.delivery_rate_pct), deltaColor: 'text-green-600',
      iconKey: 'delivered', iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600',
    },
    {
      labelKey: 'statRead', label: 'Read', value: count(summary.total_read), delta: rate(summary.read_rate_pct), deltaColor: 'text-sky-600',
      iconKey: 'read', iconBg: 'bg-sky-50', iconColor: 'text-sky-600',
    },
    {
      labelKey: 'statResponded', label: 'Responded', value: count(summary.total_responded), delta: rate(summary.response_rate_pct), deltaColor: 'text-orange-600',
      iconKey: 'responded', iconBg: 'bg-orange-50', iconColor: 'text-orange-600',
    },
    {
      labelKey: 'statClicked', label: 'Clicked', value: count(summary.total_clicked), delta: rate(summary.click_rate_pct), deltaColor: 'text-violet-600',
      iconKey: 'clicked', iconBg: 'bg-violet-50', iconColor: 'text-violet-600',
    },
    {
      labelKey: 'statFailed', label: 'Failed', value: count(summary.total_failed), delta: rate(summary.failure_rate_pct), deltaColor: 'text-red-600',
      iconKey: 'failed', iconBg: 'bg-red-50', iconColor: 'text-red-600',
    },
  ];
}

export function mapStatusPie(summary) {
  if (!summary) {
    return { total: 0, slices: [], legend: [] };
  }

  const total = parseAnalyticsNumber(summary.total_submitted);
  const slices = [
    { nameKey: 'statDelivered', name: 'Delivered', value: parseAnalyticsNumber(summary.total_delivered), color: STATUS_COLORS.Delivered },
    { nameKey: 'statRead', name: 'Read', value: parseAnalyticsNumber(summary.total_read), color: STATUS_COLORS.Read },
    { nameKey: 'statResponded', name: 'Responded', value: parseAnalyticsNumber(summary.total_responded), color: STATUS_COLORS.Responded },
    { nameKey: 'statClicked', name: 'Clicked', value: parseAnalyticsNumber(summary.total_clicked), color: '#8b5cf6' },
    { nameKey: 'statFailed', name: 'Failed', value: parseAnalyticsNumber(summary.total_failed), color: STATUS_COLORS.Failed },
  ].filter((s) => s.value > 0);

  const legend = slices.map((s) => [s.nameKey || s.name, formatCount(s.value), pctOf(total, s.value), s.color]);

  return { total, slices, legend };
}

export function mapTimeSeries(dailyTrend, language) {
  const rows = normalizeDailyTrend(dailyTrend, language);
  return rows.map((row) => ({
    day: row.date,
    Audience: row.submitted,
    Delivered: row.delivered,
    Read: row.read,
    Responded: row.responded,
    Clicked: row.clicked,
    Failed: row.failed,
  }));
}

export function mapResponseRateSeries(dailyTrend, language) {
  const rows = normalizeDailyTrend(dailyTrend, language);
  return rows
    .filter((row) => row.delivered > 0 && row.readRate > 0)
    .map((row) => ({ day: row.date, value: Number(row.readRate.toFixed(1)) }));
}

export function mapChannelBreakdown(campaignList) {
  if (!Array.isArray(campaignList) || !campaignList.length) {
    return { total: 0, slices: [], legend: [] };
  }

  const byChannel = new Map();
  campaignList.forEach((row) => {
    const name = row.channel || row.channelKey || 'Unknown';
    const volume = row.audienceSize != null ? row.audienceSize : row.submitted;
    const prev = byChannel.get(name) || 0;
    byChannel.set(name, prev + parseAnalyticsNumber(volume));
  });

  const entries = [...byChannel.entries()].sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  const slices = entries.map(([name, value], i) => ({
    name,
    value,
    color: CHANNEL_PALETTE[i % CHANNEL_PALETTE.length],
  }));

  const legend = slices.map((s) => [s.name, formatCount(s.value), pctOf(total, s.value), s.color]);

  return { total, slices, legend };
}

export function mapAudienceInsights(summary, funnelRows) {
  const aggregate = aggregateFunnelRows(funnelRows);
  const submitted = parseAnalyticsNumber(summary?.total_submitted);
  const accepted = parseAnalyticsNumber(summary?.total_accepted);
  const responded = parseAnalyticsNumber(summary?.total_responded);
  const campaigns = parseAnalyticsNumber(summary?.total_campaigns);

  return [
    {
      labelKey: 'totalCampaignsStat',
      value: formatCount(campaigns),
      delta: formatPercent(summary?.delivery_rate_pct, 1),
      sub: '',
    },
    {
      labelKey: 'uniqueContactsMessaged',
      value: formatCount(submitted),
      delta: formatPercent(summary?.read_rate_pct, 1),
      sub: '',
    },
    {
      labelKey: 'statAccepted',
      value: formatCount(accepted),
      delta: formatPercent(summary?.acceptance_rate_pct, 1),
      sub: '',
    },
    {
      labelKey: 'statResponded',
      value: formatCount(responded),
      delta: aggregate ? pctOf(aggregate.stage5_read, aggregate.stage6_responded, 1) : '—',
      sub: '',
    },
  ];
}

export function mapAudienceSources(campaignList) {
  const { slices, total } = mapChannelBreakdown(campaignList);
  if (!total) return [];

  const max = slices[0]?.value || 1;
  return slices.map((s) => ({
    name: s.name,
    value: pctLabel(s.value, total),
    w: `${Math.max(6, Math.round((s.value / max) * 100))}%`,
  }));
}

export function mapFunnelSegments(funnelRows) {
  if (!Array.isArray(funnelRows) || !funnelRows.length) {
    return { total: 0, slices: [], legend: [] };
  }

  // 4-stage funnel: Audience Size -> Delivered -> Read -> Responded.
  // "Sent" dropped (redundant with Delivered; users confuse the two).
  // "Failed" is NOT a funnel stage — it branches off before Delivered, so it
  // is shown as a standalone KPI card instead (see mapStatsCards).
  // Aggregated here directly from the v2 funnel row keys (see mapAnalyticsV2Response).
  const totals = {
    stage_uploaded: 0,
    stage_delivered: 0,
    stage_read: 0,
    stage_responded: 0,
    stage_clicked: 0,
    stage_failed: 0,
  };
  const available = {
    stage_uploaded: false,
    stage_delivered: false,
    stage_read: false,
    stage_responded: false,
    stage_clicked: false,
    stage_failed: false,
  };
  funnelRows.forEach((row) => {
    Object.keys(totals).forEach((key) => {
      if (row?.[key] != null) {
        totals[key] += parseAnalyticsNumber(row[key]);
        available[key] = true;
      }
    });
  });

  const stages = [
    { nameKey: 'funnelAudienceSize', name: 'Audience Size', value: totals.stage_uploaded, available: available.stage_uploaded },
    { nameKey: 'funnelDelivered', name: 'Delivered', value: totals.stage_delivered, available: available.stage_delivered },
    { nameKey: 'funnelRead', name: 'Read', value: totals.stage_read, available: available.stage_read },
    { nameKey: 'statResponded', name: 'Responded', value: totals.stage_responded, available: available.stage_responded },
    { nameKey: 'Clicked', name: 'Clicked', value: totals.stage_clicked, available: available.stage_clicked },
    { nameKey: 'statFailed', name: 'Failed', value: totals.stage_failed, available: available.stage_failed },
  ];

  const total = totals.stage_uploaded;
  const slices = stages.map((s, i) => ({
    ...s,
    color: FUNNEL_SEGMENT_COLORS[i % FUNNEL_SEGMENT_COLORS.length],
  }));

  const legend = slices.map((s) => [s.nameKey || s.name, pctLabel(s.value, total), s.color]);

  return { total, slices, legend };
}

export function mapTopCampaigns(campaignList, funnelRows, language, limit = 5) {
  if (!Array.isArray(campaignList)) return [];

  const funnelById = buildFunnelLookup(funnelRows);

  return [...campaignList]
    .sort((a, b) => parseAnalyticsNumber(b.submitted) - parseAnalyticsNumber(a.submitted))
    .slice(0, limit)
    .map((row, idx) => {
      const funnelRow = funnelById.get(String(row.campaign_id));
      const responded = funnelRow
        ? parseAnalyticsNumber(funnelRow.stage_responded)
        : 0;
      const delivered = parseAnalyticsNumber(row.delivered);
      const ctr = row.read_rate_pct != null
        ? formatPercent(row.read_rate_pct)
        : pctOf(delivered, responded, 2);

      return {
        i: idx + 1,
        name: row.campaign_name || `Campaign ${row.campaign_id}`,
        date: formatAnalyticsDate(row.campaign_start, language),
        sent: row.submitted == null ? '—' : formatCount(row.submitted),
        delivered: row.delivered == null ? '—' : formatCount(row.delivered),
        read: row.read == null ? '—' : formatCount(row.read),
        resp: row.responded == null ? '—' : formatCount(row.responded),
        clicked: row.clicked == null ? '—' : formatCount(row.clicked),
        failed: row.failed == null ? '—' : formatCount(row.failed),
        ctr,
      };
    });
}

export function mapTemplateRows(templatePerf) {
  if (!Array.isArray(templatePerf)) return [];

  return [...templatePerf]
    .sort(
      (a, b) =>
        parseAnalyticsNumber(b.total_delivered) - parseAnalyticsNumber(a.total_delivered),
    )
    .map((row) => {
      const submitted = parseAnalyticsNumber(row.total_submitted);
      const delivered = parseAnalyticsNumber(row.total_delivered);
      const read = parseAnalyticsNumber(row.total_read);
      const failed = parseAnalyticsNumber(row.total_failed);
      const responded = parseAnalyticsNumber(row.total_responded);

      return {
        id: row.template_id,
        name: row.template_id,
        sent: row.total_submitted == null ? '—' : formatCount(submitted),
        delivered: row.total_delivered == null ? '—' : formatCount(delivered),
        read: row.total_read == null ? '—' : formatCount(read),
        responded: row.total_responded == null ? '—' : formatCount(responded),
        clicked: row.total_clicked == null ? '—' : formatCount(row.total_clicked),
        failed: row.total_failed == null ? '—' : formatCount(failed),
      };
    });
}

export function mapQuickInsights(summary, templatePerf, campaignList) {
  const insights = [];

  if (summary?.delivery_rate_pct != null) {
    insights.push({
      iconKey: 'trending',
      title: `${formatPercent(summary.delivery_rate_pct)} delivery rate`,
      subtitle: `${formatCount(summary.total_delivered)} of ${formatCount(summary.total_submitted)} audience members were delivered`,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
    });
  }

  if (Array.isArray(campaignList) && campaignList.length) {
    const top = [...campaignList]
      .filter((campaign) => campaign.read_rate_pct != null)
      .sort((a, b) => b.read_rate_pct - a.read_rate_pct)[0];
    if (top) {
      insights.push({
        iconKey: 'lightbulb',
        title: top.campaign_name || 'Top campaign',
        subtitle: `${formatPercent(top.read_rate_pct)} read rate from ${formatCount(top.delivered)} deliveries`,
        iconBg: 'bg-sky-50',
        iconColor: 'text-sky-600',
      });
    }
  }

  if (Array.isArray(templatePerf) && templatePerf.length) {
    const best = [...templatePerf]
      .filter((template) => template.read_rate_pct != null)
      .sort((a, b) => b.read_rate_pct - a.read_rate_pct)[0];
    if (best) {
      insights.push({
        iconKey: 'template',
        title: best.template_id || 'Top template',
        subtitle: `${formatPercent(best.read_rate_pct)} read rate across ${best.campaigns_run || 0} campaigns`,
        iconBg: 'bg-violet-50',
        iconColor: 'text-violet-600',
      });
    }
  }

  return insights.slice(0, 3);
}

export function mapMessageStats(summary) {
  if (!summary) return [];
  const totalSent = parseAnalyticsNumber(summary.total_submitted);
  const delivered = parseAnalyticsNumber(summary.total_delivered);
  const failed = parseAnalyticsNumber(summary.total_failed);
  const pending = computePending(summary);

  return [
    { label: 'Total Sent', value: formatCount(totalSent), sub: `${summary.total_campaigns ?? 0} campaigns` },
    { label: 'Delivered', value: formatCount(delivered), sub: formatPercent(summary.delivery_rate_pct) },
    { label: 'Failed', value: formatCount(failed), sub: pctOf(totalSent, failed) },
    { label: 'Pending', value: formatCount(pending), sub: pctOf(totalSent, pending) },
  ];
}

export function mapEngagementStats(summary) {
  if (!summary) return [];
  const responseRate = computeResponseRatePct(summary);

  return [
    { label: 'Delivered', value: formatCount(summary.total_delivered), sub: formatPercent(summary.delivery_rate_pct) },
    { label: 'Read', value: formatCount(summary.total_read), sub: formatPercent(summary.read_rate_pct) },
    { label: 'Responded', value: formatCount(summary.total_responded), sub: `${responseRate.toFixed(1)}% of delivered` },
    { label: 'Accepted', value: formatCount(summary.total_accepted), sub: formatPercent(summary.acceptance_rate_pct) },
  ];
}

export function mapDeliveryReadRatesSeries(dailyTrend, language) {
  const rows = normalizeDailyTrend(dailyTrend, language);
  return rows.map((row) => ({
    day: row.date,
    deliveryRate: row.deliveryRate,
    readRate: row.readRate,
  }));
}

export function mapConversionStages(funnel) {
  const aggregate = aggregateFunnelRows(funnel);
  if (!aggregate) return [];

  const stages = [
    { name: 'Submitted', key: 'stage1_submitted', pctKey: null },
    { name: 'Accepted', key: 'stage2_accepted', pctKey: 'pct_accepted' },
    { name: 'Sent', key: 'stage3_sent', pctKey: 'pct_sent_of_accepted' },
    { name: 'Delivered', key: 'stage4_delivered', pctKey: 'pct_delivered_of_sent' },
    { name: 'Read', key: 'stage5_read', pctKey: 'pct_read_of_delivered' },
    { name: 'Responded', key: 'stage6_responded', pctKey: 'pct_responded_of_read' },
  ];

  const submitted = parseAnalyticsNumber(aggregate.stage1_submitted);

  return stages.map((stage, idx) => {
    const count = parseAnalyticsNumber(aggregate[stage.key]);
    const prev = idx > 0 ? parseAnalyticsNumber(aggregate[stages[idx - 1].key]) : count;
    const stepRate = prev > 0 ? ((count / prev) * 100).toFixed(1) : '—';

    return {
      name: stage.name,
      count: formatCount(count),
      ofSubmitted: pctOf(submitted, count, 1),
      stepRate: idx === 0 ? '—' : `${stepRate}% from prev`,
      conversionLabel: stage.pctKey ? formatPercent(aggregate[stage.pctKey], 1) : '100%',
    };
  });
}

export function mapTopCampaignsByReadRate(campaignList, funnelRows, language, limit = 5) {
  if (!Array.isArray(campaignList)) return [];
  const funnelById = buildFunnelLookup(funnelRows);

  return [...campaignList]
    .sort((a, b) => parseAnalyticsNumber(b.read_rate_pct) - parseAnalyticsNumber(a.read_rate_pct))
    .slice(0, limit)
    .map((row, idx) => {
      const funnelRow = funnelById.get(String(row.campaign_id));
      const responded = funnelRow ? parseAnalyticsNumber(funnelRow.stage6_responded) : 0;

      return {
        i: idx + 1,
        name: row.campaign_name || `Campaign ${row.campaign_id}`,
        date: formatAnalyticsDate(row.campaign_start, language),
        readRate: formatPercent(row.read_rate_pct),
        deliveryRate: formatPercent(row.delivery_rate_pct),
        read: formatCount(row.read),
        responded: responded ? formatCount(responded) : '—',
      };
    });
}

export function mapActivityLog(dailyTrend, language) {
  const rawByDate = new Map((dailyTrend || []).map((row) => [row.campaign_date, row]));
  const rows = normalizeDailyTrend(dailyTrend, language);
  return [...rows]
    .reverse()
    .map((row, index) => {
      const raw = rawByDate.get(row.rawDate) || {};
      const display = (key, value) => raw[key] == null ? '—' : formatCount(value);
      return {
        id: row.rawDate || `day-${index}`,
        date: row.date,
        campaignsRun: row.campaignsRun || '—',
        submitted: formatCount(row.submitted),
        delivered: display('delivered', row.delivered),
        read: display('read', row.read),
        responded: display('responded', row.responded),
        clicked: display('clicked', row.clicked),
        failed: display('failed', row.failed),
        deliveryRate: raw.delivery_rate_pct == null ? '—' : `${row.deliveryRate.toFixed(1)}%`,
        readRate: raw.read_rate_pct == null ? '—' : `${row.readRate.toFixed(1)}%`,
      };
    });
}
