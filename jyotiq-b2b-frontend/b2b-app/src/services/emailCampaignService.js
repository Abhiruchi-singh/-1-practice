import { EMAIL_API_BASE, getEmailUserId } from './emailService.js';

const isEmailCampaignSuccessCode = (code) => {
  if (code == null) return true;
  return String(code) === '00' || Number(code) === 0;
};

/** Prefer numeric campaign IDs when the route/param is a plain integer string. */
export const coerceEmailCampaignId = (campaignId) => {
  if (campaignId == null || campaignId === '') return campaignId;
  if (typeof campaignId === 'number' && Number.isFinite(campaignId)) return campaignId;
  const asString = String(campaignId).trim();
  if (/^\d+$/.test(asString)) return Number(asString);
  return campaignId;
};

const postEmailCampaign = async (path, payload = {}) => {
  const userid = getEmailUserId();
  if (!userid) {
    throw new Error('Marketing user ID not available. Please sign in again.');
  }

  const url = `${EMAIL_API_BASE}${path}`;
  const body = { userid, ...payload };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.responseMessage ||
      data?.error ||
      `Email campaign request failed (${response.status})`;
    throw new Error(message);
  }

  if (!isEmailCampaignSuccessCode(data?.responseCode)) {
    throw new Error(
      data?.responseMessage ||
        data?.message ||
        data?.error ||
        'Email campaign request failed',
    );
  }

  return data;
};

/** @see POST /api/Email/campaign/list */
export const listEmailCampaigns = async ({ limit = 20, offset = 0 } = {}) =>
  postEmailCampaign('/campaign/list', { limit, offset });

/** @see POST /api/Email/campaign/get */
export const getEmailCampaign = async (campaignId) =>
  postEmailCampaign('/campaign/get', { campaignId: coerceEmailCampaignId(campaignId) });

/** @see POST /api/Email/campaign/recipients */
export const getEmailCampaignRecipients = async ({
  campaignId,
  limit = 100,
  offset = 0,
} = {}) =>
  postEmailCampaign('/campaign/recipients', {
    campaignId: coerceEmailCampaignId(campaignId),
    limit,
    offset,
  });

/** @see POST /api/Email/campaign/cancel */
export const cancelEmailCampaign = async (campaignId) =>
  postEmailCampaign('/campaign/cancel', { campaignId: coerceEmailCampaignId(campaignId) });

/** @see POST /api/Email/campaign/delete */
export const deleteEmailCampaign = async (campaignId) =>
  postEmailCampaign('/campaign/delete', { campaignId: coerceEmailCampaignId(campaignId) });

/** @see POST /api/Email/campaign/stats */
export const getEmailCampaignStats = async (campaignId) =>
  postEmailCampaign('/campaign/stats', { campaignId: coerceEmailCampaignId(campaignId) });

export const getEmailCampaignId = (row) =>
  row?.campaignId ?? row?.campaign_id ?? row?.id ?? null;

export const getEmailCampaignName = (row) =>
  String(row?.campaignName ?? row?.campaign_name ?? row?.name ?? 'Untitled').trim();

/** Unwrap nested shapes from campaign/get and campaign/list responses. */
export const extractEmailCampaignPayload = (res) => {
  if (!res || typeof res !== 'object') return res;
  if (Array.isArray(res)) return res[0] ?? res;

  const nested =
    res.campaign ??
    res.Campaign ??
    (res.data && typeof res.data === 'object' && !Array.isArray(res.data)
      ? res.data.campaign ?? res.data.Campaign ?? res.data
      : null) ??
    (res.response && typeof res.response === 'object' && !Array.isArray(res.response)
      ? res.response.campaign ?? res.response.Campaign ?? res.response
      : null) ??
    (res.result && typeof res.result === 'object' && !Array.isArray(res.result)
      ? res.result.campaign ?? res.result
      : null);

  if (nested && typeof nested === 'object') {
    return nested;
  }

  if (getEmailCampaignId(res) || getEmailCampaignName(res) !== 'Untitled') {
    return res;
  }

  return res;
};

export const normalizeEmailCampaignRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const id = getEmailCampaignId(raw);
  const templateId = raw.templateId ?? raw.template_id ?? raw.templateID ?? null;
  const status = String(raw.status ?? raw.campaignStatus ?? raw.campaign_status ?? 'Unknown').trim();

  return {
    ...raw,
    id,
    campaignId: id,
    campaignName: getEmailCampaignName(raw),
    templateId,
    status,
    scheduleType: raw.scheduleType ?? raw.schedule_type ?? null,
    scheduledAt: raw.scheduledAt ?? raw.scheduled_at ?? raw.campaign_start ?? null,
    createdAt: raw.createdAt ?? raw.created_at ?? raw.campaign_start ?? null,
    completedAt: raw.completedAt ?? raw.completed_at ?? raw.campaign_end ?? null,
    recipientCount:
      raw.recipientCount ??
      raw.recipient_count ??
      raw.totalRecipients ??
      raw.total_recipients ??
      null,
  };
};

export const normalizeEmailCampaignList = (data) => {
  let list = [];
  if (!data) list = [];
  else if (Array.isArray(data)) list = data;
  else if (Array.isArray(data.data)) list = data.data;
  else if (Array.isArray(data.campaigns)) list = data.campaigns;
  else if (Array.isArray(data.response)) list = data.response;
  else if (Array.isArray(data.response?.data)) list = data.response.data;
  else if (Array.isArray(data.response?.campaigns)) list = data.response.campaigns;
  else if (Array.isArray(data.result)) list = data.result;

  return list.map((row) => normalizeEmailCampaignRecord(row));
};

