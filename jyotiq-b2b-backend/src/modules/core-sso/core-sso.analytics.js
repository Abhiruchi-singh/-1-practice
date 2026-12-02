/**
 * Read-only campaign analytics for Core (shown in the Finance panel / invXpert).
 *
 *   GET /api/auth/core/analytics/overview?from=YYYY-MM-DD&to=YYYY-MM-DD   totals per channel
 *   GET /api/auth/core/analytics/daily?from=&to=&channel=                 per-day series
 *   GET /api/auth/core/analytics/campaigns                                campaign list
 *   GET /api/auth/core/analytics/campaigns/:id                            one campaign's funnel
 *
 * Authenticated by a short-lived JWT Core signs (purpose "analytics", business_id claim), the
 * same way as the contact sync. The marketing account is looked up from the Core Business here,
 * so Core never sends a marketing id and cannot ask for another business's numbers. Reuses the
 * services behind Grovit's own analytics pages; nothing here writes.
 */
const CampaignServices = require('../marketing/services/Campaign/campaignServices');
const CommonAnalyticsService = require('../marketing/services/Analytics/commonAnalyticsService');
const oidc = require('./core-sso.oidc');
const { marketingAccountRow, refuse } = require('./core-sso.contacts');
const analyticsRepository = require('./core-sso.analytics.repository');

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;
const CHANNELS = new Set(['WHATSAPP', 'SMS', 'EMAIL']);

const account = async (token) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'analytics');
  const coreBusinessId = claims.business_id ? String(claims.business_id) : '';
  if (!coreBusinessId) throw refuse(400, 'invalid_request', 'Token names no Business.');
  return marketingAccountRow(coreBusinessId);
};

const dateRange = (from, to) => {
  if (!DATE.test(String(from || '')) || !DATE.test(String(to || ''))) {
    throw refuse(400, 'invalid_request', 'from and to must be YYYY-MM-DD.');
  }
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || start > end
      || new Date(start).toISOString().slice(0, 10) !== from || new Date(end).toISOString().slice(0, 10) !== to) {
    throw refuse(400, 'invalid_request', 'Invalid date range.');
  }
  if ((end - start) / 86400000 > MAX_RANGE_DAYS) throw refuse(400, 'invalid_request', `At most ${MAX_RANGE_DAYS} days.`);
  return { fromDate: from, toDate: to };
};

const overview = async (token, query) => {
  const acc = await account(token);
  const { fromDate, toDate } = dateRange(query.from, query.to);
  const data = await CampaignServices.getChannelAnalyticsOverview(acc.usCode, fromDate, toDate);
  if (!data) throw refuse(404, 'not_found', 'Marketing account not found.');
  const { user, ...rest } = data; // internal marketing ids stay in Grovit
  return rest;
};

const daily = async (token, query) => {
  const acc = await account(token);
  const { fromDate, toDate } = dateRange(query.from, query.to);
  const filters = { userid: acc.usCode, fromDate, toDate: `${toDate} 23:59:59`, granularity: 'DAY' };
  if (query.channel) {
    const channel = String(query.channel).trim().toUpperCase();
    if (!CHANNELS.has(channel)) throw refuse(400, 'invalid_request', 'channel must be WHATSAPP, SMS or EMAIL.');
    filters.channel = channel;
  }
  for (const [key, target] of [['campaign_id', 'campaignId'], ['contact_id', 'contactId']]) {
    if (query[key] !== undefined) {
      if (!/^\d+$/.test(String(query[key])) || !Number.isSafeInteger(Number(query[key])) || Number(query[key]) < 1) {
        throw refuse(400, 'invalid_request', `${key} must be a positive integer.`);
      }
      filters[target] = Number(query[key]);
    }
  }
  if (query.template_id !== undefined) {
    if (typeof query.template_id !== 'string' || !query.template_id.trim() || query.template_id.length > 255) {
      throw refuse(400, 'invalid_request', 'template_id must be 1–255 characters.');
    }
    filters.templateId = query.template_id.trim();
  }
  if (filters.campaignId && filters.templateId) throw refuse(400, 'invalid_request', 'Choose a campaign or a template, not both.');
  if ((filters.campaignId || filters.templateId) && !filters.channel) {
    throw refuse(400, 'invalid_request', 'channel is required for a campaign or template filter.');
  }
  if (!await analyticsRepository.ownsFilters(acc.pkUserId, filters)) throw refuse(404, 'not_found', 'Filter not found.');
  const data = await CommonAnalyticsService.getCommonAnalytics(filters);
  if (!data || data.notFound) throw refuse(404, 'not_found', 'Marketing account not found.');
  const { user, userid, ...rest } = data;
  return rest;
};

const filterOptions = async (token, query) => {
  const acc = await account(token);
  const kind = query.kind;
  if (!['campaign', 'template', 'contact'].includes(kind)) throw refuse(400, 'invalid_request', 'Invalid filter kind.');
  const channel = query.channel ? String(query.channel).trim().toUpperCase() : null;
  if (channel && !CHANNELS.has(channel)) throw refuse(400, 'invalid_request', 'Invalid channel.');
  const search = query.search === undefined ? '' : query.search;
  if (typeof search !== 'string' || search.length > 100) throw refuse(400, 'invalid_request', 'Search must be at most 100 characters.');
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw refuse(400, 'invalid_request', 'Invalid page or limit (maximum 50).');
  }
  return analyticsRepository.filterOptions(acc.pkUserId, { kind, channel, search: search.trim(), page, limit });
};

const pick = (row, keys) => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null) return row[key];
  return null;
};

const campaigns = async (token) => {
  const acc = await account(token);
  const rows = await CampaignServices.getCampaignsV1(acc.usCode);
  return (rows || []).map((row) => ({
    id: pick(row, ['id', 'campaign_id', 'pk_campaign_id']),
    name: pick(row, ['campaign_name', 'campaignName', 'name']),
    channel: pick(row, ['channel', 'campaign_type']),
    status: pick(row, ['status', 'campaign_status']),
    created_at: pick(row, ['indate', 'created_at', 'createdAt', 'create_date']),
    scheduled_at: pick(row, ['schedule_date', 'scheduled_at', 'scheduleDate'])
  }));
};

const campaign = async (token, id) => {
  const acc = await account(token);
  const campaignId = Number(id);
  if (!Number.isSafeInteger(campaignId) || campaignId <= 0) throw refuse(400, 'invalid_request', 'Invalid campaign id.');
  const data = await CampaignServices.getCampaignFunnelAnalytics(campaignId);
  // Same answer for "missing" and "someone else's", so ids cannot be probed.
  if (!data || !data.campaign || Number(data.campaign.userId) !== Number(acc.pkUserId)) {
    throw refuse(404, 'not_found', 'Campaign not found.');
  }
  const { userId, ...campaignInfo } = data.campaign;
  return { ...data, campaign: campaignInfo };
};

module.exports = { overview, daily, campaigns, campaign, filterOptions, dateRange };
