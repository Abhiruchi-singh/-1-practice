/**
 * Core gateway: WHATSAPP_MARKETING feature. Thin adapters over Grovit's WhatsApp marketing services
 * (templates, template library, campaigns with funnel and per-message logs, sender health), plus creating text
 * templates, creating campaigns for a recipient list Core resolved from its consented clients, and test sends.
 *
 * Campaign tables are keyed by the tenant's legacy marketing account (ctx.marketingCode / ctx.marketingUserId),
 * which the gateway resolves from the signed Business; nothing in the request can name another account.
 * Rows are mapped to a stable snake_case shape so internal ids (user ids, us_code, tokens) never leave Grovit.
 */
const db = require('../../marketing/config/db');
const whatsappApi = require('../../marketing/services/Whatsapp/whatsappApi');
const WhatsappServices = require('../../marketing/services/Whatsapp/whatsappServices');
const whatsappUtils = require('../../marketing/utils/whatsappUtils');
const CampaignServices = require('../../marketing/services/Campaign/campaignServices');
const MessagingGovernance = require('../../marketing/services/Campaign/messagingGovernance.service');
const SubscriptionAddonService = require('../../marketing/services/Pricing/subscriptionAddonService');

const bad = message => ({ message, status: 400 });
const notFound = message => ({ message, status: 404 });

const MAX_RANGE_DAYS = 92;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Grovit's own campaign screen sends this placeholder; sp_anlook_change_campaign_status keys on userid + campaign.
const STATUS_SECRET = 'string';
const STATUS_FLAG = { running: 'Y', paused: 'N' };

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

function phoneNumberIdOf(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{5,20}$/.test(value)) throw bad('phone_number_id must be 5-20 digits.');
  return value;
}

function dateRange(query) {
  const { date_from: from, date_to: to } = query || {};
  if (!DATE.test(from || '') || !DATE.test(to || '') || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to))) {
    throw bad('date_from and date_to are required as YYYY-MM-DD.');
  }
  const days = (Date.parse(to) - Date.parse(from)) / 86400000;
  if (days < 0) throw bad('date_to must not be before date_from.');
  if (days > MAX_RANGE_DAYS) throw bad(`At most ${MAX_RANGE_DAYS} days.`);
  return { from, to };
}

/**
 * Core reads a Grovit 403 as "not in plan" and a 409 as "account not ready". WhatsApp service refusals that mean
 * something else (number not connected, contact opted out, Meta's daily limit, a template not on this account) are
 * passed on as 400 with their own message, so the advisor sees the real reason.
 */
async function wa(call) {
  try {
    return await call();
  } catch (error) {
    const status = Number(error?.statusCode ?? error?.status);
    if ([403, 409, 429].includes(status)) throw bad(error.message || 'WhatsApp refused the request.');
    throw error;
  }
}

