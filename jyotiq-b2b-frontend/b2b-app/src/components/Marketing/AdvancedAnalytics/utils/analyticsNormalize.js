import { FUNNEL_STAGES } from '../constants.js';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

const PIPELINE_STAGE_KEYS = [
  { key: 'total_submitted', labelKey: 'funnelSubmitted', color: '#6366f1' },
  { key: 'total_accepted', labelKey: 'funnelAccepted', color: '#8b5cf6' },
  { key: 'total_sent', labelKey: 'funnelSent', color: '#a855f7' },
  { key: 'total_delivered', labelKey: 'funnelDelivered', color: '#1d4ed8' },
  { key: 'total_read', labelKey: 'funnelRead', color: '#0ea5e9' },
  { key: 'total_responded', labelKey: 'funnelResponded', color: '#10b981' },
];

/** Drop-off keys aligned with transitions between FUNNEL_STAGES. */
export const FUNNEL_DROP_KEYS = [
  { key: 'drop_submit_to_accept', labelKey: 'dropSubmitAccept', from: 'stage1_submitted', to: 'stage2_accepted' },
  { key: 'drop_accept_to_sent', labelKey: 'dropAcceptSent', from: 'stage2_accepted', to: 'stage3_sent' },
  { key: 'drop_sent_to_delivered', labelKey: 'dropSentDelivered', from: 'stage3_sent', to: 'stage4_delivered' },
  { key: 'drop_delivered_to_read', labelKey: 'dropDeliveredRead', from: 'stage4_delivered', to: 'stage5_read' },
  { key: 'drop_read_to_responded', labelKey: 'dropReadResponded', from: 'stage5_read', to: 'stage6_responded' },
];

const FUNNEL_CONVERSION_KEYS = [
  { key: 'pct_accepted', labelKey: 'funnelPctAccepted' },
  { key: 'pct_sent_of_accepted', labelKey: 'funnelPctSent' },
  { key: 'pct_delivered_of_sent', labelKey: 'funnelPctDelivered' },
  { key: 'pct_read_of_delivered', labelKey: 'funnelPctRead' },
  { key: 'pct_responded_of_read', labelKey: 'funnelPctResponded' },
];

/**
 * Rich view-model for funnel UI — stages, drops, conversions, headline KPIs.
 */
export function buildFunnelViewModel(row, tx) {
  if (!row) return null;

  const submitted = parseAnalyticsNumber(row.stage1_submitted);
  const base = submitted > 0 ? submitted : 1;

  const stages = FUNNEL_STAGES.map((stage, idx) => {
    const value = parseAnalyticsNumber(row[stage.key]);
    const prevValue = idx > 0 ? parseAnalyticsNumber(row[FUNNEL_STAGES[idx - 1].key]) : value;
    const dropMeta = idx > 0 ? FUNNEL_DROP_KEYS[idx - 1] : null;
    const drop = dropMeta ? parseAnalyticsNumber(row[dropMeta.key]) : 0;

    const rawPct = (value / base) * 100;
    const rawRetention = idx > 0 && prevValue > 0 ? (value / prevValue) * 100 : 100;

    return {
      ...stage,
      label: tx(stage.labelKey),
      value,
      pctOfSubmitted: Number.isFinite(rawPct) ? rawPct : 0,
      stepRetention: Number.isFinite(rawRetention) ? rawRetention : 100,
      drop,
      dropLabel: dropMeta ? tx(dropMeta.labelKey) : null,
    };
  });

  const maxStage = Math.max(...stages.map((s) => s.value), 1);

  const drops = FUNNEL_DROP_KEYS.map(({ key, labelKey }) => ({
    key,
    label: tx(labelKey),
    drop: parseAnalyticsNumber(row[key]),
  })).sort((a, b) => b.drop - a.drop);

  const conversions = FUNNEL_CONVERSION_KEYS.map(({ key, labelKey }) => ({
    key,
    label: tx(labelKey),
    value: parseAnalyticsNumber(row[key]),
  }));

  const delivered = parseAnalyticsNumber(row.stage4_delivered);
  const read = parseAnalyticsNumber(row.stage5_read);
  const responded = parseAnalyticsNumber(row.stage6_responded);

  return {
    stages,
    drops,
    conversions,
    maxStage,
    submitted,
    delivered,
    read,
    responded,
    deliveredPct: Number.isFinite((delivered / base) * 100) ? (delivered / base) * 100 : 0,
    readPct: Number.isFinite((read / base) * 100) ? (read / base) * 100 : 0,
    respondedPct: Number.isFinite((responded / base) * 100) ? (responded / base) * 100 : 0,
    biggestDrop: drops[0] ?? null,
    templateId: row.template_id,
    campaignName: row.campaign_name,
    campaignId: row.campaign_id,
  };
}


