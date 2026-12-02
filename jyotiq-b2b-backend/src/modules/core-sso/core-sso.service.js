/**
 * "Sign in with Finance / Pandit Sathi": Grovit as an OIDC client of Core's central login.
 *
 * Who this is for: distributors (Business owners) of Finance or Pandit Sathi whose Business
 * has Grovit switched on in Core. Core enforces that (requires_owner + requires_enablement on
 * the `grovit` app), so anyone who reaches the callback with a valid id_token is allowed in.
 * Grovit-only users who signed up on Grovit keep using /auth/register + /auth/login unchanged.
 *
 * Flow:
 *   GET  /api/auth/core/start      -> Core /o/authorize (no page at all if already signed in to Core)
 *   GET  /api/auth/core/callback   -> verify, link/provision the Grovit user, issue a one-time ticket,
 *                                     redirect to <app>/auth/finance/callback?ticket=...
 *   POST /api/auth/core/exchange   -> frontend trades the ticket for the normal login response
 *   POST /api/auth/core/mobile/exchange -> the Grovit app trades Core's one-time token for the same response
 *   POST /api/auth/core/backchannel-logout -> Core signs the person out of everything
 *
 * Normally the Grovit user and business already exist: Core pushes them when the super admin
 * switches Grovit on (core-sso.provisioning.js). Creating them here at first sign-in is only
 * the fallback for a push that never arrived.
 */
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const authRepository = require('../auth/auth.repository');
const authService = require('../auth/auth.service');
const accounts = require('./core-sso.accounts');
const oidc = require('./core-sso.oidc');
const repo = require('./core-sso.repository');

const STATE_COOKIE = 'grovit_core_sso';
const STATE_AUDIENCE = 'grovit-core-sso-state';
const DEFAULT_LANDING = '/dashboard/dashboard-view-2'; // same as Grovit's password login

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/** Only same-app relative paths, so `to` can never send the browser to another site. */
const safeLanding = (to) => {
  if (typeof to !== 'string' || !to.startsWith('/') || to.startsWith('//') || to.includes('\\') || to.length > 400) {
    return DEFAULT_LANDING;
  }
  return to;
};

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax', // the callback is a top-level GET redirect from Core
  secure: env.coreSso.redirectUri.startsWith('https://'),
  path: '/api/auth/core',
  maxAge: 10 * 60 * 1000
});

const readCookie = (req, name) => {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1 && part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
};

