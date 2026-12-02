import { getEmailUserId } from './emailService.js';
import { getEmailLogsApiBase } from '../config/apiEndpoints.js';

/** Email delivery logs API (lowercase path per backend). */
export const EMAIL_LOGS_API_BASE = getEmailLogsApiBase();

const postEmailLogs = async (path, payload = {}) => {
  const userid = getEmailUserId();
  if (!userid) {
    throw new Error('Marketing user ID not available. Please sign in again.');
  }

  const url = `${EMAIL_LOGS_API_BASE}${path}`;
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
      `Email logs request failed (${response.status})`;
    throw new Error(message);
  }

  if (data?.responseCode && data.responseCode !== '00') {
    throw new Error(data.responseMessage || 'Email logs request failed');
  }

  return data;
};

/** @see POST /api/email/logs — response: { responseCode, responseMessage, response: Log[] } */
export const listEmailLogs = async ({ limit = 50, offset = 0 } = {}) =>
  postEmailLogs('/logs', { limit, offset });

/**
 * Fetch delivery logs for a specific recipient email address.
 * @see POST /api/email/logs/byEmail
 * @param {Object} args
 * @param {string} args.email       Recipient email to look up
 * @param {number} [args.limit=50]
 * @param {number} [args.offset=0]
 * @param {boolean} [args.includeCampaigns=true]  Include campaign-sent emails
 * @param {string} [args.status]                 Optional status filter (e.g. 'sent')
 * @returns {Promise<Object>} { transactional, campaigns, userFound, responseCode, responseMessage }
 */
export const fetchEmailLogsByEmail = async ({
  email,
  limit = 50,
  offset = 0,
  includeCampaigns = true,
  status,
} = {}) => {
  if (!email) throw new Error('Recipient email is required');
  const payload = { email, limit, offset, includeCampaigns };
  if (status) payload.status = status;
  const data = await postEmailLogs('/logs/byEmail', payload);
  return parseEmailLogsByEmailResponse(data);
};

/** Normalize a single transactional/campaign log row from /logs/byEmail. */
export const normalizeEmailLogByEmailRecord = (raw, source = 'transactional') => {
  if (!raw || typeof raw !== 'object') return raw;
  const statusRaw = String(raw.status ?? raw.STATUS ?? '').trim();
  return {
    ...raw,
    id: raw.id ?? null,
    source: raw.source || source,
    templateId: raw.template_id ?? raw.templateId ?? null,
    templateName: raw.template_name ?? raw.templateName ?? null,
    campaignId: raw.campaign_id ?? raw.campaignId ?? null,
    campaignName: raw.campaign_name ?? raw.campaignName ?? null,
    email: String(raw.recipient_email ?? raw.email ?? '').trim(),
    name: String(raw.recipient_name ?? raw.name ?? '').trim(),
    subject: String(raw.subject ?? raw.SUBJECT ?? '').trim(),
    status: statusRaw.toLowerCase(),
    statusRaw,
    error: raw.error_message ? String(raw.error_message).trim() : '',
    sentAt: raw.sent_at ?? raw.sentAt ?? null,
    openedAt: raw.opened_at ?? raw.openedAt ?? null,
    openCount: raw.open_count ?? raw.openCount ?? 0,
    clickedAt: raw.clicked_at ?? raw.clickedAt ?? null,
    clickCount: raw.click_count ?? raw.clickCount ?? 0,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  };
};

/** Parse the /logs/byEmail response into normalized transactional + campaign arrays. */
export const parseEmailLogsByEmailResponse = (data) => {
  const resp = data?.response ?? {};
  const transactional = Array.isArray(resp.transactional)
    ? resp.transactional.map((r) => normalizeEmailLogByEmailRecord(r, 'transactional'))
    : [];
  const campaigns = Array.isArray(resp.campaigns)
    ? resp.campaigns.map((r) => normalizeEmailLogByEmailRecord(r, 'campaign'))
    : [];
  return {
    transactional,
    campaigns,
    all: [...transactional, ...campaigns],
    userFound: Boolean(resp.userFound),
    responseCode: data?.responseCode ?? null,
    responseMessage: data?.responseMessage ?? null,
  };
};

/**
 * API log shape:
 * { id, template_id, recipient_email, recipient_name, SUBJECT, STATUS, error_message, sent_at }
 */
export const normalizeEmailLogRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const statusRaw = String(raw.STATUS ?? raw.status ?? '').trim();
  const errorMessage = raw.error_message ?? raw.errorMessage ?? raw.error ?? null;

  return {
    ...raw,
    id: raw.id ?? null,
    templateId: raw.template_id ?? raw.templateId ?? null,
    email: String(raw.recipient_email ?? raw.email ?? '').trim(),
    name: String(raw.recipient_name ?? raw.name ?? '').trim(),
    subject: String(raw.SUBJECT ?? raw.subject ?? '').trim(),
    status: statusRaw.toLowerCase(),
    statusRaw,
    error: errorMessage ? String(errorMessage).trim() : '',
    sentAt: raw.sent_at ?? raw.sentAt ?? null,
  };
};

export const normalizeEmailLogList = (data) => {
  let list = [];
  if (!data) list = [];
  else if (Array.isArray(data.response)) list = data.response;
  else if (Array.isArray(data)) list = data;
  else if (Array.isArray(data.data)) list = data.data;
  else if (Array.isArray(data.logs)) list = data.logs;
  else if (Array.isArray(data.response?.data)) list = data.response.data;
  else if (Array.isArray(data.result)) list = data.result;

  return list.map((row) => normalizeEmailLogRecord(row));
};

export const parseEmailLogsResponse = (data) => ({
  logs: normalizeEmailLogList(data),
  responseCode: data?.responseCode ?? null,
  responseMessage: data?.responseMessage ?? null,
});

export default {
  listEmailLogs,
  fetchEmailLogsByEmail,
  normalizeEmailLogList,
  normalizeEmailLogRecord,
  normalizeEmailLogByEmailRecord,
  parseEmailLogsResponse,
  parseEmailLogsByEmailResponse,
};
