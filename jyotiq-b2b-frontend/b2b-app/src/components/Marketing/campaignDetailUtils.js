import { normalizeContactPhone } from '../ClientChat/utils/contactHelpers';
import { normalizeContactRowForFiltering } from './campaignAudienceUtils';

export const DEFAULT_CAMPAIGN_LOG_FILTERS = {
  /** Active KPI filter key — same keys as MetricCard filters. `'sent'` = all contacts. */
  kpi: 'sent',
};

export const CAMPAIGN_LOG_STATUS_OPTIONS = [
  'All',
  'Delivered',
  'Read',
  'Failed',
  'Sent',
  'Pending',
  'Accepted',
  'Responded',
];

/** Status groups used by KPI cards + delivery-status filter — keep in sync with getCampaignMetrics. */
export const CAMPAIGN_KPI_STATUS_GROUPS = Object.freeze({
  uploaded: [],
  sent: [],
  delivered: ['delivered', 'accepted', 'read'],
  read: ['read'],
  failed: ['failed', 'stopped'],
  skipped: ['skipped', 'excluded'],
  replies: ['responded', 'replied'],
  clicked: ['clicked'],
});

/** Filter chips mirror KPI cards (Sent = Total Sent). */
export const CAMPAIGN_KPI_FILTER_OPTIONS = Object.freeze([
  { key: 'uploaded', labelKey: 'whatsappLogs.metricUploaded', styleStatus: 'sent' },
  { key: 'sent', labelKey: 'whatsappLogs.metricSent', styleStatus: 'sent' },
  { key: 'delivered', labelKey: 'whatsappLogs.colDelivered', styleStatus: 'delivered' },
  { key: 'read', labelKey: 'whatsappLogs.colRead', styleStatus: 'read' },
  { key: 'failed', labelKey: 'whatsappLogs.colFailed', styleStatus: 'failed' },
  { key: 'skipped', labelKey: 'whatsappLogs.colSkipped', styleStatus: 'skipped' },
  { key: 'replies', labelKey: 'whatsappLogs.colResponded', styleStatus: 'responded' },
  { key: 'clicked', labelKey: 'whatsappLogs.metricClicked', styleStatus: 'clicked' },
]);

export const normalizeCampaignKpiKey = (kpiKey) => {
  if (kpiKey && Object.prototype.hasOwnProperty.call(CAMPAIGN_KPI_STATUS_GROUPS, kpiKey)) {
    return kpiKey;
  }
  return 'sent';
};

export const getCampaignKpiFilterStatuses = (kpiKey) => {
  const key = normalizeCampaignKpiKey(kpiKey);
  return [...CAMPAIGN_KPI_STATUS_GROUPS[key]];
};

export const isCampaignKpiFilterActive = (kpiKey, filters = DEFAULT_CAMPAIGN_LOG_FILTERS) =>
  normalizeCampaignKpiKey(filters?.kpi) === normalizeCampaignKpiKey(kpiKey);

export const countLogsForCampaignKpi = (logs = [], kpiKey = 'sent') => {
  const key = normalizeCampaignKpiKey(kpiKey);
  const statuses = CAMPAIGN_KPI_STATUS_GROUPS[key];
  if (!statuses.length) return logs.length;
  const allowed = new Set(statuses);
  return logs.filter((log) => allowed.has(String(log?.status || log?.state || '').trim().toLowerCase())).length;
};

export const buildCampaignKpiFilterOptions = (metrics = {}, t) =>
  CAMPAIGN_KPI_FILTER_OPTIONS.map((option) => ({
    key: option.key,
    label: t(option.labelKey),
    styleStatus: option.styleStatus,
    count: Number(metrics?.[option.key]) || 0,
  }));


export const getCampaignLogRowKey = (log, index = 0) => {
  const contactId = resolveLogContactId(log);
  const phone = resolveLogContactPhone(log);
  const ts = log?.indate || log?.timestamp || '';
  return `${contactId ?? phone ?? 'row'}-${ts}-${index}`;
};

export const buildCampaignContactLookup = (contacts = []) => {
  const byId = new Map();
  const byPhone = new Map();

  contacts.forEach((raw) => {
    const contact = normalizeContactRowForFiltering(raw);
    const id = raw?.contact_id ?? raw?.contactId ?? raw?.id;
    const phone = normalizeContactPhone(
      raw?.contact_number ?? raw?.contactNumber ?? raw?.contact ?? raw?.phone ?? raw?.mobile,
    );
    if (id != null) byId.set(String(id), contact);
    if (phone) byPhone.set(phone, contact);
  });

  return { byId, byPhone };
};

