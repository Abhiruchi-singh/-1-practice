import { getAuthItem } from '../utils/authSessionStorage.js';
import { getSmsApiBase } from '../config/apiEndpoints.js';

export const SMS_API_BASE = getSmsApiBase();

const getSmsConfig = () => {
  try {
    const userStr = getAuthItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return {
        token: user.prmoto_access_token || null,
        userid: user.prmoto_id || null,
      };
    }
  } catch (e) {
    console.error('SMS Service: failed to parse user from session', e);
  }
  return { token: null, userid: null };
};

export const getSmsUserId = () => getSmsConfig().userid;

const getSmsHeaders = () => {
  const { token } = getSmsConfig();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
};

const postSms = async (path, payload = {}, { treatEmptyAsSuccess = false } = {}) => {
  const { userid } = getSmsConfig();
  if (!userid) {
    throw new Error('Marketing user ID not available. Please sign in again.');
  }

  const url = `${SMS_API_BASE}${path}`;
  const body = { userid, ...payload };

  const response = await fetch(url, {
    method: 'POST',
    headers: getSmsHeaders(),
    body: JSON.stringify(body),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const emptyListPayload = () => ({
    responseCode: '00',
    responseMessage: data?.responseMessage || 'OK',
    response: [],
  });

  // List endpoints often return a non-00 code (or empty body) when there are no rows.
  const isEmptyListFailure = (payload) => {
    if (!payload || typeof payload !== 'object') return false;
    if (Array.isArray(payload.response) && payload.response.length === 0) return true;
    if (Array.isArray(payload.data) && payload.data.length === 0) return true;
    const msg = String(payload.responseMessage || payload.message || '').toLowerCase();
    return /no (template|data|record|result|campaign|log)|not found|empty/.test(msg);
  };

  if (!response.ok) {
    if (treatEmptyAsSuccess && isEmptyListFailure(data)) {
      return emptyListPayload();
    }
    const message =
      data?.message ||
      data?.responseMessage ||
      data?.error ||
      `SMS request failed (${response.status})`;
    throw new Error(message);
  }

  if (data?.responseCode != null && String(data.responseCode) !== '00') {
    if (treatEmptyAsSuccess && isEmptyListFailure(data)) {
      return emptyListPayload();
    }
    throw new Error(data.responseMessage || 'SMS request failed');
  }

  return data;
};

const unwrapList = (data, keys = []) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.response)) return data.response;
  if (Array.isArray(data.data)) return data.data;
  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key];
  }
  if (Array.isArray(data.response?.data)) return data.response.data;
  if (Array.isArray(data.result)) return data.result;
  return [];
};

const unwrapObject = (data, keys = []) => {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data[0] ?? data;
  if (data.response && typeof data.response === 'object' && !Array.isArray(data.response)) {
    return data.response;
  }
  for (const key of keys) {
    if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) {
      return data[key];
    }
  }
  return data;
};

export const getSmsTemplateId = (row) =>
  row?.templateId ?? row?.template_id ?? row?.id ?? null;

export const getSmsTemplateName = (row) =>
  String(row?.templateName ?? row?.template_name ?? row?.name ?? 'Untitled').trim();

export const normalizeSmsTemplateRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const id = getSmsTemplateId(raw);
  const variablesRaw = raw.variables ?? raw.VARIABLES ?? [];
  let variables = [];
  if (Array.isArray(variablesRaw)) {
    variables = variablesRaw.map((v) => String(v).trim()).filter(Boolean);
  } else if (typeof variablesRaw === 'string' && variablesRaw.trim()) {
    try {
      const parsed = JSON.parse(variablesRaw);
      if (Array.isArray(parsed)) variables = parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      variables = variablesRaw.split(',').map((v) => v.trim()).filter(Boolean);
    }
  }

  return {
    ...raw,
    id,
    templateId: id,
    templateName: getSmsTemplateName(raw),
    template_name: raw.template_name ?? getSmsTemplateName(raw),
    dltTemplateId: raw.dltTemplateId ?? raw.dlt_template_id ?? '',
    message: String(raw.message ?? '').trim(),
    messageType: raw.messageType ?? raw.message_type ?? '',
    variables,
    status: raw.status ?? null,
    createdAt: raw.createdAt ?? raw.created_at ?? null,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? null,
  };
};

