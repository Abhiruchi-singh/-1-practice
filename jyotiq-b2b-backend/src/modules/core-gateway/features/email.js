/**
 * Core gateway: EMAIL_MARKETING feature. Thin adapters over Grovit's SMTP email marketing services
 * (sender config, templates, campaigns with funnel and per-recipient logs, one-off send log, history),
 * plus creating campaigns for a recipient list Core resolved from its consented clients, and test sends.
 *
 * Email tables are keyed by the tenant's legacy marketing account (ctx.marketingCode), which the gateway
 * resolves from the signed Business; nothing in the request can name another account. The SMTP password
 * is write-only: it is never returned to Core and never logged. Rows are mapped to a stable snake_case
 * shape so internal ids (user ids, us_code) never leave Grovit.
 */
const EmailServices = require('../../marketing/services/Email/emailServices');
const EmailCampaignServices = require('../../marketing/services/Email/emailCampaignServices');

const bad = message => ({ message, status: 400 });
const notFound = message => ({ message, status: 404 });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;
const MAX_RECIPIENTS = 5000;
const SCHEDULE_GRACE_MS = 2 * 60 * 1000;

// ── helpers ──────────────────────────────────────────────────────────────
function positiveId(value, name) {
  const n = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isSafeInteger(n) || n <= 0) throw bad(`${name} must be a positive integer.`);
  return n;
}

function boundedInt(value, name, fallback, max) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw bad(`${name} must be between 1 and ${max}.`);
  return n;
}

function requiredText(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw bad(`${name} is required (at most ${max} characters).`);
  return value.trim();
}

function optionalText(value, name, max) {
  if (value === undefined || value === null || value === '') return null;
  const text = String(value).trim();
  if (text.length > max) throw bad(`${name} is at most ${max} characters.`);
  return text || null;
}

function emailAddress(value, name) {
  const s = String(value ?? '').trim();
  if (!EMAIL.test(s) || s.length > 320) throw bad(`${name} must be a valid email address.`);
  return s;
}

function boolFlag(value, name) {
  if (value === undefined || value === null) throw bad(`${name} is required (true or false).`);
  if (value === true || value === 1 || value === '1' || value === 'true') return true;
  if (value === false || value === 0 || value === '0' || value === 'false') return false;
  throw bad(`${name} must be true or false.`);
}

/** A plain { key: string } map, the shape the campaign/template services store. */
function variablesMap(value, name) {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) throw bad(`${name} must be an object of string values.`);
  const keys = Object.keys(value);
  if (keys.length > 50) throw bad(`${name} has too many keys (at most 50).`);
  const out = {};
  for (const key of keys) {
    const v = value[key];
    if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') throw bad(`${name}.${key} must be a string.`);
    out[key] = String(v).slice(0, 1000);
  }
  return out;
}

const pick = (row, keys) => {
  for (const key of keys) if (row && row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
  return null;
};
const num = (row, keys) => {
  const v = pick(row, keys);
  return v === null || Number.isNaN(Number(v)) ? null : Number(v);
};

/** Stored procedures answer {status: 'SUCCESS', message} on success; a refusal is surfaced as a 400, never a 409. */
function spOk(result, fallback) {
  const status = pick(result, ['status']);
  if (status !== null && String(status).toUpperCase() !== 'SUCCESS') throw bad(pick(result, ['message']) || fallback);
}

// ── row mappers (SP columns vary; take snake_case or camelCase) ─────────
const toSender = cfg => {
  if (!cfg) {
    return { configured: false, host: null, port: null, username: null, from_name: null, from_email: null, use_ssl: null, active: null };
  }
  const active = pick(cfg, ['is_active', 'active', 'isActive']);
  return {
    configured: true,
    host: pick(cfg, ['smtp_host', 'host', 'smtpHost']),
    port: num(cfg, ['smtp_port', 'port', 'smtpPort']),
    username: pick(cfg, ['smtp_user', 'username', 'smtpUser', 'user']),
    from_name: pick(cfg, ['smtp_from_name', 'from_name', 'fromName']),
    from_email: pick(cfg, ['smtp_from_email', 'from_email', 'fromEmail']),
    use_ssl: Boolean(pick(cfg, ['use_ssl', 'useSsl', 'ssl']) ?? false),
    active: active === null ? null : Boolean(active),
  };
};

function variableList(raw) {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (_) {
      return [];
    }
  }
  return [];
}

