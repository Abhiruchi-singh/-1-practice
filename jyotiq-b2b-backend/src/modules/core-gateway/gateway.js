/** Core -> Grovit gateway: verifies request-bound Core tokens and gates modules by plan. */
const crypto = require('crypto');
const oidc = require('../core-sso/core-sso.oidc');
const { marketingAccountRow, refuse } = require('../core-sso/core-sso.contacts');
const entitlements = require('../entitlement/entitlement.service');

const invalid = () => refuse(401, 'invalid_token', 'Signed token does not match request.');

function bearer(req) {
  const match = /^Bearer\s+(\S+)$/i.exec(String(req.headers?.authorization || ''));
  if (!match) throw invalid();
  return match[1];
}

async function authenticate(req, feature, path) {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(bearer(req), 'gateway');
  const raw = Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.alloc(0);
  // Fail closed: a parsed body without captured raw bytes cannot be verified.
  if (!Buffer.isBuffer(req.rawBody)) {
    const parsed = req.body;
    if ((typeof parsed === 'string' && parsed.length) || (parsed && typeof parsed === 'object' && Object.keys(parsed).length)) throw invalid();
  }
  const digest = crypto.createHash('sha256').update(raw).digest('hex');
  if (claims.feature !== feature || claims.path !== path || claims.method !== String(req.method || '').toUpperCase()) throw invalid();
  // A body must be signed; a signed hash must match even when the body is empty.
  if ((raw.length && !claims.body_sha256) || (claims.body_sha256 && claims.body_sha256 !== digest)) throw invalid();
  if (!claims.business_id) throw refuse(400, 'invalid_request', 'Token names no Business.');
  const actor = claims.actor;
  if (!actor || !actor.member_id || !actor.role) throw refuse(400, 'invalid_request', 'Token names no actor.');
  // Tenant comes only from the signed Business, never from the request.
  const account = await marketingAccountRow(String(claims.business_id));
  // The legacy marketing ids (pk_user_id, us_code) key the WhatsApp campaign tables; they stay server-side.
  return {
    businessId: String(claims.business_id), tenantId: account.tenantId, actor,
    marketingUserId: account.pkUserId, marketingCode: account.usCode,
  };
}

async function requireModule(ctx, module) {
  const effective = await entitlements.getEffectiveEntitlements(ctx.tenantId);
  const enabled = effective.entitlements.some(row => row.accessType === 'MODULE' && row.accessCode === module && row.isEnabled);
  if (!enabled) throw refuse(403, 'not_in_plan', 'This feature is not available in the current plan.');
}

const REASONS = new Set(['not_in_plan', 'not_provisioned']);

function normalize(error) {
  const status = Number(error?.statusCode ?? error?.status);
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    let reason = 'invalid_request';
    if (status === 404) reason = 'not_found';
    else if (status === 401) reason = 'invalid_token';
    else if (REASONS.has(error.syncReason)) reason = error.syncReason;
    return { status, error: reason, message: error.message || 'Request refused.' };
  }
  console.error('core-gateway: request failed', error?.message);
  return { status: 500, error: 'failed', message: 'Request failed.' };
}

module.exports = { authenticate, requireModule, normalize };
