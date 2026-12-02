import { getAuthItem } from '../utils/authSessionStorage.js';
import { extractEmailVariables } from '../components/Email/emailUtils.jsx';
import { getEmailApiBase } from '../config/apiEndpoints.js';

export const EMAIL_API_BASE = getEmailApiBase();

const getEmailConfig = () => {
  try {
    const userStr = getAuthItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return { userid: user.prmoto_id || null };
    }
  } catch (e) {
    console.error('Email Service: failed to parse user from session', e);
  }
  return { userid: null };
};

export const getEmailUserId = () => getEmailConfig().userid;

const postEmail = async (path, payload = {}) => {
  const { userid } = getEmailConfig();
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
      `Email request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
};

const assertEmailApiSuccess = (data, fallbackMessage) => {
  if (data?.responseCode != null && String(data.responseCode) !== '00') {
    throw new Error(data.responseMessage || fallbackMessage);
  }
  return data;
};

/** Unwrap nested shapes from template/get responses. */
export const extractEmailTemplatePayload = (res) => {
  if (!res || typeof res !== 'object') return res;
  if (Array.isArray(res)) return res[0] ?? res;

  const nested =
    res.template ??
    res.Template ??
    (res.data && typeof res.data === 'object' && !Array.isArray(res.data)
      ? res.data.template ?? res.data.Template ?? res.data
      : null) ??
    (res.response && typeof res.response === 'object' && !Array.isArray(res.response)
      ? res.response.template ?? res.response.Template ?? res.response
      : null);

  if (nested && typeof nested === 'object') return nested;
  return res;
};

export const getTemplateId = (template) =>
  template?.templateId ?? template?.id ?? template?.template_id ?? null;

export const getTemplateName = (template) =>
  template?.templateName ?? template?.name ?? template?.template_name ?? 'Untitled';

/** Normalize a single template row from list/create API (handles SUBJECT, VARIABLES, etc.). */
export const normalizeEmailTemplateRecord = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;

  const subject = String(raw.subject ?? raw.SUBJECT ?? raw.Subject ?? '').trim();
  const bodyHtml = String(raw.bodyHtml ?? raw.body_html ?? raw.BODY_HTML ?? raw.body ?? '').trim();

  const variablesRaw = raw.variables ?? raw.VARIABLES ?? raw.Variable ?? [];
  let variables = [];
  if (Array.isArray(variablesRaw)) {
    variables = variablesRaw.map((v) => String(v).trim()).filter(Boolean);
  } else if (typeof variablesRaw === 'string' && variablesRaw.trim()) {
    try {
      const parsed = JSON.parse(variablesRaw);
      if (Array.isArray(parsed)) variables = parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      variables = variablesRaw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }

  if (!variables.length) {
    variables = extractEmailVariables(subject, bodyHtml);
  }

  const examplesRaw = raw.examples ?? raw.EXAMPLES ?? [];
  const examples = Array.isArray(examplesRaw)
    ? examplesRaw.map((v) => String(v ?? ''))
    : [];

  return {
    ...raw,
    id: raw.id ?? raw.templateId ?? raw.template_id,
    templateId: raw.templateId ?? raw.id ?? raw.template_id,
    templateName: getTemplateName(raw),
    template_name: raw.template_name ?? raw.templateName,
    subject,
    SUBJECT: subject,
    bodyHtml,
    variables,
    VARIABLES: variables,
    examples,
  };
};

/** Normalize list API payloads into an array of templates. */
export const normalizeEmailTemplateList = (data) => {
  let list = [];
  if (!data) list = [];
  else if (Array.isArray(data)) list = data;
  else if (Array.isArray(data.data)) list = data.data;
  else if (Array.isArray(data.templates)) list = data.templates;
  else if (Array.isArray(data.response)) list = data.response;
  else if (Array.isArray(data.response?.data)) list = data.response.data;
  else if (Array.isArray(data.result)) list = data.result;

  return list.map((row) => normalizeEmailTemplateRecord(row));
};

/** Variable names declared on a template (API list + subject/body fallback). */
export const getTemplateVariables = (template) => {
  if (!template) return [];
  const fromApi = template.variables ?? template.VARIABLES;
  if (Array.isArray(fromApi) && fromApi.length > 0) {
    return fromApi.map((v) => String(v).trim()).filter(Boolean);
  }
  return extractEmailVariables(
    template.subject ?? template.SUBJECT,
    template.bodyHtml ?? template.body_html,
  );
};

export const getTemplateSubject = (template) =>
  String(template?.subject ?? template?.SUBJECT ?? '').trim();

export const createEmailTemplate = async ({
  templateName,
  subject,
  bodyHtml,
  variables,
  examples,
}) => {
  const data = await postEmail('/template/create', {
    templateName,
    subject,
    bodyHtml,
    variables,
    examples,
  });
  return assertEmailApiSuccess(data, 'Failed to create email template');
};

// Backend returns 01 "No templates found" for empty accounts — a normal empty
// state, not an error — so list stays lenient (normalize yields []).
export const listEmailTemplates = async () => postEmail('/template/list', {});

/** @see POST /api/Email/template/get */
export const getEmailTemplate = async (templateId) => {
  const data = await postEmail('/template/get', { templateId });
  assertEmailApiSuccess(data, 'Failed to load email template');
  return normalizeEmailTemplateRecord(extractEmailTemplatePayload(data));
};

/** @see POST /api/Email/template/update */
export const updateEmailTemplate = async ({
  templateId,
  templateName,
  subject,
  bodyHtml,
  variables,
  examples,
}) => {
  const data = await postEmail('/template/update', {
    templateId,
    templateName,
    subject,
    bodyHtml,
    variables,
    examples,
  });
  assertEmailApiSuccess(data, 'Failed to update email template');
  return data;
};

export const deleteEmailTemplate = async (templateId) => {
  const data = await postEmail('/template/delete', { templateId });
  return assertEmailApiSuccess(data, 'Failed to delete email template');
};

export const sendEmailWithTemplate = async ({
  templateId,
  toEmail,
  toName,
  variables,
}) => {
  const data = await postEmail('/send/template', {
    templateId,
    toEmail,
    toName,
    variables,
  });
  return assertEmailApiSuccess(data, 'Failed to send email');
};

/**
 * Send a free-form (non-template) email directly.
 * @see POST /api/Email/send/raw
 * @param {Object} args
 * @param {string} args.toEmail  Recipient email address
 * @param {string} [args.toName] Optional recipient display name
 * @param {string} args.subject  Email subject line
 * @param {string} args.bodyHtml Email body as HTML
 * @returns {Promise<Object>} API response
 */
export const sendRawEmail = async ({ toEmail, toName, subject, bodyHtml }) => {
  const data = await postEmail('/send/raw', {
    toEmail,
    toName,
    subject,
    bodyHtml,
  });
  return assertEmailApiSuccess(data, 'Failed to send email');
};

/**
 * Create an email campaign (instant or scheduled).
 * @see POST /api/Email/campaign/create
 */
export const createEmailCampaign = async ({
  campaignName,
  templateId,
  scheduleType,
  scheduledAt,
  variables,
  recipients,
}) => {
  const payload = {
    campaignName,
    templateId,
    scheduleType,
    variables: variables || {},
    recipients,
  };
  if (scheduleType === 'scheduled' && scheduledAt) {
    payload.scheduledAt = scheduledAt;
  }
  const data = await postEmail('/campaign/create', payload);
  return assertEmailApiSuccess(data, 'Failed to create email campaign');
};

export default {
  createEmailTemplate,
  listEmailTemplates,
  getEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  sendEmailWithTemplate,
  sendRawEmail,
  createEmailCampaign,
  getEmailUserId,
  normalizeEmailTemplateList,
  normalizeEmailTemplateRecord,
  extractEmailTemplatePayload,
  getTemplateVariables,
  getTemplateSubject,
  getTemplateId,
  getTemplateName,
};