export const normalizeSmsTemplateList = (data) =>
  unwrapList(data, ['templates']).map((row) => normalizeSmsTemplateRecord(row));

export const getSmsCampaignId = (row) =>
  row?.campaignId ?? row?.campaign_id ?? row?.id ?? null;

export const getSmsCampaignName = (row) =>
  String(row?.campaignName ?? row?.campaign_name ?? row?.name ?? 'Untitled').trim();

export const normalizeSmsCampaignRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const id = getSmsCampaignId(raw);
  return {
    ...raw,
    id,
    campaignId: id,
    campaignName: getSmsCampaignName(raw),
    templateId: raw.templateId ?? raw.template_id ?? null,
    templateName: raw.templateName ?? raw.template_name ?? '',
    scheduleType: raw.scheduleType ?? raw.schedule_type ?? null,
    scheduledAt: raw.scheduledAt ?? raw.scheduled_at ?? null,
    status: String(raw.status ?? 'Unknown').trim(),
    totalRecipients: raw.totalRecipients ?? raw.total_recipients ?? 0,
    sentCount: raw.sentCount ?? raw.sent_count ?? 0,
    failedCount: raw.failedCount ?? raw.failed_count ?? 0,
    createdAt: raw.createdAt ?? raw.created_at ?? null,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? null,
    dltTemplateId: raw.dltTemplateId ?? raw.dlt_template_id ?? '',
    message: raw.message ?? '',
    messageType: raw.messageType ?? raw.message_type ?? '',
    templateVariables: raw.templateVariables ?? raw.template_variables ?? [],
  };
};

export const normalizeSmsCampaignList = (data) =>
  unwrapList(data, ['campaigns']).map((row) => normalizeSmsCampaignRecord(row));

export const extractSmsCampaignPayload = (data) =>
  unwrapObject(data, ['campaign', 'Campaign']);

export const normalizeSmsCampaignRecipients = (data) =>
  unwrapList(data, ['recipients']).map((row) => ({
    ...row,
    contactName: row.contactName ?? row.contact_name ?? '',
    contactNumber: row.contactNumber ?? row.contact_number ?? '',
    status: row.status ?? '',
    errorMessage: row.errorMessage ?? row.error_message ?? '',
    sentAt: row.sentAt ?? row.sent_at ?? null,
  }));

/** @see POST /api/Sms/template/list */
export const listSmsTemplates = async () =>
  postSms('/template/list', {}, { treatEmptyAsSuccess: true });

/** @see POST /api/Sms/template/bulk-import */
export const bulkImportSmsTemplates = async (templates) =>
  postSms('/template/bulk-import', { templates });

/** @see POST /api/Sms/template/delete */
export const deleteSmsTemplate = async (templateId) =>
  postSms('/template/delete', { templateId });