const toTemplate = row => ({
  id: num(row, ['id', 'template_id', 'templateId', 'pk_template_id']),
  name: pick(row, ['template_name', 'templateName', 'name']),
  subject: pick(row, ['subject', 'template_subject']),
  body_html: pick(row, ['body_html', 'bodyHtml', 'body', 'html']),
  variables: variableList(pick(row, ['variables', 'vars'])),
  created_at: pick(row, ['created_at', 'createdAt', 'indate']),
  updated_at: pick(row, ['updated_at', 'updatedAt']),
});

const toCampaign = row => ({
  id: num(row, ['id', 'campaign_id', 'campaignId', 'pk_campaign_id']),
  name: pick(row, ['campaign_name', 'campaignName', 'name']),
  status: pick(row, ['status', 'campaign_status']),
  template_id: num(row, ['template_id', 'templateId']),
  template_name: pick(row, ['template_name', 'templateName']),
  schedule_type: pick(row, ['schedule_type', 'scheduleType']),
  scheduled_at: pick(row, ['scheduled_at', 'scheduledAt', 'schedule_date']),
  created_at: pick(row, ['created_at', 'createdAt', 'indate']),
  started_at: pick(row, ['started_at', 'startedAt']),
  completed_at: pick(row, ['completed_at', 'completedAt']),
  total_recipients: num(row, ['total_recipients', 'totalRecipients', 'recipient_count']),
  sent: num(row, ['sent', 'sent_count', 'sentCount']),
  failed: num(row, ['failed', 'failed_count', 'failedCount']),
  opened: num(row, ['opened', 'opened_count', 'openedCount', 'read', 'read_count']),
  clicked: num(row, ['clicked', 'clicked_count', 'clickedCount', 'click_count']),
});

const toRecipient = row => ({
  id: num(row, ['id', 'recipient_id', 'recipientId', 'pk_recipient_id']),
  email: pick(row, ['email', 'recipient_email', 'recipientEmail']),
  name: pick(row, ['name', 'recipient_name', 'recipientName']),
  status: pick(row, ['status', 'recipient_status']),
  error: pick(row, ['error_message', 'errorMessage', 'error']),
  sent_at: pick(row, ['sent_at', 'sentAt']),
  opened_at: pick(row, ['opened_at', 'openedAt', 'read_at']),
  open_count: num(row, ['open_count', 'openCount', 'opens']),
  clicked_at: pick(row, ['clicked_at', 'clickedAt']),
  click_count: num(row, ['click_count', 'clickCount', 'clicks']),
});

const toLog = row => ({
  id: num(row, ['id', 'log_id', 'logId', 'pk_log_id']),
  template_id: num(row, ['template_id', 'templateId']),
  template_name: pick(row, ['template_name', 'templateName']),
  email: pick(row, ['recipient_email', 'recipientEmail', 'email']),
  name: pick(row, ['recipient_name', 'recipientName', 'name']),
  subject: pick(row, ['subject']),
  status: pick(row, ['status']),
  error: pick(row, ['error_message', 'errorMessage', 'error']),
  sent_at: pick(row, ['sent_at', 'sentAt', 'created_at', 'indate']),
});

const toHistoryRow = row => ({
  source: pick(row, ['source']) === 'campaign' ? 'campaign' : 'test',
  id: num(row, ['id', 'log_id', 'recipient_id']),
  campaign_id: num(row, ['campaign_id', 'campaignId']),
  campaign_name: pick(row, ['campaign_name', 'campaignName']),
  template_name: pick(row, ['template_name', 'templateName']),
  subject: pick(row, ['subject']),
  status: pick(row, ['status']),
  error: pick(row, ['error_message', 'errorMessage', 'error']),
  sent_at: pick(row, ['sent_at', 'sentAt']),
  opened_at: pick(row, ['opened_at', 'openedAt', 'read_at']),
  clicked_at: pick(row, ['clicked_at', 'clickedAt']),
});

/** The template/campaign must belong to this tenant's marketing account: 404 otherwise (missing and foreign look the same). */
async function ownedTemplate(ctx, id, name = 'templateId') {
  const templateId = positiveId(id, name);
  const row = await EmailServices.getTemplate(templateId, ctx.marketingCode);
  if (!row) throw notFound('Template not found.');
  return { templateId, row };
}