/**
 * Normalize a single campaign recipient row.
 *
 * The backend `status` only tracks delivery (e.g. "sent"); engagement is
 * reported separately via opened_at/open_count/clicked_at/click_count.
 * Derive the furthest funnel stage so filters and the status column reflect
 * opens and clicks — matching how campaign/stats counts them.
 */
export const normalizeEmailCampaignRecipient = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const statusRaw = String(
    raw.status ?? raw.deliveryStatus ?? raw.delivery_status ?? '',
  ).trim();
  const openedAt = raw.opened_at ?? raw.openedAt ?? null;
  const openCount = Number(raw.open_count ?? raw.openCount ?? 0) || 0;
  const clickedAt = raw.clicked_at ?? raw.clickedAt ?? null;
  const clickCount = Number(raw.click_count ?? raw.clickCount ?? 0) || 0;

  const status = clickedAt || clickCount > 0
    ? 'clicked'
    : openedAt || openCount > 0
      ? 'opened'
      : statusRaw || 'sent';

  return {
    ...raw,
    email: raw.email ?? raw.toEmail ?? raw.to_email ?? '',
    name: raw.name ?? raw.toName ?? raw.to_name ?? '',
    status,
    statusRaw,
    sentAt: raw.sent_at ?? raw.sentAt ?? null,
    openedAt,
    openCount,
    clickedAt,
    clickCount,
    error: raw.error_message ?? raw.errorMessage ?? null,
  };
};

export const normalizeEmailCampaignRecipients = (data) => {
  let list = [];
  if (!data) list = [];
  else if (Array.isArray(data)) list = data;
  else if (Array.isArray(data.data)) list = data.data;
  else if (Array.isArray(data.recipients)) list = data.recipients;
  else if (Array.isArray(data.response)) list = data.response;
  else if (Array.isArray(data.response?.data)) list = data.response.data;
  else if (Array.isArray(data.response?.recipients)) list = data.response.recipients;
  else if (Array.isArray(data.response?.items)) list = data.response.items;
  else if (Array.isArray(data.result)) list = data.result;
  else if (Array.isArray(data.items)) list = data.items;

  return list.map((row) => normalizeEmailCampaignRecipient(row));
};

/** Unwrap nested shapes from campaign/stats responses. */
export const extractEmailCampaignStatsPayload = (res) => {
  if (!res || typeof res !== 'object') return null;

  const nested =
    res.response ??
    res.data ??
    res.result ??
    res.stats ??
    null;

  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    if (nested.stats && typeof nested.stats === 'object' && !Array.isArray(nested.stats)) {
      return nested.stats;
    }
    if (nested.campaign && typeof nested.campaign === 'object' && !Array.isArray(nested.campaign)) {
      return { ...nested.campaign, ...nested };
    }
    return nested;
  }

  if (
    res.campaignId != null ||
    res.campaign_id != null ||
    res.sentCount != null ||
    res.totalRecipients != null
  ) {
    return res;
  }

  return null;
};

export const normalizeEmailCampaignStats = (raw) => {
  if (!raw || typeof raw !== 'object') {
    return {
      campaignId: null,
      campaignName: '',
      status: '',
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      openedCount: 0,
      clickedCount: 0,
      openRate: 0,
      clickRate: 0,
    };
  }

  const n = (v) => {
    const num = Number(v);
    return Number.isFinite(num) ? num : 0;
  };

  return {
    ...raw,
    campaignId: getEmailCampaignId(raw),
    campaignName: getEmailCampaignName(raw),
    status: String(raw.status ?? raw.campaignStatus ?? '').trim(),
    totalRecipients: n(
      raw.totalRecipients ?? raw.total_recipients ?? raw.recipientCount,
    ),
    sentCount: n(raw.sentCount ?? raw.sent_count ?? raw.sent),
    failedCount: n(raw.failedCount ?? raw.failed_count ?? raw.failed),
    openedCount: n(raw.openedCount ?? raw.opened_count ?? raw.opened ?? raw.openCount),
    clickedCount: n(raw.clickedCount ?? raw.clicked_count ?? raw.clicked),
    openRate: n(raw.openRate ?? raw.open_rate),
    clickRate: n(raw.clickRate ?? raw.click_rate),
  };
};

export const hasEmailCampaignStatsIdentity = (stats) =>
  Boolean(
    stats &&
      (stats.campaignId != null ||
        (stats.campaignName && stats.campaignName !== 'Untitled') ||
        stats.status),
  );

export default {
  listEmailCampaigns,
  getEmailCampaign,
  getEmailCampaignRecipients,
  getEmailCampaignStats,
  cancelEmailCampaign,
  deleteEmailCampaign,
  coerceEmailCampaignId,
  extractEmailCampaignPayload,
  extractEmailCampaignStatsPayload,
  normalizeEmailCampaignList,
  normalizeEmailCampaignRecord,
  normalizeEmailCampaignRecipient,
  normalizeEmailCampaignRecipients,
  normalizeEmailCampaignStats,
  hasEmailCampaignStatsIdentity,
  getEmailCampaignId,
  getEmailCampaignName,
};