/** Coerce API string/number/null to a finite number (default 0). */
export function parseAnalyticsNumber(value, fallback = 0) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  const str = String(value).trim();
  if (
    str === 'NaN' ||
    str === 'NaN%' ||
    str === 'Infinity' ||
    str === '-Infinity' ||
    str === 'Infinity%' ||
    str === '-Infinity%' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return fallback;
  }
  const cleaned = str.replace(/%$/, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

/** Format percentage values safely, returning '—' for NaN, Infinity, -Infinity, null, undefined. */
export function formatSafePercent(value, fallback = '—', digits = 1) {
  if (value == null || value === '') return fallback;
  const n = parseAnalyticsNumber(value, NaN);
  if (!Number.isFinite(n)) return fallback;
  return `${n.toFixed(digits)}%`;
}

/** Format percentage strings from API (e.g. "21.10" → "21.1%"). */
export function formatPercent(value, digits = 1) {
  return formatSafePercent(value, '—', digits);
}

/** Safe rate formatter (alias for formatSafePercent). */
export function formatRate(value, digits = 1) {
  return formatSafePercent(value, '—', digits);
}

/** Format currency-like cost values safely. */
export function formatSafeCurrency(value, fallback = '—', currency = '₹') {
  if (value == null || value === '') return fallback;
  const n = parseAnalyticsNumber(value, NaN);
  if (!Number.isFinite(n)) return fallback;
  return `${currency}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Format currency-like cost values. */
export function formatCost(value, currency = '₹') {
  return formatSafeCurrency(value, '—', currency);
}

/** Format integer counts with locale grouping safely. */
export function formatSafeNumber(value, fallback = '—') {
  if (value == null || value === '') return fallback;
  const n = parseAnalyticsNumber(value, NaN);
  if (!Number.isFinite(n)) return fallback;
  return n.toLocaleString();
}

/** Format integer counts with locale grouping. */
export function formatCount(value) {
  if (value == null || value === '') return '0';
  const n = parseAnalyticsNumber(value, NaN);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString();
}

/**
 * Format timestamp into a clean 'as of <timestamp>' string (Task #15).
 * Robust against ISO strings, epoch milliseconds/seconds, and strings already prefixed with 'as of'.
 * Never produces "Invalid Date" — falls back gracefully to current timestamp.
 */
export function formatAsOfTimestamp(timestamp, language = 'en') {
  if (typeof timestamp === 'string' && timestamp.toLowerCase().startsWith('as of ')) {
    return timestamp;
  }

  let d;
  if (!timestamp) {
    d = new Date();
  } else if (timestamp instanceof Date) {
    d = timestamp;
  } else if (typeof timestamp === 'number') {
    // If epoch seconds (less than 1e11), convert to milliseconds
    d = new Date(timestamp < 1e11 ? timestamp * 1000 : timestamp);
  } else if (typeof timestamp === 'string') {
    const trimmed = timestamp.trim();
    if (/^\d+$/.test(trimmed)) {
      const num = Number(trimmed);
      d = new Date(num < 1e11 ? num * 1000 : num);
    } else {
      d = new Date(trimmed);
    }
  } else {
    d = new Date(timestamp);
  }

  if (Number.isNaN(d.getTime())) {
    d = new Date();
  }

  const locale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en || 'en-US';
  const dateStr = d.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return `as of ${dateStr}, ${timeStr}`;
}

/** Parse ISO date to short local display. */
export function formatAnalyticsDate(iso, language = 'en', options = {}) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const locale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en;
  return d.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

/** Short date for chart axis (daily trend). */
export function formatChartDate(iso, language = 'en') {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const locale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en;
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

export function healthBadgeClass(status) {
  const key = String(status || '').toUpperCase();
  if (key === 'CRITICAL') return 'bg-[#fdecea] text-[#e53935]';
  if (key === 'WARNING') return 'bg-[#ffedd5] text-[#c2410c]';
  return 'bg-[#fef3c7] text-[#b45309]';
}

function sortByDateAsc(rows, dateKey = 'campaign_date') {
  return [...rows].sort(
    (a, b) => new Date(a[dateKey]).getTime() - new Date(b[dateKey]).getTime(),
  );
}

/** Normalize DAILY_TREND rows for Recharts (sorted chronologically). */
export function normalizeDailyTrend(rows, language = 'en') {
  if (!Array.isArray(rows)) return [];
  return sortByDateAsc(rows).map((row) => ({
    date: formatChartDate(row.campaign_date, language),
    rawDate: row.campaign_date,
    campaignsRun: parseAnalyticsNumber(row.campaigns_run),
    submitted: parseAnalyticsNumber(row.submitted),
    accepted: parseAnalyticsNumber(row.accepted),
    delivered: parseAnalyticsNumber(row.delivered),
    failed: parseAnalyticsNumber(row.failed),
    sent: parseAnalyticsNumber(row.sent),
    read: parseAnalyticsNumber(row.read),
    responded: parseAnalyticsNumber(row.responded),
    clicked: parseAnalyticsNumber(row.clicked),
    deliveryRate: parseAnalyticsNumber(row.delivery_rate_pct),
    readRate: parseAnalyticsNumber(row.read_rate_pct),
    dailyCost: parseAnalyticsNumber(row.daily_cost),
  }));
}

/** Pipeline stages from SUMMARY — labels resolved via `tx`. */
export function summaryToPipeline(summary, tx) {
  if (!summary || typeof summary !== 'object') return [];
  return PIPELINE_STAGE_KEYS.map(({ key, labelKey, color }) => ({
    stage: tx ? tx(labelKey) : labelKey,
    value: parseAnalyticsNumber(summary[key]),
    color,
  }));
}

/** Top campaigns by delivered count for bar charts. */
export function topCampaignsByDelivered(rows, limit = 8) {
  if (!Array.isArray(rows)) return [];
  return [...rows]
    .sort((a, b) => parseAnalyticsNumber(b.delivered) - parseAnalyticsNumber(a.delivered))
    .slice(0, limit)
    .map((row) => ({
      id: row.campaign_id,
      name: truncateLabel(row.campaign_name || `Campaign ${row.campaign_id}`, 22),
      fullName: row.campaign_name,
      submitted: parseAnalyticsNumber(row.submitted),
      delivered: parseAnalyticsNumber(row.delivered),
      read: parseAnalyticsNumber(row.read),
      failed: parseAnalyticsNumber(row.failed),
      deliveryRate: parseAnalyticsNumber(row.delivery_rate_pct),
      readRate: parseAnalyticsNumber(row.read_rate_pct),
      health: String(row.health_status || 'MODERATE').toUpperCase(),
    }));
}

/** Health status counts for pie chart. */
export function campaignHealthDistribution(rows) {
  if (!Array.isArray(rows)) return [];
  const counts = { MODERATE: 0, WARNING: 0, CRITICAL: 0 };
  rows.forEach((row) => {
    const key = String(row.health_status || 'MODERATE').toUpperCase();
    if (counts[key] != null) counts[key] += 1;
    else counts.MODERATE += 1;
  });
  return Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([status, value]) => ({ status, value }));
}

/** Funnel stage series for a single campaign or aggregate object. */
export function funnelToStageSeries(row, tx) {
  if (!row) return [];
  return FUNNEL_STAGES.map(({ key, labelKey, color }) => ({
    name: tx(labelKey),
    value: parseAnalyticsNumber(row[key]),
    fill: color,
  })).filter((s) => s.value >= 0);
}

/** Drop-off counts between funnel stages. */
export function funnelToDropoffSeries(row, tx) {
  if (!row) return [];
  return FUNNEL_DROP_KEYS.map(({ key, labelKey }) => ({
    stage: tx(labelKey),
    drop: parseAnalyticsNumber(row[key]),
  }));
}

/** Sum funnel stages across all campaigns for aggregate view. */
export function aggregateFunnelRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const totals = {};
  FUNNEL_STAGES.forEach(({ key }) => {
    totals[key] = 0;
  });
  FUNNEL_DROP_KEYS.forEach(({ key }) => {
    totals[key] = 0;
  });

  rows.forEach((row) => {
    FUNNEL_STAGES.forEach(({ key }) => {
      totals[key] += parseAnalyticsNumber(row[key]);
    });
    FUNNEL_DROP_KEYS.forEach(({ key }) => {
      totals[key] += parseAnalyticsNumber(row[key]);
    });
  });

  const submitted = totals.stage1_submitted;
  const accepted = totals.stage2_accepted;
  const sent = totals.stage3_sent;
  const delivered = totals.stage4_delivered;
  const read = totals.stage5_read;
  const responded = totals.stage6_responded;

  const pct = (num, den) => {
    const n = Number(num);
    const d = Number(den);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return '0.00';
    const val = (n / d) * 100;
    return Number.isFinite(val) ? val.toFixed(2) : '0.00';
  };

  return {
    ...totals,
    campaign_name: null,
    pct_accepted: pct(accepted, submitted),
    pct_sent_of_accepted: pct(sent, accepted),
    pct_delivered_of_sent: pct(delivered, sent),
    pct_read_of_delivered: pct(read, delivered),
    pct_responded_of_read: pct(responded, read),
  };
}

/** Template comparison rows for grouped bar charts. */
export function topTemplatesForCharts(rows, limit = 8) {
  if (!Array.isArray(rows)) return [];
  return [...rows]
    .sort(
      (a, b) =>
        parseAnalyticsNumber(b.total_delivered) - parseAnalyticsNumber(a.total_delivered),
    )
    .slice(0, limit)
    .map((row) => ({
      templateId: row.template_id,
      name: truncateLabel(row.template_id, 18),
      fullName: row.template_id,
      submitted: parseAnalyticsNumber(row.total_submitted),
      delivered: parseAnalyticsNumber(row.total_delivered),
      read: parseAnalyticsNumber(row.total_read),
      failed: parseAnalyticsNumber(row.total_failed),
      deliveryRate: parseAnalyticsNumber(row.delivery_rate_pct),
      readRate: parseAnalyticsNumber(row.read_rate_pct),
      totalCost: parseAnalyticsNumber(row.total_cost),
      costPerDelivered: parseAnalyticsNumber(row.cost_per_delivered),
    }));
}

function truncateLabel(text, maxLen) {
  const s = String(text || '');
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1)}…`;
}

export function findBiggestFunnelDrop(row, tx) {
  if (!row) return '—';
  let best = { label: '—', value: 0 };
  FUNNEL_DROP_KEYS.forEach(({ key, labelKey }) => {
    const v = parseAnalyticsNumber(row[key]);
    if (v > best.value) best = { label: tx(labelKey), value: v };
  });
  return best.value > 0 ? `${best.label} (${formatCount(best.value)})` : '—';
}