async function ownedCampaign(ctx, req) {
  const campaignId = positiveId(req.params.campaignId, 'campaignId');
  const row = await EmailCampaignServices.getCampaign(campaignId, ctx.marketingCode);
  if (!row) throw notFound('Campaign not found.');
  return { campaignId, row };
}

/** Unique {{variable}} names from subject + body, in first-seen order. */
function extractVariables(subject, body) {
  const seen = new Set();
  for (const m of `${subject}\n${body}`.matchAll(PLACEHOLDER)) seen.add(m[1].trim());
  return [...seen];
}

// ── sender ───────────────────────────────────────────────────────────────
async function getSender(ctx) {
  return toSender(await EmailServices.getSmtpConfig(ctx.marketingCode));
}

async function saveSender(ctx, req) {
  const body = req.body || {};
  const host = requiredText(body.host, 'host', 255);
  const port = positiveId(body.port, 'port');
  if (port > 65535) throw bad('port must be between 1 and 65535.');
  const username = requiredText(body.username, 'username', 255);
  const fromEmail = emailAddress(body.from_email, 'from_email');
  const fromName = optionalText(body.from_name, 'from_name', 100);
  const useSsl = boolFlag(body.use_ssl, 'use_ssl');

  const existing = await EmailServices.getSmtpConfig(ctx.marketingCode);
  let password = body.password;
  if (password === undefined || password === null || password === '') {
    if (!existing || !existing.smtp_password) throw bad('password is required to set up the sending email.');
    password = existing.smtp_password;
  } else {
    password = String(password);
    if (password.length > 500) throw bad('password is at most 500 characters.');
  }

  const result = await EmailServices.saveSmtpConfig(ctx.marketingCode, host, port, username, password, fromName, fromEmail, useSsl);
  spOk(result, 'The sending email was not saved.');
  const saved = await EmailServices.getSmtpConfig(ctx.marketingCode);
  return toSender(saved || {
    smtp_host: host, smtp_port: port, smtp_user: username,
    smtp_from_name: fromName, smtp_from_email: fromEmail, use_ssl: useSsl, is_active: 1,
  });
}

// ── templates ────────────────────────────────────────────────────────────
function templateInput(body) {
  const name = requiredText(body?.name, 'name', 120);
  const subject = requiredText(body?.subject, 'subject', 250);
  const bodyHtml = requiredText(body?.body_html, 'body_html', 200000);
  return { name, subject, bodyHtml, variables: extractVariables(subject, bodyHtml) };
}

async function createTemplate(ctx, req) {
  const { name, subject, bodyHtml, variables } = templateInput(req.body);
  const created = await EmailServices.createTemplate(ctx.marketingCode, name, subject, bodyHtml, variables);
  spOk(created, 'Template was not created.');
  const id = num(created, ['template_id', 'id', 'templateId']);
  if (id) {
    const row = await EmailServices.getTemplate(id, ctx.marketingCode);
    if (row) return toTemplate(row);
  }
  return toTemplate({ ...created, id });
}

async function updateTemplate(ctx, req) {
  const { templateId } = await ownedTemplate(ctx, req.params.templateId);
  const { name, subject, bodyHtml, variables } = templateInput(req.body);
  const updated = await EmailServices.updateTemplate(templateId, ctx.marketingCode, name, subject, bodyHtml, variables);
  spOk(updated, 'Template was not updated.');
  const row = await EmailServices.getTemplate(templateId, ctx.marketingCode);
  return toTemplate(row || { id: templateId, template_name: name, subject, body_html: bodyHtml, variables });
}

// ── campaigns ────────────────────────────────────────────────────────────
/**
 * Send now, or once at send_at: the two modes Grovit's own wizard offers. send_at is India wall-clock
 * 'YYYY-MM-DD HH:mm'; Grovit's service stores it as 'YYYY-MM-DDTHH:mm:00' like the Grovit UI sends it.
 */