const pick = (row, keys) => {
  for (const key of keys) if (row && row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
  return null;
};
const num = (row, keys) => {
  const v = pick(row, keys);
  return v === null || Number.isNaN(Number(v)) ? null : Number(v);
};

const toCampaign = (row, skipped = 0) => ({
  id: num(row, ['id', 'campaign_id', 'pk_campaign_id']),
  name: pick(row, ['campaign_name', 'campaignName', 'name']),
  channel: pick(row, ['channel', 'campaign_type']),
  status: pick(row, ['status', 'campaign_status']),
  template_id: pick(row, ['template_id', 'templateId']),
  template_name: pick(row, ['template_name', 'templateName']),
  start_at: pick(row, ['campaign_start', 'start_date', 'schedule_date', 'scheduled_at']),
  end_at: pick(row, ['campaign_end', 'end_date']),
  created_at: pick(row, ['indate', 'created_at', 'createdAt', 'create_date']),
  skipped,
});

const toMessage = row => ({
  id: pick(row, ['id', 'pk_log_id', 'log_id']),
  message_id: pick(row, ['message_id', 'messageId', 'wamid']),
  phone: pick(row, ['contact', 'phone', 'mobile', 'contact_number']),
  contact_name: pick(row, ['contact_name', 'name', 'contactName']),
  template_name: pick(row, ['template_name', 'templateName']),
  campaign_id: num(row, ['campaign_id', 'fk_campaign_id', 'campaignId']),
  campaign_name: pick(row, ['campaign_name', 'campaignName']),
  status: pick(row, ['status', 'state', 'message_status']),
  category: pick(row, ['message_category', 'category']),
  error_code: pick(row, ['error_code', 'errorCode']),
  error: pick(row, ['error', 'error_message', 'errorMessage']),
  sent_at: pick(row, ['indate', 'timestamp', 'created_at', 'sent_at']),
});

const toRecipient = row => ({
  id: num(row, ['id', 'pk_contact_id', 'contact_id']),
  name: pick(row, ['contact_name', 'name', 'first_name']),
  phone: pick(row, ['contact_number', 'contact', 'mobile', 'phone']),
  country_code: pick(row, ['country_code', 'countryCode']),
  status: pick(row, ['status', 'message_status', 'state']),
  opt_in: pick(row, ['opt_in', 'optIn']),
  updated_at: pick(row, ['updated_at', 'indate', 'timestamp']),
});

const toLibraryTemplate = row => ({
  id: num(row, ['id', 'pk_id', 'pk_library_id', 'template_id']),
  name: pick(row, ['template_name', 'templateName', 'name']),
  body: pick(row, ['template_body', 'templateBody', 'body']),
  image_url: pick(row, ['template_image', 'templateImage', 'image']),
  type: pick(row, ['template_type', 'templateType', 'type']),
  language: pick(row, ['language', 'lang']),
  category: pick(row, ['category']),
});

/** The campaign must belong to this tenant's marketing account: 404 otherwise (missing and foreign look the same). */
async function ownedCampaign(ctx, req) {
  const campaignId = positiveId(req.params.campaignId, 'campaignId');
  const ownership = await CampaignServices.verifyCampaignOwnership(campaignId, ctx.marketingCode);
  if (!ownership.exists || !ownership.authorized) throw notFound('Campaign not found.');
  return campaignId;
}

async function senders(ctx) {
  const [rows] = await db.query(
    'SELECT phone_no_id, phone_no, status FROM aks_whatsapp_credentials WHERE fk_user_id = ? AND phone_no_id IS NOT NULL ORDER BY phone_no_id',
    [ctx.marketingUserId]
  );
  return (rows || []).map(r => ({ phone_number_id: String(r.phone_no_id), phone_number: r.phone_no ? String(r.phone_no) : null, status: r.status ?? null }));
}

/** The sender to use: the one asked for (must be the tenant's, checked by whatsappApi) or the tenant's first number. */
async function sender(ctx, query) {
  const asked = phoneNumberIdOf(query?.phone_number_id);
  if (asked) return asked;
  const [first] = await senders(ctx);
  if (!first) throw bad('No WhatsApp number is connected for this business.');
  return first.phone_number_id;
}


// ── create flows: templates, campaigns, test send ───────────────────────
const MAX_MEMBERS = 5000;
const LANGUAGE = /^[a-z]{2,3}(?:_[A-Z]{2})?$/;
const TEMPLATE_NAME = /^[a-z0-9_]{1,512}$/;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const PLACEHOLDER = /\{\{\s*(\d+)\s*\}\}/g;

const slots = text => new Set([...String(text || '').matchAll(PLACEHOLDER)].map(m => m[1])).size;

function textList(value, name, max = 10) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > max || !value.every(v => typeof v === 'string' && v.trim() && v.length <= 1024)) {
    throw bad(`${name} must be a list of at most ${max} non-empty texts.`);
  }
  return value.map(v => v.trim());
}

function requiredText(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw bad(`${name} is required (at most ${max} characters).`);
  return value.trim();
}

/** Count real billing usage the same way Grovit's own screens do; never blocks the request. */
function trackUsage(ctx, service) {
  SubscriptionAddonService.incrementUsage(ctx.marketingCode, service, 1)
    .catch(err => console.error(`[core-gateway] ${service} incrementUsage failed:`, err.message));
  SubscriptionAddonService.checkServiceAccess(ctx.marketingCode, service, 1)
    .then(result => {
      if (result.status === 'EXCEEDED') {
        SubscriptionAddonService.autoRecordOverage(ctx.marketingCode, service, 1)
          .catch(err => console.error(`[core-gateway] ${service} autoRecordOverage failed:`, err.message));
      }
    })
    .catch(err => console.error(`[core-gateway] ${service} checkServiceAccess failed:`, err.message));
}