/** Variable names declared on a template (API list + message body fallback). */
export const getSmsTemplateVariables = (template) => {
  const fromApi = template?.variables ?? template?.VARIABLES;
  if (Array.isArray(fromApi) && fromApi.length > 0) {
    return fromApi.map((v) => String(v).trim()).filter(Boolean);
  }

  const message = String(template?.message ?? '');
  const found = new Set();
  for (const match of message.matchAll(/\{#([^#]+)#\}/g)) {
    if (match[1]?.trim()) found.add(match[1].trim());
  }
  for (const match of message.matchAll(/\{\{([^}]+)\}\}/g)) {
    if (match[1]?.trim()) found.add(match[1].trim());
  }
  return [...found];
};

/** @see POST /api/Sms/send/template */
export const sendSmsWithTemplate = async ({
  templateId,
  contactNumber,
  contactName,
  variables = {},
}) =>
  postSms('/send/template', {
    templateId,
    contactNumber: String(contactNumber).replace(/\D/g, ''),
    contactName,
    variables,
  });

/** @see POST /api/Sms/campaign/create */
export const createSmsCampaign = async ({
  campaignName,
  templateId,
  scheduleType,
  scheduledAt,
  contacts,
}) => {
  const payload = {
    campaignName,
    templateId,
    scheduleType,
    contacts,
  };
  if (scheduleType === 'scheduled' && scheduledAt) {
    payload.scheduledAt = scheduledAt;
  }
  return postSms('/campaign/create', payload);
};

/** @see POST /api/Sms/campaign/list */
export const listSmsCampaigns = async ({ limit = 20, offset = 0 } = {}) =>
  postSms('/campaign/list', { limit, offset }, { treatEmptyAsSuccess: true });

/** @see POST /api/Sms/campaign/get */
export const getSmsCampaign = async (campaignId) => postSms('/campaign/get', { campaignId });

/** @see POST /api/Sms/campaign/recipients */
export const getSmsCampaignRecipients = async ({
  campaignId,
  limit = 100,
  offset = 0,
} = {}) => postSms('/campaign/recipients', { campaignId, limit, offset }, { treatEmptyAsSuccess: true });

/**
 * API log shape:
 * { id, userid, campaign_id, template_id, contact_number, contact_name,
 *   dlt_template_id, message, message_type, status, error_message, created_at }
 */
export const normalizeSmsLogRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const statusRaw = String(raw.status ?? raw.STATUS ?? '').trim();
  const errorMessage = raw.error_message ?? raw.errorMessage ?? raw.error ?? null;

  return {
    ...raw,
    id: raw.id ?? null,
    campaignId: raw.campaign_id ?? raw.campaignId ?? null,
    templateId: raw.template_id ?? raw.templateId ?? null,
    contactNumber: String(raw.contact_number ?? raw.contactNumber ?? '').trim(),
    contactName: String(raw.contact_name ?? raw.contactName ?? '').trim(),
    dltTemplateId: raw.dlt_template_id ?? raw.dltTemplateId ?? '',
    message: String(raw.message ?? '').trim(),
    messageType: raw.message_type ?? raw.messageType ?? '',
    status: statusRaw.toLowerCase(),
    statusRaw,
    error: errorMessage ? String(errorMessage).trim() : '',
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  };
};

export const normalizeSmsLogList = (data) =>
  unwrapList(data, ['logs']).map((row) => normalizeSmsLogRecord(row));

export const parseSmsLogsResponse = (data) => ({
  logs: normalizeSmsLogList(data),
  responseCode: data?.responseCode ?? null,
  responseMessage: data?.responseMessage ?? null,
});

/** @see POST /api/Sms/logs */
export const listSmsLogs = async ({ limit = 50, offset = 0 } = {}) =>
  postSms('/logs', { limit, offset }, { treatEmptyAsSuccess: true });

export default {
  listSmsTemplates,
  bulkImportSmsTemplates,
  deleteSmsTemplate,
  sendSmsWithTemplate,
  createSmsCampaign,
  listSmsCampaigns,
  getSmsCampaign,
  getSmsCampaignRecipients,
  listSmsLogs,
  normalizeSmsLogList,
  normalizeSmsLogRecord,
  parseSmsLogsResponse,
  getSmsUserId,
  normalizeSmsTemplateList,
  normalizeSmsTemplateRecord,
  normalizeSmsCampaignList,
  normalizeSmsCampaignRecord,
  extractSmsCampaignPayload,
  normalizeSmsCampaignRecipients,
  getSmsTemplateId,
  getSmsTemplateName,
  getSmsCampaignId,
  getSmsCampaignName,
  getSmsTemplateVariables,
};