function schedule(body) {
  const mode = body?.schedule?.mode;
  if (mode === 'now') return { type: 'instant', at: null };
  if (mode === 'scheduled') {
    const sendAt = body.schedule.send_at;
    if (!LOCAL_TIME.test(sendAt || '')) throw bad('schedule.send_at is required as YYYY-MM-DD HH:mm (India time).');
    const [date, time] = sendAt.split(' ');
    const epoch = Date.parse(`${date}T${time}:00+05:30`);
    if (Number.isNaN(epoch)) throw bad('schedule.send_at is not a valid date/time.');
    if (epoch < Date.now() - SCHEDULE_GRACE_MS) throw bad('schedule.send_at must not be more than 2 minutes in the past.');
    return { type: 'scheduled', at: `${date}T${time}:00` };
  }
  throw bad('schedule.mode must be "now" or "scheduled".');
}

function recipients(value) {
  if (!Array.isArray(value) || !value.length) throw bad('recipients must list at least one recipient.');
  if (value.length > MAX_RECIPIENTS) throw bad(`At most ${MAX_RECIPIENTS} recipients per campaign.`);
  const seen = new Map();
  for (const r of value) {
    const address = emailAddress(r?.email, 'recipient email');
    const key = address.toLowerCase();
    if (seen.has(key)) continue;
    seen.set(key, { email: address, name: optionalText(r?.name, 'recipient name', 200), variables: variablesMap(r?.variables, 'recipient variables') });
  }
  return [...seen.values()];
}

async function createCampaign(ctx, req) {
  const body = req.body || {};
  const name = requiredText(body.name, 'name', 120);
  const templateId = positiveId(body.template_id, 'template_id');
  const template = await EmailServices.getTemplate(templateId, ctx.marketingCode);
  if (!template) throw notFound('Template not found.');
  const when = schedule(body);
  const variables = variablesMap(body.variables, 'variables');
  const members = recipients(body.recipients);

  const created = await EmailCampaignServices.createCampaign(ctx.marketingCode, name, templateId, when.type, when.at, variables);
  if (!created || String(pick(created, ['status']) || '').toUpperCase() !== 'SUCCESS') {
    throw bad(pick(created, ['message']) || 'Campaign was not created.');
  }
  const campaignId = num(created, ['campaign_id', 'campaignId', 'id']);
  if (!campaignId) throw bad('Campaign was not created.');

  const added = await EmailCampaignServices.addRecipientsBulk(campaignId, ctx.marketingCode, members);
  const count = Array.isArray(added) ? added.length : members.length;

  if (when.type === 'instant') {
    // Fire and forget like Grovit's own campaign/create: the response must not wait on SMTP.
    EmailCampaignServices.executeCampaign(campaignId, ctx.marketingCode)
      .catch(err => console.error(`[core-gateway] email campaign ${campaignId} execution failed:`, err.message));
    return { id: campaignId, name, status: 'running', recipients: count, scheduled_at: null };
  }
  await EmailCampaignServices.updateStatus(campaignId, ctx.marketingCode, 'queued');
  return { id: campaignId, name, status: 'queued', recipients: count, scheduled_at: when.at };
}

async function testSend(ctx, req) {
  const body = req.body || {};
  const { templateId } = await ownedTemplate(ctx, body.template_id, 'template_id');
  const address = emailAddress(body.to?.email, 'to.email');
  const name = optionalText(body.to?.name, 'to.name', 200);
  const variables = variablesMap(body.variables, 'variables');
  const sent = await EmailServices.executeTemplate(ctx.marketingCode, templateId, address, name, variables);
  if (!sent || sent.success !== true) throw bad(sent?.error || 'The test email was not sent.');
  return { status: 'sent', message_id: sent.messageId ?? null };
}

const time = row => Date.parse(pick(row, ['sent_at', 'sentAt', 'created_at']) || '') || 0;