export const enrichCampaignLog = (log, lookup) => {
  const contactId = resolveLogContactId(log);
  const phone = resolveLogContactPhone(log);
  const contact = (contactId != null && lookup.byId.get(String(contactId)))
    || (phone && lookup.byPhone.get(phone))
    || null;

  return {
    ...log,
    _contact: contact,
    _contactId: contactId != null
      ? String(contactId)
      : (contact?.contact_id ?? contact?.contactId ?? contact?.id) != null
        ? String(contact?.contact_id ?? contact?.contactId ?? contact?.id)
        : null,
  };
};

export const collectCampaignLogStatusOptions = (enrichedLogs = []) => {
  const statuses = new Set();

  enrichedLogs.forEach((log) => {
    const status = String(log?.status || log?.state || '').trim();
    if (status) statuses.add(status);
  });

  return Array.from(statuses).sort((a, b) => a.localeCompare(b));
};

export const hasActiveCampaignLogFilters = (
  filters = DEFAULT_CAMPAIGN_LOG_FILTERS,
  searchQuery = '',
) =>
  Boolean(searchQuery.trim())
  || normalizeCampaignKpiKey(filters?.kpi) !== 'sent';

export const applyCampaignLogFilters = (
  enrichedLogs = [],
  filters = DEFAULT_CAMPAIGN_LOG_FILTERS,
  { searchQuery = '' } = {},
) => {
  const kpiKey = normalizeCampaignKpiKey(filters?.kpi);
  const selectedLower = new Set(CAMPAIGN_KPI_STATUS_GROUPS[kpiKey]);
  const q = searchQuery.trim().toLowerCase();

  return enrichedLogs.filter((log) => {
    const name = (log.contact_name || log.name || '').toLowerCase();
    const phone = (log.contact || log.phone || '').toLowerCase();
    const email = String(log.contact_email || log.email || '').toLowerCase();
    const status = (log.status || log.state || '').toLowerCase();

    if (q && !name.includes(q) && !phone.includes(q) && !email.includes(q)) return false;

    if (selectedLower.size > 0 && !selectedLower.has(status)) {
      return false;
    }

    return true;
  });
};

export const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

export const STATUS_LABEL_KEYS = {
  running: 'whatsappLogs.statusRunning',
  started: 'whatsappLogs.statusStarted',
  completed: 'whatsappLogs.statusCompleted',
  delivered: 'whatsappLogs.statusDelivered',
  accepted: 'whatsappLogs.statusAccepted',
  failed: 'whatsappLogs.statusFailed',
  stopped: 'whatsappLogs.statusStopped',
  skipped: 'whatsappLogs.statusSkipped',
  excluded: 'whatsappLogs.statusSkipped',
  draft: 'whatsappLogs.statusDraft',
  pending: 'whatsappLogs.statusPending',
  sent: 'whatsappLogs.statusSent',
  read: 'whatsappLogs.statusRead',
  responded: 'whatsappLogs.colResponded',
  replied: 'whatsappLogs.colResponded',
};

export const getCampaignId = (campaign) =>
  campaign?.id ?? campaign?.campaign_id ?? campaign?.campaignId ?? null;

export const resolveLogContactPhone = (log) =>
  normalizeContactPhone(log?.contact ?? log?.phone ?? log?.mobile ?? '');

export const resolveLogContactId = (log) =>
  log?.contact_id ?? log?.contactId ?? log?.member_id ?? log?.id ?? null;

