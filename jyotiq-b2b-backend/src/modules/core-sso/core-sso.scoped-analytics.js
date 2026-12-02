/** Read-only Finance reports. Core signs the exact, authorized Client UUID scope. */
const crypto = require('crypto');
const pool = require('../../config/db');
const oidc = require('./core-sso.oidc');
const { marketingAccountRow, refuse } = require('./core-sso.contacts');
const { dateRange } = require('./core-sso.analytics');
const common = require('../marketing/services/Analytics/commonAnalyticsService');
const entitlements = require('../entitlement/entitlement.service');
const analyticsRepository = require('./core-sso.analytics.repository');

const MODULES = { whatsapp: 'WHATSAPP_MARKETING', sms: 'SMS_MARKETING', email: 'EMAIL_MARKETING' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function capabilitiesFor(businessId) {
  const account = await marketingAccountRow(businessId);
  // The same subscription snapshots/add-ons/overrides the existing Grovit UI uses.
  // This read never purchases a plan, starts a trial, or changes quota counters.
  let effective;
  try { effective = await entitlements.getEffectiveEntitlements(account.tenantId); }
  catch (error) {
    if (error.statusCode !== 404) throw error;
    return { available: false, reason: 'plan_unavailable', channels: {}, allowance: null };
  }
  const enabled = code => effective.entitlements.some(row => row.accessType === 'MODULE' && row.accessCode === code && row.isEnabled);
  return {
    available: enabled('ADVANCE_ANALYTICS'),
    reason: enabled('ADVANCE_ANALYTICS') ? '' : 'not_in_plan',
    channels: Object.fromEntries(Object.entries(MODULES).map(([key, code]) => [key, { enabled: enabled(code) }])),
    // Existing entity counters are not a verified cross-channel message allowance.
    allowance: null,
  };
}

async function capabilities(token) {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'analytics');
  if (!claims.business_id) throw refuse(400, 'invalid_request', 'Token names no Business.');
  return capabilitiesFor(String(claims.business_id));
}

async function scopedReport(token, rawBody, body) {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'analytics_scoped');
  const digest = crypto.createHash('sha256').update(rawBody || Buffer.alloc(0)).digest('hex');
  if (!claims.body_sha256 || claims.body_sha256 !== digest || !body || body.business_id !== claims.business_id) {
    throw refuse(401, 'invalid_token', 'Signed scope does not match request.');
  }
  const { fromDate, toDate } = dateRange(body.date_from, body.date_to);
  if (!Array.isArray(body.scopes) || !body.scopes.length || body.scopes.length > 20) throw refuse(400, 'invalid_request', 'One to twenty scopes required.');
  const ids = [...new Set(body.scopes.flatMap(scope => {
    if (typeof scope.id !== 'string' || scope.id.length > 100 || !Array.isArray(scope.client_ids) || scope.client_ids.some(id => !UUID.test(id))) {
      throw refuse(400, 'invalid_request', 'Invalid Client scope.');
    }
    return scope.client_ids;
  }))];
  if (ids.length > 5000) throw refuse(400, 'scope_too_large', 'At most 5000 Clients per report.');
  if (body.channel && !Object.keys(MODULES).includes(String(body.channel).toLowerCase())) throw refuse(400, 'invalid_request', 'Invalid channel.');
  const access = await capabilitiesFor(body.business_id);
  if (!access.available) throw refuse(403, access.reason, 'Analytics is not available in the current plan.');
  const acc = await marketingAccountRow(body.business_id);
  const filters = {};
  if (body.campaign_id !== undefined) {
    if (!Number.isSafeInteger(body.campaign_id) || body.campaign_id < 1) throw refuse(400, 'invalid_request', 'Invalid campaign.');
    filters.campaignId = body.campaign_id;
  }
  if (body.template_id !== undefined) {
    if (typeof body.template_id !== 'string' || !body.template_id.trim() || body.template_id.length > 255) throw refuse(400, 'invalid_request', 'Invalid template.');
    filters.templateId = body.template_id;
  }
  if (filters.campaignId || filters.templateId) {
    if (!body.channel || (filters.campaignId && filters.templateId)) throw refuse(400, 'invalid_request', 'Choose one channel-qualified campaign or template.');
    filters.channel = String(body.channel).toUpperCase();
    if (!await analyticsRepository.ownsFilters(acc.pkUserId, filters)) throw refuse(404, 'not_found', 'Filter not found.');
  }
  const [links] = ids.length ? await pool.query(
    `SELECT l.core_client_id, l.contact_id FROM core_contact_links l
      JOIN aks_user_contacts c ON c.pk_contact_id = l.contact_id AND c.fk_user_id = ?
      WHERE l.core_business_id = ? AND l.status <> 'DELETED'
        AND l.core_client_id IN (${ids.map(() => '?').join(',')})
        AND NOT EXISTS (SELECT 1 FROM aks_user_contacts other
          WHERE other.fk_user_id = c.fk_user_id AND other.pk_contact_id <> c.pk_contact_id
          AND ((c.contact_email IS NOT NULL AND c.contact_email <> '' AND LOWER(other.contact_email) = LOWER(c.contact_email))
            OR (c.contact_number IS NOT NULL AND c.contact_number <> '' AND
              (CONCAT(IFNULL(other.country_code, ''), other.contact_number) = CONCAT(IFNULL(c.country_code, ''), c.contact_number)
               OR REPLACE(other.contact_number, '+', '') = REPLACE(c.contact_number, '+', '')))))`,
    [acc.pkUserId, body.business_id, ...ids]
  ) : [[]];
  const byClient = new Map(links.map(row => [row.core_client_id, Number(row.contact_id)]));
  const requestedChannel = body.channel ? String(body.channel).toLowerCase() : null;
  const channels = Object.keys(MODULES).filter(ch => (!requestedChannel || ch === requestedChannel) && access.channels[ch].enabled);
  const results = [];
  // Scopes are already bounded by the Core page size. No campaign-wide counters enter a scoped result.
  for (const scope of body.scopes) {
    const contactIds = [...new Set(scope.client_ids.map(id => byClient.get(id)).filter(Boolean))];
    const reports = await Promise.all(channels.map(channel => common.getCommonAnalytics({
      userid: acc.usCode, fromDate, toDate: `${toDate} 23:59:59`, channel: channel.toUpperCase(), contactIds, ...filters,
    })));
    for (const report of reports) {
      // Campaign account metadata may contain full audience/cost fields. Only expose
      // identifiers already evidenced by this authorized recipient subset.
      if (report?.campaignDetail) report.campaignDetail = report.overall?.totalCampaigns ? {
        campaignName: report.campaignDetail.campaignName, templateId: report.campaignDetail.templateId,
        campaignStart: report.campaignDetail.campaignStart,
      } : null;
      if (report?.templateDetail) report.templateDetail = report.overall?.totalCampaigns ? {
        templateId: report.templateDetail.templateId, campaignsRun: report.overall.totalCampaigns,
      } : null;
    }
    const channelReports = Object.fromEntries(channels.map((ch, i) => [ch, reports[i]]));
    results.push({ id: scope.id, reports: channelReports, linked_clients: contactIds.length,
      total_clients: scope.client_ids.length, unlinked_clients: scope.client_ids.filter(id => !byClient.has(id)) });
  }
  return { period: { fromDate, toDate }, results };
}

module.exports = { capabilities, scopedReport };