// ── routes ───────────────────────────────────────────────────────────────
const routes = [
  ['GET', '/sender', getSender],
  ['PUT', '/sender', saveSender],
  ['GET', '/templates', async ctx => (await EmailServices.listTemplates(ctx.marketingCode) || []).map(toTemplate)],
  ['POST', '/templates', createTemplate],
  ['GET', '/templates/:templateId', async (ctx, req) => toTemplate((await ownedTemplate(ctx, req.params.templateId)).row)],
  ['PUT', '/templates/:templateId', updateTemplate],
  ['DELETE', '/templates/:templateId', async (ctx, req) => {
    const { templateId } = await ownedTemplate(ctx, req.params.templateId);
    spOk(await EmailServices.deleteTemplate(templateId, ctx.marketingCode), 'Template was not deleted.');
    return { id: templateId, deleted: true };
  }],
  ['POST', '/test', testSend],
  ['GET', '/campaigns', async (ctx, req) => {
    const page = boundedInt(req.query?.page, 'page', 1, 10000);
    const limit = boundedInt(req.query?.limit, 'limit', 20, 100);
    const rows = await EmailCampaignServices.listCampaigns(ctx.marketingCode, limit, (page - 1) * limit);
    return { results: (rows || []).map(toCampaign), page, has_more: (rows || []).length === limit };
  }],
  ['POST', '/campaigns', createCampaign],
  ['GET', '/campaigns/:campaignId/recipients', async (ctx, req) => {
    const { campaignId } = await ownedCampaign(ctx, req);
    const page = boundedInt(req.query?.page, 'page', 1, 10000);
    const limit = boundedInt(req.query?.limit, 'limit', 50, 100);
    const rows = await EmailCampaignServices.getCampaignRecipients(campaignId, ctx.marketingCode, limit, (page - 1) * limit);
    return { results: (rows || []).map(toRecipient), page, has_more: (rows || []).length === limit };
  }],
  ['POST', '/campaigns/:campaignId/cancel', async (ctx, req) => {
    const { campaignId } = await ownedCampaign(ctx, req);
    const result = await EmailCampaignServices.cancelCampaign(campaignId, ctx.marketingCode);
    spOk(result, 'Campaign was not cancelled.');
    return { id: campaignId, status: 'cancelled' };
  }],
  ['GET', '/campaigns/:campaignId', async (ctx, req) => {
    const { campaignId, row } = await ownedCampaign(ctx, req);
    const analytics = await EmailCampaignServices.getCampaignAnalytics(campaignId, ctx.marketingCode);
    const c = analytics?.counts || {};
    return {
      campaign: toCampaign(row),
      counts: {
        submitted: num(c, ['submitted']) ?? 0,
        pending: num(c, ['pending']) ?? 0,
        sent: num(c, ['sent']) ?? 0,
        failed: num(c, ['failed']) ?? 0,
        opened: num(c, ['opened', 'read']) ?? 0,
        clicked: num(c, ['clicked']) ?? 0,
      },
    };
  }],
  ['DELETE', '/campaigns/:campaignId', async (ctx, req) => {
    const { campaignId } = await ownedCampaign(ctx, req);
    const result = await EmailCampaignServices.deleteCampaign(campaignId, ctx.marketingCode);
    spOk(result, 'Only draft or queued campaigns can be deleted.');
    return { id: campaignId, deleted: true };
  }],
  ['GET', '/logs', async (ctx, req) => {
    const page = boundedInt(req.query?.page, 'page', 1, 10000);
    const limit = boundedInt(req.query?.limit, 'limit', 50, 100);
    const rows = await EmailServices.getSendLogs(ctx.marketingCode, limit, (page - 1) * limit);
    return { results: (rows || []).map(toLog), page, has_more: (rows || []).length === limit };
  }],
  ['GET', '/history', async (ctx, req) => {
    const q = req.query || {};
    const address = emailAddress(q.email, 'email');
    const page = boundedInt(q.page, 'page', 1, 10000);
    const limit = boundedInt(q.limit, 'limit', 50, 100);
    const offset = (page - 1) * limit;
    // The service pages each source separately, so ask it for the first offset+limit rows of each source
    // (its max limit is 500), merge them newest-first and slice the page out of the merged list ourselves.
    if (offset + limit > 500) throw bad('History pages at most the first 500 emails.');
    const res = await EmailServices.getEmailsByRecipient(ctx.marketingCode, address, { limit: offset + limit, offset: 0 });
    const merged = [...(res?.transactional || []), ...(res?.campaigns || [])].sort((a, b) => time(b) - time(a));
    const totals = res?.totals || { transactional: 0, campaigns: 0, all: 0 };
    const all = Number(totals.all || 0);
    return {
      results: merged.slice(offset, offset + limit).map(toHistoryRow),
      totals: {
        transactional: Number(totals.transactional || 0),
        campaigns: Number(totals.campaigns || 0),
        all,
      },
      page,
      has_more: offset + limit < all,
    };
  }],
];

module.exports = { module: 'EMAIL_MARKETING', routes };