/**
 * The approved Meta template `name` in `language` on the sender, with how many header and body values it needs.
 * Templates with a media header or a link button that takes a value are refused: neither can be filled here yet.
 */
async function approvedTemplate(ctx, phoneNumberId, name, language) {
  if (!TEMPLATE_NAME.test(name || '')) throw bad('template_name is not a valid template name.');
  if (!LANGUAGE.test(language || '')) throw bad('language must be a language code such as en or en_US.');
  const { templates } = await wa(() => whatsappApi.listTemplates(ctx.tenantId, { phoneNumberId, name }));
  const tpl = (templates || []).find(t => t.name === name && t.language === language);
  if (!tpl) throw notFound('Template not found on this WhatsApp number.');
  if (String(tpl.status).toUpperCase() !== 'APPROVED') throw bad('Template is not approved by Meta yet.');
  const comps = Array.isArray(tpl.components) ? tpl.components : [];
  const of = type => comps.find(c => String(c.type).toUpperCase() === type);
  const header = of('HEADER');
  if (header && header.format && header.format !== 'TEXT') throw bad('Templates with an image, video or document header are not supported here yet.');
  const buttons = of('BUTTONS')?.buttons || [];
  if (buttons.some(b => String(b.type).toUpperCase() === 'URL' && slots(b.url) > 0)) {
    throw bad('Templates with a link button that takes a value are not supported here yet.');
  }
  return { id: String(tpl.id), category: tpl.category || 'MARKETING', headerCount: header ? slots(header.text) : 0, bodyCount: slots(of('BODY')?.text) };
}

function checkParams(tpl, headerParams, bodyParams) {
  if (headerParams.length !== tpl.headerCount) throw bad(`This template needs ${tpl.headerCount} header value(s).`);
  if (bodyParams.length !== tpl.bodyCount) throw bad(`This template needs ${tpl.bodyCount} body value(s).`);
}