const appRedirect = (path, params = {}) => {
  const url = new URL(`${env.coreSso.appUrl}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
};

// ── start ────────────────────────────────────────────────────────────────

const start = async (req, res) => {
  oidc.assertEnabled();
  const state = oidc.randomToken();
  const nonce = oidc.randomToken();
  const verifier = oidc.randomToken(48);
  const domain = typeof req.query.domain === 'string' && /^[0-9a-fA-F-]{8,64}$/.test(req.query.domain)
    ? req.query.domain
    : undefined;
  const prompt = req.query.prompt === 'login' ? 'login' : undefined;

  const signed = jwt.sign(
    { state, nonce, verifier, to: safeLanding(req.query.to) },
    env.jwtSecret,
    { expiresIn: '10m', audience: STATE_AUDIENCE }
  );
  res.cookie(STATE_COOKIE, signed, cookieOptions());
  res.redirect(302, await oidc.buildAuthorizeUrl({ state, nonce, verifier, domain, prompt }));
};

// ── callback ─────────────────────────────────────────────────────────────

const ACCESS_DENIED_REASONS = new Set([
  'not_enabled', 'not_owner', 'no_business', 'membership_inactive', 'domain_not_allowed', 'app_disabled'
]);

const callback = async (req, res) => {
  const fail = (reason) => {
    res.clearCookie(STATE_COOKIE, { ...cookieOptions(), maxAge: undefined });
    return res.redirect(302, appRedirect('/login', { sso_error: reason }));
  };

  if (!oidc.isEnabled()) return fail('not_configured');

  const raw = readCookie(req, STATE_COOKIE);
  let pending;
  try {
    pending = jwt.verify(raw || '', env.jwtSecret, { audience: STATE_AUDIENCE });
  } catch {
    return fail('expired'); // no cookie, tampered or older than 10 minutes: start again
  }
  if (typeof req.query.state !== 'string' || req.query.state !== pending.state) {
    return fail('state_mismatch');
  }

  if (req.query.error) {
    const description = String(req.query.error_description || '');
    return fail(req.query.error === 'access_denied' && ACCESS_DENIED_REASONS.has(description)
      ? description
      : String(req.query.error).slice(0, 40));
  }
  if (typeof req.query.code !== 'string') return fail('no_code');

  try {
    const { idToken, claims } = await oidc.exchangeCode({
      code: req.query.code,
      verifier: pending.verifier,
      nonce: pending.nonce
    });
    const user = await resolveUser(claims, { ipAddress: req.ip });

    const ticket = oidc.randomToken();
    await repo.createTicket({
      ticketHash: sha256(ticket),
      userId: user.id,
      sid: claims.sid,
      coreMemberId: claims.member_id,
      idToken,
      redirectTo: pending.to
    });
    repo.deleteOldTickets().catch(() => {});

    res.clearCookie(STATE_COOKIE, { ...cookieOptions(), maxAge: undefined });
    return res.redirect(302, appRedirect('/auth/finance/callback', { ticket }));
  } catch (error) {
    console.error('core-sso callback failed:', error.code || '', error.message);
    return fail(error.ssoReason || 'sign_in_failed');
  }
};

// ── linking / provisioning ───────────────────────────────────────────────

const { denied } = accounts;

/**
 * Finds the Grovit user for this Core Member (normally already pushed by Core), creating or
 * linking one only if the push never arrived, and makes sure they have a business, so the
 * frontend never needs onboarding. Returns a row from sp_auth_get_user_by_email.
 */
const resolveUser = async (claims, meta) => {
  if (!claims.member_id || !claims.business_id) {
    throw denied('no_business', 'Core sign-in carried no Business.');
  }

  const hadLink = Boolean(await repo.getLinkByMember(claims.member_id));
  const name = claims.name || claims.business_name || claims.email || '';
  const business = { name: claims.business_name || name, email: claims.email || null, phone: null };

  const { userId, tenantId, tenantCreated } = await withTransaction(async (connection) => {
    const linked = await accounts.ensureLinkedUser(
      {
        coreMemberId: claims.member_id,
        coreUserId: claims.sub,
        coreBusinessId: claims.business_id,
        coreDomainId: claims.domain_id || null,
        email: claims.email,
        emailVerified: claims.email_verified === true,
        name,
        phone: null
      },
      connection
    );
    const tenant = await accounts.ensureTenant(linked.id, business, meta, connection);
    return { userId: linked.id, tenantId: tenant.tenantId, tenantCreated: tenant.created };
  });

  if (hadLink) {
    await repo.touchLink(claims.member_id);
  } else {
    await logLinked(userId, claims, 'linked_at_login', meta);
  }
  if (tenantCreated) {
    await accounts.ensureMarketingAccount(tenantId, business);
  } else {
    // Retry a marketing sign-up that failed earlier; never blocks the sign-in.
    const pending = await repo.getProvisioningByBusiness(claims.business_id);
    if (pending && pending.marketing_status !== 'DONE' && pending.tenant_id) {
      const status = await accounts.ensureMarketingAccount(pending.tenant_id, business);
      await repo.updateProvisioning(claims.business_id, { marketing_status: status }).catch(() => {});
    }
  }

  const byId = await authRepository.getUserById(userId);
  const user = byId && await authRepository.getUserByEmail(byId.email);
  if (!user) throw denied('account_missing', 'Linked Grovit user no longer exists.');
  if (user.status !== 'ACTIVE') throw denied('account_inactive', 'Grovit user is not active.');
  return user;
};

const logLinked = async (userId, claims, how, meta) => {
  try {
    await authRepository.insertAuditLog({
      userId,
      eventName: `auth.core_sso.${how}`,
      entityType: 'USER',
      entityId: String(userId),
      payloadJson: { coreMemberId: claims.member_id, coreBusinessId: claims.business_id, domainId: claims.domain_id },
      ipAddress: meta.ipAddress
    });
  } catch (error) {
    console.error('core-sso: audit log failed', error.message);
  }
};

// ── exchange ─────────────────────────────────────────────────────────────

const exchange = async (ticket, meta) => {
  if (typeof ticket !== 'string' || ticket.length < 20 || ticket.length > 100) {
    throw new AppError('Invalid sign-in ticket.', 400, '01');
  }
  const row = await repo.consumeTicket(sha256(ticket));
  if (!row) throw new AppError('Sign-in link expired. Please sign in again.', 401, '01');

  const byId = await authRepository.getUserById(row.user_id);
  const user = byId && await authRepository.getUserByEmail(byId.email);
  if (!user || user.status !== 'ACTIVE') throw new AppError('User is not active.', 403, '01');

  const { sessionUuid, ...result } = await authService.startSession(user, meta, '', { method: 'core_sso' });
  await repo.createSsoSession({
    sessionUuid,
    sid: row.sid,
    coreMemberId: row.core_member_id,
    idToken: row.id_token
  });
  return { ...result, redirectTo: safeLanding(row.redirect_to) };
};

// ── mobile exchange ──────────────────────────────────────────────────────

const mobileRefusal = (statusCode, reason, message) => {
  const error = new AppError(message, statusCode, '01');
  error.ssoReason = reason;
  return error;
};

/**
 * The Saarthi app got a one-time token from Core (POST integrations/grovit/mobile-token/) and opened
 * the Grovit app with it. Signs the owner in to their existing linked Grovit account, once per token.
 * Unlike the web sign-in this never creates an account: no linked account means `no_grovit_account`,
 * and the app shows its normal login screen. Returns the same body as POST /api/auth/login.
 */
const mobileExchange = async (token, meta) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'mobile_signin');
  if (!claims.jti || !claims.member_id || !claims.business_id) {
    throw mobileRefusal(401, 'invalid_token', 'The sign-in token is incomplete.');
  }
  if (!(await repo.claimMobileSigninToken(claims.jti, claims.exp))) {
    throw mobileRefusal(401, 'token_used', 'This sign-in link was already used.');
  }

  const provisioning = await repo.getProvisioningByBusiness(claims.business_id);
  if (!provisioning || !provisioning.enabled) {
    throw mobileRefusal(403, 'not_enabled', "Grovit isn't switched on for this business.");
  }
  const link = await repo.getLinkByMember(claims.member_id);
  const byId = link && await authRepository.getUserById(link.user_id);
  const user = byId && await authRepository.getUserByEmail(byId.email);
  if (!user) {
    throw mobileRefusal(404, 'no_grovit_account', 'No Grovit account is linked yet.');
  }
  if (user.status !== 'ACTIVE') {
    throw mobileRefusal(403, 'account_inactive', 'This Grovit account is not active.');
  }

  await repo.touchLink(claims.member_id);
  if (provisioning.marketing_status !== 'DONE' && provisioning.tenant_id) {
    const status = await accounts.ensureMarketingAccount(provisioning.tenant_id, { name: user.full_name, email: user.email });
    await repo.updateProvisioning(claims.business_id, { marketing_status: status }).catch(() => {});
  }
  const { sessionUuid, ...result } = await authService.startSession(user, meta, '', { method: 'core_sso_mobile' });
  if (claims.sid) {
    // A central-login session: Core's sign-out ends this Grovit session too. No id_token is kept,
    // the app signs out of Core itself.
    await repo.createSsoSession({ sessionUuid, sid: claims.sid, coreMemberId: claims.member_id, idToken: '' });
  }
  return result;
};

// ── back-channel logout ──────────────────────────────────────────────────

const backchannelLogout = async (logoutToken) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyLogoutToken(logoutToken);
  return claims.sid
    ? repo.revokeSessionsBySid(claims.sid)
    : repo.revokeSessionsByCoreUser(claims.sub);
};

module.exports = {
  start,
  callback,
  exchange,
  mobileExchange,
  backchannelLogout,
  loginErrorUrl: (reason) => appRedirect('/login', { sso_error: reason }),
  // exported for tests
  safeLanding,
  resolveUser
};