export const parseMetric = (value) => {
  if (value == null || value === '') return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const pctOf = (value, total, digits = 2) => {
  if (!total || total <= 0) return '0%';
  return `${((value / total) * 100).toFixed(digits)}%`;
};

export const formatCampaignDate = (dateStr, locale = 'en-US') => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatCampaignDateTime = (dateStr, locale = 'en-US') => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getCampaignMetrics = (campaign, logs = []) => {
  const hasLogs = Array.isArray(logs) && logs.length > 0;

  // Prefer log-derived KPI counts so MetricCards, filter chips, and the contacts
  // list all use the same status groups (no mismatched totals).
  if (hasLogs) {
    return {
      sent: parseMetric(campaign?.sent ?? campaign?.total_sent) || logs.length,
      delivered: countLogsForCampaignKpi(logs, 'delivered'),
      read: countLogsForCampaignKpi(logs, 'read'),
      failed: countLogsForCampaignKpi(logs, 'failed'),
      skipped: countLogsForCampaignKpi(logs, 'skipped'),
      replies: countLogsForCampaignKpi(logs, 'replies'),
      clicked: countLogsForCampaignKpi(logs, 'clicked') || parseMetric(campaign?.clicked ?? campaign?.clicks),
    };
  }

  return {
    sent: parseMetric(campaign?.sent ?? campaign?.total_sent),
    delivered: parseMetric(campaign?.delivered),
    read: parseMetric(campaign?.read),
    failed: parseMetric(campaign?.failed),
    skipped: parseMetric(campaign?.skipped),
    replies: parseMetric(campaign?.responded ?? campaign?.replies),
    clicked: parseMetric(campaign?.clicked ?? campaign?.clicks),
  };
};

export const buildPerformanceTimeline = (logs) => {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour === 0 ? 12 : hour > 12 ? hour - 12 : hour}${hour < 12 ? ' AM' : ' PM'}`,
    sent: 0,
    delivered: 0,
    read: 0,
    replies: 0,
  }));

  logs.forEach((log) => {
    const ts = log.indate || log.timestamp;
    if (!ts) return;
    const hour = new Date(ts).getHours();
    const status = (log.status || log.state || '').toLowerCase();
    buckets[hour].sent += 1;
    if (['delivered', 'accepted', 'read', 'responded', 'replied'].includes(status)) {
      buckets[hour].delivered += 1;
    }
    if (status === 'read' || status === 'responded' || status === 'replied') {
      buckets[hour].read += 1;
    }
    if (status === 'responded' || status === 'replied') {
      buckets[hour].replies += 1;
    }
  });

  const hasData = buckets.some((b) => b.sent > 0);
  return hasData ? buckets : [];
};

export const buildFunnelData = (metrics) => {
  const items = [
    { name: 'Delivered', value: metrics.delivered, color: '#2563eb' },
    { name: 'Read', value: metrics.read, color: '#0ea5e9' },
    { name: 'Replies', value: metrics.replies, color: '#10b981' },
    { name: 'Failed', value: metrics.failed, color: '#f87171' },
  ];
  return items.filter((item) => item.value > 0);
};

export const getStatusIconBgClass = (status) => {
  const s = status?.toLowerCase();
  if (s === 'delivered' || s === 'accepted') return 'bg-[#dbeafe]';
  if (s === 'read') return 'bg-[#e0f2fe]';
  if (s === 'failed' || s === 'stopped') return 'bg-[#ffe4e6]';
  if (s === 'skipped' || s === 'excluded') return 'bg-[#fef3c7]';
  if (s === 'responded' || s === 'replied') return 'bg-[#d1fae5]';
  if (s === 'sent') return 'bg-[#f1f5f9]';
  if (s === 'pending') return 'bg-[#fef9c3]';
  if (s === 'running' || s === 'started') return 'bg-[#dbeafe]';
  return 'bg-[#f1f5f9]';
};

export const getStatusDotClass = (status) => {
  const s = status?.toLowerCase();
  if (s === 'delivered' || s === 'accepted') return 'bg-[#2563eb]';
  if (s === 'read') return 'bg-[#0ea5e9]';
  if (s === 'failed' || s === 'stopped') return 'bg-[#f43f5e]';
  if (s === 'skipped' || s === 'excluded') return 'bg-[#f59e0b]';
  if (s === 'responded' || s === 'replied') return 'bg-[#10b981]';
  if (s === 'sent') return 'bg-[#64748b]';
  if (s === 'pending') return 'bg-[#eab308]';
  if (s === 'running' || s === 'started') return 'bg-[#3b82f6]';
  return 'bg-[#94a3b8]';
};

export const getStatusStyle = (status) => {
  const s = status?.toLowerCase();
  if (s === 'running' || s === 'started') {
    return { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]' };
  }
  if (s === 'completed' || s === 'delivered' || s === 'accepted') {
    return { bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', border: 'border-[#d7ecf7]' };
  }
  if (s === 'read') {
    return { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]' };
  }
  if (s === 'failed' || s === 'stopped') {
    return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100' };
  }
  if (s === 'skipped' || s === 'excluded') {
    return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' };
  }
  if (s === 'responded' || s === 'replied') {
    return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' };
  }
  return { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]' };
};