/** Now in India as `YYYY-MM-DD HH:mm:ss`, the format Grovit's campaign tables use. */
function nowInIndia(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(date).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour === '24' ? '00' : p.hour}:${p.minute}:${p.second}`;
}

/** Send now, or repeat every `every_days` days from `start_at` to `end_at` (India time): the two modes Grovit's own wizard offers. */
function schedule(body) {
  const mode = body?.schedule?.mode;
  if (mode === 'now') {
    const now = nowInIndia();
    return { startTime: now, endTime: now, interval: 1440, instant: 'Y' };
  }
  if (mode === 'repeat') {
    const { start_at: start, end_at: end, every_days: every } = body.schedule;
    if (!LOCAL_TIME.test(start || '') || !LOCAL_TIME.test(end || '')) throw bad('schedule.start_at and schedule.end_at are required as YYYY-MM-DD HH:mm.');
    if (end <= start) throw bad('schedule.end_at must be after schedule.start_at.');
    const days = Number(every);
    if (!Number.isInteger(days) || days < 1 || days > 90) throw bad('schedule.every_days must be between 1 and 90.');
    return { startTime: `${start}:00`, endTime: `${end}:00`, interval: days * 1440, instant: 'N' };
  }
  throw bad('schedule.mode must be "now" or "repeat".');
}

function members(value) {
  if (!Array.isArray(value) || !value.length) throw bad('members must list at least one recipient.');
  if (value.length > MAX_MEMBERS) throw bad(`At most ${MAX_MEMBERS} recipients per campaign.`);
  const seen = new Map();
  for (const m of value) {
    const mobile = String(m?.mobile ?? '').replace(/\D/g, '');
    if (!/^\d{10,15}$/.test(mobile)) throw bad('Every member needs a mobile number with its country code.');
    const name = typeof m?.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 100) : mobile;
    if (!seen.has(mobile)) seen.set(mobile, { mobile, name });
  }
  return [...seen.values()];
}

async function createCampaign(ctx, req) {
  const body = req.body || {};
  const name = requiredText(body.name, 'name', 80).replace(/\s+/g, '_');
  const phoneNumberId = await sender(ctx, { phone_number_id: body.phone_number_id });
  const headerParams = textList(body.header_params, 'header_params', 1);
  const bodyParams = textList(body.body_params, 'body_params');
  const tpl = await approvedTemplate(ctx, phoneNumberId, body.template_name, body.language);
  checkParams(tpl, headerParams, bodyParams);
  const when = schedule(body);
  const recipients = members(body.members);

  const [result] = await CampaignServices.createCampaignV2(
    ctx.marketingCode, name, when.startTime, when.endTime, when.interval, 'Whatsapp', recipients,
    body.template_name, JSON.stringify(headerParams), JSON.stringify(bodyParams), body.language, tpl.id,
    '2', when.instant, tpl.category, ''
  );
  if (!result || result.Id !== 'Y') throw bad(result?.Message || 'Campaign was not created.');
  const campaignId = Number(result.Extra);

  // Like Grovit's own create: contacts who opted out (opt_in = 0) are never queued.
  const optedOut = await CampaignServices.getOptedOutMobiles(ctx.marketingCode);
  let queued = 0;
  for (const m of recipients) {
    if (optedOut.has(m.mobile)) continue;
    await CampaignServices.insertWhatsappCampaignContacts(ctx.marketingCode, campaignId, m.mobile, m.name, '{}');
    queued += 1;
  }
  trackUsage(ctx, 'campaigns');
  return { id: campaignId, name, recipients: recipients.length, queued, opted_out: recipients.length - queued, instant: when.instant === 'Y' };
}

async function testSend(ctx, req) {
  const body = req.body || {};
  const contact = String(body.contact ?? '').replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(contact)) throw bad('contact must be a mobile number with its country code.');
  const phoneNumberId = await sender(ctx, { phone_number_id: body.phone_number_id });
  const headerParams = textList(body.header_params, 'header_params', 1);
  const bodyParams = textList(body.body_params, 'body_params');
  const tpl = await approvedTemplate(ctx, phoneNumberId, body.template_name, body.language);
  checkParams(tpl, headerParams, bodyParams);
  const sent = await wa(() => whatsappApi.sendTemplate(ctx.tenantId, {
    phoneNumberId, contact, templateName: body.template_name, languageCode: body.language, bodyParams, headerParams,
  }));
  return { status: sent?.status ?? 'accepted', message_id: sent?.messageId ?? null };
}

const BUTTON_TYPES = { QUICK_REPLY: 'QUICK_REPLY', URL: 'URL', PHONE_NUMBER: 'PHONE_NUMBER' };

/** Meta components for a text template; values use Meta's numbered `{{1}}` placeholders. */
function templateComponents(body) {
  const components = [];
  const headerText = typeof body.header_text === 'string' ? body.header_text.trim() : '';
  if (headerText) {
    if (headerText.length > 60) throw bad('header_text is at most 60 characters.');
    const n = slots(headerText);
    if (n > 1) throw bad('header_text can have at most one {{1}} value.');
    const header = { type: 'HEADER', format: 'TEXT', text: headerText };
    if (n) header.example = { header_text: [requiredText(body.header_example, 'header_example', 200)] };
    components.push(header);
  }
  const text = requiredText(body.body, 'body', 1024);
  const n = slots(text);
  const nums = [...text.matchAll(PLACEHOLDER)].map(m => Number(m[1]));
  if (n && (Math.max(...nums) !== n)) throw bad('Body values must be numbered {{1}}, {{2}}, ... without gaps.');
  const bodyComp = { type: 'BODY', text };
  if (n) {
    const examples = textList(body.body_examples, 'body_examples', 20);
    if (examples.length !== n) throw bad(`body_examples needs one sample for each of the ${n} body value(s).`);
    bodyComp.example = { body_text: [examples] };
  }
  components.push(bodyComp);
  const footer = typeof body.footer === 'string' ? body.footer.trim() : '';
  if (footer) {
    if (footer.length > 60 || slots(footer)) throw bad('footer is at most 60 characters and takes no values.');
    components.push({ type: 'FOOTER', text: footer });
  }
  if (body.buttons !== undefined && body.buttons !== null) {
    if (!Array.isArray(body.buttons) || body.buttons.length > 3) throw bad('buttons is a list of at most 3 buttons.');
    const buttons = body.buttons.map(b => {
      const type = BUTTON_TYPES[String(b?.type || '').toUpperCase()];
      if (!type) throw bad('Button type must be QUICK_REPLY, URL or PHONE_NUMBER.');
      const out = { type, text: requiredText(b.text, 'Button text', 25) };
      if (type === 'URL') {
        if (!/^https:\/\/\S+$/.test(b.url || '') || slots(b.url)) throw bad('A link button needs a fixed https:// address.');
        out.url = b.url;
      }
      if (type === 'PHONE_NUMBER') {
        if (!/^\+\d{8,15}$/.test(b.phone_number || '')) throw bad('A call button needs a number like +919800000001.');
        out.phone_number = b.phone_number;
      }
      return out;
    });
    if (buttons.length) components.push({ type: 'BUTTONS', buttons });
  }
  return components;
}

const META_VERSION = process.env.WHATSAPP_API_VERSION || 'v17.0';

/**
 * Submits a template to Meta the way Grovit's own POST /v1.0/createTemplate does: the sender's credentials from
 * `getWhatsappCredentialsV2`, then `whatsappUtils.createWhatsappTemplate`. Meta's refusal is passed on as a 400.
 */
async function submitToMeta(ctx, phoneNumberId, template) {
  const [cred] = await WhatsappServices.getWhatsappCredentialsV2(ctx.marketingCode, phoneNumberId);
  if (!cred || cred.Id !== 'Y' || !cred.business_acc_id || !cred.token) throw bad('This WhatsApp number cannot create templates.');
  let reply;
  try {
    reply = JSON.parse(await whatsappUtils.createWhatsappTemplate(
      `https://graph.facebook.com/${META_VERSION}/${cred.business_acc_id}/message_templates`, cred.token, JSON.stringify(template)));
  } catch (_) {
    throw { message: 'Unable to submit the template to Meta.', status: 502 };
  }
  if (reply?.error) {
    if (reply.error.type === 'NETWORK_ERROR') throw { message: 'Unable to submit the template to Meta.', status: 502 };
    throw bad(reply.error.error_user_msg || reply.error.message || 'Meta refused the template.');
  }
  return { id: reply?.id ? String(reply.id) : null, status: reply?.status || 'PENDING', category: reply?.category || template.category };
}

async function createTemplate(ctx, req) {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!/^[a-z0-9_]{1,512}$/.test(name)) throw bad('name may only use lowercase letters, digits and underscores.');
  const category = String(body.category || '').toUpperCase();
  if (!['MARKETING', 'UTILITY'].includes(category)) throw bad('category must be MARKETING or UTILITY.');
  const language = String(body.language || '');
  if (!LANGUAGE.test(language)) throw bad('language must be a language code such as en or en_US.');
  const components = templateComponents(body);
  const phoneNumberId = await sender(ctx, { phone_number_id: body.phone_number_id });
  const created = await submitToMeta(ctx, phoneNumberId, { name, category, language, components });
  trackUsage(ctx, 'templates');
  return { id: created.id, name, language, status: created.status, category: created.category };
}

// ── routes ───────────────────────────────────────────────────────────────
const routes = [
  ['GET', '/senders', async ctx => senders(ctx)],
  ['GET', '/templates', async (ctx, req) => {
    const q = req.query || {};
    const after = q.after === undefined || q.after === '' ? undefined : String(q.after);
    const { templates, nextCursor } = await wa(async () => whatsappApi.listTemplates(ctx.tenantId, { phoneNumberId: await sender(ctx, q), after }));
    return { results: templates, next_cursor: nextCursor };
  }],
  ['POST', '/templates', createTemplate],
  ['GET', '/library', async ctx => (await WhatsappServices.getLibraryTemplatesV1(ctx.marketingCode) || []).map(toLibraryTemplate)],
  ['GET', '/campaigns', async ctx => {
    const rows = await CampaignServices.getCampaignsV1(ctx.marketingCode);
    let skipped = new Map();
    try {
      skipped = await MessagingGovernance.getSkippedCountsByCampaign(ctx.marketingCode);
    } catch (_) { /* counts are optional; the list still returns */ }
    return (rows || []).map(row => toCampaign(row, skipped.get(String(pick(row, ['id', 'campaign_id', 'pk_campaign_id']))) || 0));
  }],
  ['POST', '/campaigns', createCampaign],
  ['POST', '/campaigns/test', testSend],
  ['GET', '/campaigns/:campaignId', async (ctx, req) => {
    const campaignId = await ownedCampaign(ctx, req);
    const data = await CampaignServices.getCampaignFunnelAnalytics(campaignId, ctx.marketingCode);
    if (!data || data.forbidden) throw notFound('Campaign not found.');
    const { userId, ...campaign } = data.campaign || {};
    return { ...data, campaign };
  }],
  ['GET', '/campaigns/:campaignId/messages', async (ctx, req) => {
    const campaignId = await ownedCampaign(ctx, req);
    const status = req.query?.status === undefined ? '' : String(req.query.status);
    if (status.length > 30) throw bad('status is too long.');
    return (await WhatsappServices.getAllWhatsappLogsV1(ctx.marketingCode, campaignId, status) || []).map(toMessage);
  }],
  ['GET', '/campaigns/:campaignId/recipients', async (ctx, req) => {
    const campaignId = await ownedCampaign(ctx, req);
    const page = boundedInt(req.query?.page, 'page', 1, 10000);
    const limit = boundedInt(req.query?.limit, 'limit', 50, 100);
    const res = await CampaignServices.getCampaignContactsByCampaignId(ctx.marketingCode, campaignId, page, limit);
    return { results: (res?.data || []).map(toRecipient), pagination: res?.metadata?.pagination || null };
  }],
  ['POST', '/campaigns/:campaignId/status', async (ctx, req) => {
    const campaignId = await ownedCampaign(ctx, req);
    const flag = STATUS_FLAG[req.body?.status];
    if (!flag) throw bad('status must be "running" or "paused".');
    const [result] = await CampaignServices.changeCampaignStatus({ userid: ctx.marketingCode, secret: STATUS_SECRET, campaignId, status: flag });
    if (!result || result.Id !== 'Y') throw bad(result?.Message || 'Campaign status was not changed.');
    return { id: campaignId, status: req.body.status };
  }],
  ['GET', '/messages', async (ctx, req) => {
    const q = req.query || {};
    const { from, to } = dateRange(q);
    const page = boundedInt(q.page, 'page', 1, 10000);
    const limit = boundedInt(q.limit, 'limit', 50, 100);
    const rows = await WhatsappServices.getAllWhatsappLogs(ctx.marketingCode, from, to, page, limit);
    return { results: (rows || []).map(toMessage), page, has_more: (rows || []).length >= limit };
  }],
  ['GET', '/messaging-limit', async (ctx, req) => {
    const phoneNumberId = await sender(ctx, req.query);
    const data = await wa(() => whatsappApi.getMessagingLimit(ctx.tenantId, { phoneNumberId }));
    return {
      phone_number_id: data.phoneNumberId,
      daily_limit: data.dailyLimit ?? null,
      effective_daily_limit: data.effectiveDailyLimit ?? null,
      used_recipients: data.usedRecipients ?? 0,
      remaining_allowance: data.remainingAllowance ?? null,
      window_hours: data.windowHours,
      tier: data.rawLimit ?? null,
      is_unlimited: Boolean(data.isUnlimited),
    };
  }],
  ['GET', '/number-status', async (ctx, req) => {
    const phoneNumberId = await sender(ctx, req.query);
    const row = await wa(() => whatsappApi.getNumberStatus(ctx.tenantId, { phoneNumberId }));
    if (!row) return { phone_number_id: phoneNumberId, quality_rating: null, ban_state: null, restriction_type: null, connection_state: null, checked_at: null };
    return {
      phone_number_id: row.phoneNumberId,
      quality_rating: row.quality_rating ?? null,
      ban_state: row.ban_state ?? null,
      restriction_type: row.restriction_type ?? null,
      restriction_expiry: row.restriction_expiry ?? null,
      connection_state: row.connection_state ?? null,
      checked_at: row.last_health_poll_at ?? row.last_event_at ?? null,
    };
  }],
];

module.exports = { module: 'WHATSAPP_MARKETING', routes };
