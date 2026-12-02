/**
 * "Sign in with Finance" (core-sso) against a fake Core OIDC provider running in-process.
 * The database layer is mocked; everything else (routes, PKCE/state cookie, id_token and
 * logout_token verification, linking rules, session creation) is the real code.
 */
const http = require('http');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const express = require('express');

// ── in-memory DB ─────────────────────────────────────────────────────────
const mockDb = {
  users: [], links: [], tickets: [], ssoSessions: [], sessions: [], tenants: [], provisioning: [], subs: [], prmotoCalls: [], mobileTokens: []
};
const mockNextId = (rows) => rows.length + 1;
const mockPlans = [
  { id: 1, plan_code: 'STARTER', plan_name: 'Starter', billing_cycle: 'MONTHLY', base_price: '499.00', currency_code: 'INR', description: null },
  { id: 2, plan_code: 'GROWTH', plan_name: 'Growth', billing_cycle: 'MONTHLY', base_price: '999.00', currency_code: 'INR', description: null }
];
let mockPrmotoFails = false;

// uuid@14 is ESM-only, which jest's CommonJS runtime can't load (Node itself can).
// virtual: jest's resolver cannot resolve the ESM-only package at all, so skip resolving it.
jest.mock('uuid', () => ({ v4: () => require('crypto').randomUUID() }), { virtual: true });

jest.mock('../src/infrastructure/database/transaction-manager', () => ({
  // Real rollback semantics matter for provisioning: snapshot and restore the in-memory DB.
  withTransaction: async (cb) => {
    const snapshot = JSON.stringify(mockDb);
    try {
      return await cb({});
    } catch (error) {
      const restored = JSON.parse(snapshot);
      Object.keys(mockDb).forEach((k) => { mockDb[k].length = 0; mockDb[k].push(...restored[k]); });
      throw error;
    }
  }
}));

jest.mock('../src/modules/auth/auth.repository', () => ({
  registerUser: async (p) => {
    const row = { id: mockNextId(mockDb.users), uuid: p.uuid, full_name: p.fullName, email: p.email, mobile: p.mobile,
      password_hash: p.passwordHash, role: p.role, status: 'ACTIVE' };
    mockDb.users.push(row);
    return row;
  },
  getUserByEmail: async (email) => mockDb.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null,
  getUserById: async (id) => mockDb.users.find((u) => u.id === id) || null,
  createSession: async (p) => { mockDb.sessions.push({ ...p, revoked: false }); },
  logoutSession: async (uuid) => { mockDb.sessions.filter((s) => s.sessionUuid === uuid).forEach((s) => { s.revoked = true; }); },
  getActiveSessionByTokenHash: async () => null,
  insertAuditLog: async () => {},
  insertOutboxEvent: async () => {}
}));

jest.mock('../src/modules/tenant/tenant.repository', () => ({
  createTenant: async (p) => {
    const row = { id: mockDb.tenants.length + 1, tenant_code: p.tenantCode, tenantName: p.tenantName, tenant_name: p.tenantName,
      email: p.email, mobile: p.mobile, ownerUserId: p.createdBy, status: 'ACTIVE', prmoto_id: null };
    mockDb.tenants.push(row);
    return row;
  },
  updateMarketingAccountId: async (tenantId, id) => { mockDb.tenants.find((t) => t.id === tenantId).prmoto_id = id; }
}));

jest.mock('../src/integrations/products/prmoto.service', () => ({
  register: async (...args) => {
    mockDb.prmotoCalls.push(args);
    if (mockPrmotoFails) throw new Error('Unexpected token \'<\'');
    return { responseCode: '00', response: { userid: `PR-${args[0]}` } };
  }
}));

jest.mock('../src/modules/subscription/subscription.repository', () => ({
  createSubscriptionV2: async (p) => {
    if (mockDb.subs.some((s) => s.tenant_id === p.tenantId && s.status === 'ACTIVE')) {
      throw new Error('Tenant already has an active subscription.');
    }
    const row = { id: mockDb.subs.length + 1, tenant_id: p.tenantId, plan_id: p.planId, subscription_code: p.subscriptionCode, status: 'ACTIVE' };
    mockDb.subs.push(row);
    return row;
  },
  generateSubscriptionSnapshots: async () => [],
  cancelSubscription: async (p) => {
    const row = mockDb.subs.find((s) => s.id === p.subscriptionId);
    row.status = 'CANCELED';
    return row;
  }
}));

jest.mock('../src/modules/pricing/pricing.service', () => ({ initializeTenantQuota: async () => [] }));

jest.mock('../src/modules/core-sso/core-sso.repository', () => {
  const live = (uuid) => mockDb.sessions.filter((s) => s.sessionUuid === uuid && !s.revoked);
  return {
    getLinkByMember: async (m) => mockDb.links.find((l) => l.coreMemberId === m) || null,
    getLinkByUser: async (u) => mockDb.links.find((l) => l.userId === u) || null,
    createLink: async (l) => {
      if (mockDb.links.some((x) => x.coreMemberId === l.coreMemberId)) throw new Error('dup');
      mockDb.links.push({ ...l, user_id: l.userId });
    },
    touchLink: async () => {},
    listOwnedTenants: async (u) => mockDb.tenants.filter((t) => t.ownerUserId === u).map((t) => ({ tenant_id: t.id })),
    countTenants: async (u) => mockDb.tenants.filter((t) => t.ownerUserId === u).length,
    lockProvisioning: async (biz, member) => {
      let row = mockDb.provisioning.find((p) => p.core_business_id === biz);
      if (!row) {
        row = { core_business_id: biz, core_member_id: member, user_id: null, tenant_id: null, enabled: 0, plan_code: null,
          subscription_id: null, version: 0, marketing_status: 'PENDING', last_error: null };
        mockDb.provisioning.push(row);
      }
      return { ...row };
    },
    getProvisioningByBusiness: async (biz) => mockDb.provisioning.find((p) => p.core_business_id === biz) || null,
    updateProvisioning: async (biz, fields) => { Object.assign(mockDb.provisioning.find((p) => p.core_business_id === biz) || {}, fields); },
    recordProvisioningError: async (biz, member, message) => {
      const row = mockDb.provisioning.find((p) => p.core_business_id === biz);
      if (row) row.last_error = message;
      else mockDb.provisioning.push({ core_business_id: biz, core_member_id: member, version: 0, enabled: 0, last_error: message });
    },
    getTenantRow: async (id) => mockDb.tenants.find((t) => t.id === id) || null,
    fillUserMobile: async (id, mobile) => { const u = mockDb.users.find((x) => x.id === id); if (u && !u.mobile) u.mobile = mobile; },
    setTenantStatus: async (id, status) => { mockDb.tenants.find((t) => t.id === id).status = status; },
    getActivePlanByCode: async (code) => mockPlans.find((p) => p.plan_code === code) || null,
    listActivePlans: async () => mockPlans,
    getActiveSubscription: async (tenantId) => {
      const s = [...mockDb.subs].reverse().find((x) => x.tenant_id === tenantId && x.status === 'ACTIVE');
      return s ? { ...s, plan_code: mockPlans.find((p) => p.id === s.plan_id).plan_code } : null;
    },
    createTicket: async (t) => { mockDb.tickets.push({ ...t, used: false, expires: Date.now() + 120000 }); },
    consumeTicket: async (hash) => {
      const t = mockDb.tickets.find((x) => x.ticketHash === hash && !x.used && x.expires > Date.now());
      if (!t) return null;
      t.used = true;
      return { user_id: t.userId, sid: t.sid, core_member_id: t.coreMemberId, id_token: t.idToken, redirect_to: t.redirectTo };
    },
    deleteOldTickets: async () => {},
    createSsoSession: async (r) => { mockDb.ssoSessions.push(r); },
    claimMobileSigninToken: async (jti) => {
      if (mockDb.mobileTokens.includes(jti)) return false;
      mockDb.mobileTokens.push(jti);
      return true;
    },
    getSsoSession: async (uuid) => {
      const r = mockDb.ssoSessions.find((s) => s.sessionUuid === uuid);
      return r ? { ...r, id_token: r.idToken } : null;
    },
    revokeSessionsBySid: async (sid) => {
      let n = 0;
      mockDb.ssoSessions.filter((s) => s.sid === sid).forEach((s) => live(s.sessionUuid).forEach((x) => { x.revoked = true; n += 1; }));
      return n;
    },
    revokeSessionsByCoreUser: async () => 0
  };
});

// ── fake Core ────────────────────────────────────────────────────────────
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = 'test-kid';
let core; let ISSUER;
const codes = new Map();
const CLIENT_SECRET = 'grovit-test-secret';
let nextClaims;

const signCore = (claims, typ = 'JWT') => jwt.sign(claims, privateKey, { algorithm: 'RS256', keyid: KID, header: { typ, kid: KID } });

beforeAll(async () => {
  core = http.createServer((req, res) => {
    const url = new URL(req.url, ISSUER);
    const json = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (url.pathname === '/accounts/.well-known/openid-configuration') {
      return json(200, {
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/o/authorize/`,
        token_endpoint: `${ISSUER}/o/token/`,
        jwks_uri: `${ISSUER}/o/jwks/`,
        end_session_endpoint: `${ISSUER}/logout/`
      });
    }
    if (url.pathname === '/accounts/o/jwks/') {
      return json(200, { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: KID, use: 'sig', alg: 'RS256' }] });
    }
    if (url.pathname === '/accounts/o/token/' && req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        const form = new URLSearchParams(body);
        const auth = Buffer.from((req.headers.authorization || '').replace('Basic ', ''), 'base64').toString();
        if (auth !== `grovit:${CLIENT_SECRET}`) return json(401, { error: 'invalid_client' });
        const pending = codes.get(form.get('code'));
        codes.delete(form.get('code'));
        if (!pending) return json(400, { error: 'invalid_grant' });
        const challenge = crypto.createHash('sha256').update(form.get('code_verifier')).digest('base64url');
        if (challenge !== pending.challenge) return json(400, { error: 'invalid_grant', error_description: 'PKCE' });
        const now = Math.floor(Date.now() / 1000);
        return json(200, {
          id_token: signCore({ iss: ISSUER, aud: 'grovit', iat: now, exp: now + 300, nonce: pending.nonce, ...pending.claims }),
          access_token: 'x', token_type: 'Bearer', expires_in: 300, scope: 'openid'
        });
      });
      return undefined;
    }
    res.writeHead(404); return res.end();
  });
  await new Promise((resolve) => core.listen(0, '127.0.0.1', resolve));
  ISSUER = `http://127.0.0.1:${core.address().port}/accounts`;

  const env = require('../src/config/env');
  env.jwtSecret = 'test-jwt-secret';
  Object.assign(env.coreSso, {
    issuer: ISSUER,
    clientId: 'grovit',
    clientSecret: CLIENT_SECRET,
    redirectUri: 'https://api.grovit.test/api/auth/core/callback',
    appUrl: 'https://app.grovit.test'
  });
});

afterAll(() => new Promise((resolve) => core.close(resolve)));

const makeApp = () => {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', require('../src/routes/core-sso-test-router'));
  return app;
};

// Mount only what this test needs (the full routes/index pulls in every module).
jest.mock('../src/routes/core-sso-test-router', () => {
  const router = require('express').Router();
  router.use('/auth/core', require('../src/modules/core-sso/core-sso.routes'));
  const authService = require('../src/modules/auth/auth.service');
  router.post('/auth/logout-test', async (req, res) => res.json(await authService.logout(req.body.sessionUuid)));
  return router;
}, { virtual: true });

/** Runs start -> (Core) -> callback and returns the redirect to the frontend. */
const signIn = async (app, claims, { to } = {}) => {
  const startRes = await request(app).get('/api/auth/core/start').query(to ? { to } : {});
  expect(startRes.status).toBe(302);
  const authorize = new URL(startRes.headers.location);
  expect(authorize.origin + authorize.pathname).toBe(`${ISSUER}/o/authorize/`);
  expect(authorize.searchParams.get('code_challenge_method')).toBe('S256');
  const cookie = startRes.headers['set-cookie'][0].split(';')[0];

  const code = crypto.randomBytes(8).toString('hex');
  codes.set(code, {
    challenge: authorize.searchParams.get('code_challenge'),
    nonce: authorize.searchParams.get('nonce'),
    claims
  });
  const cb = await request(app)
    .get('/api/auth/core/callback')
    .set('Cookie', cookie)
    .query({ code, state: authorize.searchParams.get('state') });
  expect(cb.status).toBe(302);
  return new URL(cb.headers.location);
};

const coreClaims = (over = {}) => ({
  sub: 'core-user-1', sid: 'sid-1', domain_id: 'dom-finance', member_id: 'member-1', business_id: 'biz-1',
  member_role: 'OWNER', name: 'Asha Advisor', email: 'asha@example.com', email_verified: true,
  business_name: 'Asha Wealth', ...over
});

describe('Sign in with Finance', () => {
  beforeEach(() => { Object.keys(mockDb).forEach((k) => { mockDb[k].length = 0; }); mockPrmotoFails = false; });

  test('first visit creates the Grovit user, link and business, then logs in', async () => {
    const app = makeApp();
    const landing = await signIn(app, coreClaims(), { to: '/marketing/campaigns' });
    expect(landing.origin + landing.pathname).toBe('https://app.grovit.test/auth/finance/callback');
    const ticket = landing.searchParams.get('ticket');

    const ex = await request(app).post('/api/auth/core/exchange').send({ ticket });
    expect(ex.status).toBe(200);
    expect(ex.body.data.accessToken).toBeTruthy();
    expect(ex.body.data.user.email).toBe('asha@example.com');
    expect(ex.body.data.user.rbac_access.length).toBeGreaterThan(0);
    expect(ex.body.data.redirectTo).toBe('/marketing/campaigns');
    expect(ex.body.data.sessionUuid).toBeUndefined();

    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.links[0]).toMatchObject({ coreMemberId: 'member-1', coreBusinessId: 'biz-1', userId: 1 });
    expect(mockDb.tenants[0]).toMatchObject({ tenantName: 'Asha Wealth', ownerUserId: 1 });
    expect(mockDb.ssoSessions[0]).toMatchObject({ sid: 'sid-1', coreMemberId: 'member-1' });

    // ticket is single use
    const again = await request(app).post('/api/auth/core/exchange').send({ ticket });
    expect(again.status).toBe(401);
  });

  test('second visit reuses the link, no new user or business', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/core/exchange').send({ ticket: (await signIn(app, coreClaims())).searchParams.get('ticket') });
    const landing = await signIn(app, coreClaims({ sid: 'sid-2' }));
    const ex = await request(app).post('/api/auth/core/exchange').send({ ticket: landing.searchParams.get('ticket') });
    expect(ex.status).toBe(200);
    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.tenants).toHaveLength(1);
    expect(ex.body.data.redirectTo).toBe('/dashboard/dashboard-view-2');
  });

  test('an existing Grovit owner with the same verified email is linked, not duplicated', async () => {
    mockDb.users.push({ id: 1, email: 'asha@example.com', role: 'admin', status: 'ACTIVE', full_name: 'Asha' });
    mockDb.tenants.push({ id: 1, tenantName: 'Old', ownerUserId: 1 });
    const app = makeApp();
    const landing = await signIn(app, coreClaims());
    expect(landing.searchParams.get('ticket')).toBeTruthy();
    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.tenants).toHaveLength(1);
    expect(mockDb.links[0].userId).toBe(1);
  });

  test('same email but unverified in Core is refused', async () => {
    mockDb.users.push({ id: 1, email: 'asha@example.com', role: 'admin', status: 'ACTIVE' });
    const landing = await signIn(makeApp(), coreClaims({ email_verified: false }));
    expect(landing.pathname).toBe('/login');
    expect(landing.searchParams.get('sso_error')).toBe('email_unverified');
    expect(mockDb.links).toHaveLength(0);
  });

  test('Core access_denied comes back as a readable reason', async () => {
    const app = makeApp();
    const startRes = await request(app).get('/api/auth/core/start');
    const authorize = new URL(startRes.headers.location);
    const cb = await request(app).get('/api/auth/core/callback')
      .set('Cookie', startRes.headers['set-cookie'][0].split(';')[0])
      .query({ state: authorize.searchParams.get('state'), error: 'access_denied', error_description: 'not_enabled' });
    expect(new URL(cb.headers.location).searchParams.get('sso_error')).toBe('not_enabled');
  });

  test('callback without the state cookie or with a wrong state is refused', async () => {
    const app = makeApp();
    const noCookie = await request(app).get('/api/auth/core/callback').query({ code: 'x', state: 'y' });
    expect(new URL(noCookie.headers.location).searchParams.get('sso_error')).toBe('expired');

    const startRes = await request(app).get('/api/auth/core/start');
    const wrong = await request(app).get('/api/auth/core/callback')
      .set('Cookie', startRes.headers['set-cookie'][0].split(';')[0])
      .query({ code: 'x', state: 'not-the-state' });
    expect(new URL(wrong.headers.location).searchParams.get('sso_error')).toBe('state_mismatch');
  });

  test('`to` cannot point at another site', async () => {
    const svc = require('../src/modules/core-sso/core-sso.service');
    expect(svc.safeLanding('//evil.example')).toBe('/dashboard/dashboard-view-2');
    expect(svc.safeLanding('https://evil.example')).toBe('/dashboard/dashboard-view-2');
    expect(svc.safeLanding('/\\evil')).toBe('/dashboard/dashboard-view-2');
    expect(svc.safeLanding('/booking')).toBe('/booking');
  });

  test('logout returns the Core sign-out URL; back-channel logout ends the Grovit session', async () => {
    const app = makeApp();
    const ex = await request(app).post('/api/auth/core/exchange')
      .send({ ticket: (await signIn(app, coreClaims())).searchParams.get('ticket') });
    expect(ex.status).toBe(200);
    const { sessionUuid } = mockDb.ssoSessions[0];

    const out = await request(app).post('/api/auth/logout-test').send({ sessionUuid });
    const logoutUrl = new URL(out.body.coreLogoutUrl);
    expect(logoutUrl.origin + logoutUrl.pathname).toBe(`${ISSUER}/logout/`);
    expect(logoutUrl.searchParams.get('post_logout_redirect_uri')).toBe('https://app.grovit.test/login');
    expect(logoutUrl.searchParams.get('id_token_hint')).toBeTruthy();

    // new session, then Core signs the person out elsewhere
    mockDb.sessions.forEach((s) => { s.revoked = false; });
    const now = Math.floor(Date.now() / 1000);
    const event = { 'http://schemas.openid.net/event/backchannel-logout': {} };
    const good = signCore({ iss: ISSUER, aud: 'grovit', iat: now, exp: now + 120, jti: 'j', sub: 'core-user-1', sid: 'sid-1', events: event }, 'logout+jwt');
    const bc = await request(app).post('/api/auth/core/backchannel-logout').type('form').send({ logout_token: good });
    expect(bc.status).toBe(200);
    expect(mockDb.sessions.every((s) => s.revoked)).toBe(true);

    // a token that isn't a logout token, or is for another app, is rejected
    const idTokenShaped = signCore({ iss: ISSUER, aud: 'grovit', iat: now, exp: now + 120, sid: 'sid-1', events: event });
    expect((await request(app).post('/api/auth/core/backchannel-logout').type('form').send({ logout_token: idTokenShaped })).status).toBe(400);
    const otherAud = signCore({ iss: ISSUER, aud: 'finance-panel', iat: now, exp: now + 120, sid: 'sid-1', events: event }, 'logout+jwt');
    expect((await request(app).post('/api/auth/core/backchannel-logout').type('form').send({ logout_token: otherAud })).status).toBe(400);
  });

  test('password login still returns the same shape and no sessionUuid', async () => {
    const bcrypt = require('bcryptjs');
    mockDb.users.push({ id: 1, email: 'g@example.com', role: 'admin', status: 'ACTIVE', full_name: 'G', password_hash: await bcrypt.hash('pw', 4) });
    const authService = require('../src/modules/auth/auth.service');
    const res = await authService.login({ email: 'g@example.com', password: 'pw' }, { ipAddress: '1.1.1.1' });
    expect(Object.keys(res).sort()).toEqual(['accessToken', 'user']);
    expect(res.user.rbac_access.length).toBe(11);
  });
});

// ── provisioning push from Core ──────────────────────────────────────────

let mockVersion = 1000;
const pushClaims = (over = {}) => ({
  version: (mockVersion += 1),
  enabled: true,
  plan: null,
  business: { id: 'biz-1', name: 'Asha Wealth', contact_email: 'office@asha.example', contact_phone: '+919800000009', country_code: 'IN' },
  owner: { member_id: 'member-1', user_id: 'core-user-1', name: 'Asha Advisor', email: 'asha@example.com', email_verified: true, phone: '+919800000001' },
  ...over
});
const provisionToken = (claims, { typ = 'provision+jwt', purpose = 'provision', aud = 'grovit', ttl = 120 } = {}) => {
  const now = Math.floor(Date.now() / 1000);
  return signCore({ iss: ISSUER, sub: 'biz-1', aud, iat: now, exp: now + ttl, jti: crypto.randomUUID(), purpose, ...claims }, typ);
};
const push = (app, claims, opts) => request(app).post('/api/auth/core/provision').send({ token: provisionToken(claims, opts) });

describe('Core provisioning push (super admin switches Grovit on)', () => {
  beforeEach(() => { Object.keys(mockDb).forEach((k) => { mockDb[k].length = 0; }); mockPrmotoFails = false; });

  test('creates user, link, business and marketing account before the first visit', async () => {
    const app = makeApp();
    const res = await push(app, pushClaims());
    expect(res.status).toBe(200);
    // The marketing sign-up runs after the reply (prmoto can be slower than Core waits).
    expect(res.body).toMatchObject({ coreBusinessId: 'biz-1', enabled: true, userId: 1, tenantId: 1, plan: null, marketing: 'PENDING' });
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockDb.provisioning[0].marketing_status).toBe('DONE');
    expect(mockDb.users[0]).toMatchObject({ email: 'asha@example.com', mobile: '9800000001', full_name: 'Asha Advisor' });
    expect(mockDb.links[0]).toMatchObject({ coreMemberId: 'member-1', coreBusinessId: 'biz-1', userId: 1 });
    expect(mockDb.tenants[0]).toMatchObject({ tenant_name: 'Asha Wealth', email: 'office@asha.example', mobile: '9800000009', ownerUserId: 1, prmoto_id: 'PR-1' });
    expect(mockDb.prmotoCalls[0]).toEqual([1, '9800000009', 'office@asha.example', 'Asha Wealth', '91']);

    // The distributor's first sign-in reuses all of it: no new user, no new business, no onboarding.
    const ex = await request(app).post('/api/auth/core/exchange')
      .send({ ticket: (await signIn(app, coreClaims())).searchParams.get('ticket') });
    expect(ex.status).toBe(200);
    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.tenants).toHaveLength(1);
  });

  test('the same push again is harmless, and an older one is ignored', async () => {
    const app = makeApp();
    const first = pushClaims();
    await push(app, first);
    expect((await push(app, first)).status).toBe(200);
    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.tenants).toHaveLength(1);

    await push(app, pushClaims({ enabled: false }));
    const stale = await push(app, { ...first, enabled: true }); // delivered late
    expect(stale.body).toMatchObject({ stale: true, enabled: false });
    expect(mockDb.tenants[0].status).toBe('INACTIVE');
  });

  test('switching off marks the business inactive; switching on again restores it', async () => {
    const app = makeApp();
    await push(app, pushClaims());
    await push(app, pushClaims({ enabled: false }));
    expect(mockDb.tenants[0].status).toBe('INACTIVE');
    expect((await push(app, pushClaims())).body.enabled).toBe(true);
    expect(mockDb.tenants[0].status).toBe('ACTIVE');
    expect(mockDb.tenants).toHaveLength(1);
  });

  test('plan set, changed and removed from the super admin panel', async () => {
    const app = makeApp();
    expect((await push(app, pushClaims({ plan: 'STARTER' }))).body.plan).toBe('STARTER');
    expect(mockDb.subs).toEqual([expect.objectContaining({ plan_id: 1, status: 'ACTIVE' })]);
    expect(mockDb.subs[0].subscription_code.startsWith('CORE-')).toBe(true);

    await push(app, pushClaims({ plan: 'STARTER' })); // unchanged: no new subscription
    expect(mockDb.subs).toHaveLength(1);

    await push(app, pushClaims({ plan: 'GROWTH' }));
    expect(mockDb.subs.map((s) => [s.plan_id, s.status])).toEqual([[1, 'CANCELED'], [2, 'ACTIVE']]);

    expect((await push(app, pushClaims({ plan: null }))).body.plan).toBe(null);
    expect(mockDb.subs.every((s) => s.status === 'CANCELED')).toBe(true);
  });

  test('a plan the business bought itself is never touched', async () => {
    const app = makeApp();
    await push(app, pushClaims());
    mockDb.subs.push({ id: 1, tenant_id: 1, plan_id: 2, subscription_code: 'SUB-123', status: 'ACTIVE' });
    const res = await push(app, pushClaims({ plan: 'STARTER' }));
    expect(res.status).toBe(200);
    expect(res.body.plan_error).toMatch(/^plan_conflict/);
    expect(mockDb.subs).toEqual([expect.objectContaining({ subscription_code: 'SUB-123', status: 'ACTIVE' })]);
    // Removing "our" plan does not cancel theirs either.
    await push(app, pushClaims({ plan: null }));
    expect(mockDb.subs[0].status).toBe('ACTIVE');
  });

  test('an unknown plan code still creates the account and reports the plan error', async () => {
    const res = await push(makeApp(), pushClaims({ plan: 'NOPE' }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ enabled: true, tenantId: 1, plan: null });
    expect(res.body.plan_error).toMatch(/^unknown_plan/);
  });

  test('prmoto down: the business is still created, marketing retried on sign-in', async () => {
    mockPrmotoFails = true;
    const app = makeApp();
    const res = await push(app, pushClaims());
    expect(res.body).toMatchObject({ tenantId: 1, marketing: 'PENDING' });
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockDb.provisioning[0].marketing_status).toBe('FAILED');
    expect(mockDb.tenants).toHaveLength(1);

    mockPrmotoFails = false;
    await signIn(app, coreClaims());
    expect(mockDb.tenants[0].prmoto_id).toBe('PR-1');
    expect(mockDb.provisioning[0].marketing_status).toBe('DONE');
  });

  test('owner without email is refused with a reason Core shows to the admin', async () => {
    const res = await push(makeApp(), pushClaims({ owner: { ...pushClaims().owner, email: null } }));
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('email_required');
    expect(mockDb.users).toHaveLength(0);
    expect(mockDb.provisioning[0].last_error).toMatch(/^email_required/);
  });

  test('only a short-lived Core provisioning token is accepted', async () => {
    const app = makeApp();
    expect((await push(app, pushClaims(), { typ: 'JWT' })).status).toBe(401);
    expect((await push(app, pushClaims(), { purpose: 'list_plans' })).status).toBe(401);
    expect((await push(app, pushClaims(), { aud: 'finance-panel' })).status).toBe(401);
    expect((await push(app, pushClaims(), { ttl: 3600 })).status).toBe(401);
    expect((await request(app).post('/api/auth/core/provision').send({})).status).toBe(401);
    expect(mockDb.users).toHaveLength(0);
  });

  test('plan list for the super admin panel', async () => {
    const app = makeApp();
    const ok = await request(app).get('/api/auth/core/plans')
      .set('Authorization', `Bearer ${provisionToken({}, { purpose: 'list_plans' })}`);
    expect(ok.status).toBe(200);
    expect(ok.body.plans.map((p) => [p.code, p.price])).toEqual([['STARTER', 499], ['GROWTH', 999]]);
    expect((await request(app).get('/api/auth/core/plans')).status).toBe(401);
  });

  test('a Finance-linked email cannot use Grovit password login, signup or reset', async () => {
    await push(makeApp(), pushClaims());
    const authService = require('../src/modules/auth/auth.service');
    const meta = { ipAddress: '1.1.1.1' };
    await expect(authService.login({ email: 'asha@example.com', password: 'anything' }, meta))
      .rejects.toMatchObject({ statusCode: 409, responseCode: 'CS' });
    await expect(authService.register({ email: 'asha@example.com', password: 'x', fullName: 'A' }, meta))
      .rejects.toMatchObject({ responseCode: 'CS' });
    await expect(authService.forgotPassword({ email: 'asha@example.com' }, meta, null))
      .rejects.toMatchObject({ responseCode: 'CS' });
  });
});

describe('Mobile exchange (one-time sign-in from the Saarthi app)', () => {
  beforeEach(() => { Object.keys(mockDb).forEach((k) => { mockDb[k].length = 0; }); mockPrmotoFails = false; });

  /** The token Core's POST integrations/grovit/mobile-token/ returns. */
  const signinToken = (over = {}, opts = {}) => provisionToken(
    { sub: 'core-user-1', member_id: 'member-1', business_id: 'biz-1', domain_id: 'dom-pandit', ...over },
    { purpose: 'mobile_signin', ...opts }
  );
  const trade = (app, token) => request(app).post('/api/auth/core/mobile/exchange').send({ token });

  test('an owner with a linked account gets Grovit\'s normal login response', async () => {
    const app = makeApp();
    expect((await push(app, pushClaims())).status).toBe(200);

    const res = await trade(app, signinToken());
    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('00');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user).toMatchObject({ id: 1, email: 'asha@example.com' });
    expect(res.body.data.sessionUuid).toBeUndefined();
    expect(mockDb.users).toHaveLength(1);
  });

  test('a token works only once', async () => {
    const app = makeApp();
    await push(app, pushClaims());
    const token = signinToken();
    expect((await trade(app, token)).status).toBe(200);

    const again = await trade(app, token);
    expect(again.status).toBe(401);
    expect(again.body.data.reason).toBe('token_used');
    expect(mockDb.sessions).toHaveLength(1);
  });

  test('never creates an account: no linked account sends the app to its login screen', async () => {
    const app = makeApp();
    await push(app, pushClaims());
    const res = await trade(app, signinToken({ member_id: 'member-without-link' }));
    expect(res.status).toBe(404);
    expect(res.body.data.reason).toBe('no_grovit_account');
    expect(mockDb.users).toHaveLength(1);
    expect(mockDb.links).toHaveLength(1);
    expect(mockDb.sessions).toHaveLength(0);
  });

  test('refuses a business with Grovit off or never set up', async () => {
    const app = makeApp();
    let res = await trade(app, signinToken());
    expect(res.status).toBe(403);
    expect(res.body.data.reason).toBe('not_enabled');

    await push(app, pushClaims());
    await push(app, pushClaims({ enabled: false }));
    res = await trade(app, signinToken());
    expect(res.status).toBe(403);
    expect(res.body.data.reason).toBe('not_enabled');
  });

  test.each([
    ['a token meant for another call', {}, { purpose: 'analytics' }],
    ['a token for another app', {}, { aud: 'finance-panel' }],
    ['an id_token shaped token', {}, { typ: 'JWT' }],
    ['a token that lives too long', {}, { ttl: 3600 }],
    ['a token with no member', { member_id: undefined }, {}]
  ])('refuses %s', async (_, over, opts) => {
    const app = makeApp();
    await push(app, pushClaims());
    const res = await trade(app, signinToken(over, opts));
    expect(res.status).toBe(401);
    expect(res.body.data.reason).toBe('invalid_token');
    expect(mockDb.sessions).toHaveLength(0);
  });

  test('refuses a missing token', async () => {
    const res = await request(makeApp()).post('/api/auth/core/mobile/exchange').send({});
    expect(res.status).toBe(401);
    expect(res.body.data.reason).toBe('invalid_token');
  });

  test('a session from a central login ends with Core; a native login keeps no Core link', async () => {
    const app = makeApp();
    await push(app, pushClaims());
    expect((await trade(app, signinToken())).status).toBe(200);
    expect(mockDb.ssoSessions).toHaveLength(0);

    expect((await trade(app, signinToken({ sid: 'sid-m' }))).status).toBe(200);
    expect(mockDb.ssoSessions[0]).toMatchObject({ sid: 'sid-m', coreMemberId: 'member-1', idToken: '' });
    const out = await request(app).post('/api/auth/logout-test').send({ sessionUuid: mockDb.ssoSessions[0].sessionUuid });
    expect(out.body.loggedOut).toBe(true);
    expect(out.body.coreLogoutUrl).toBeUndefined();

    const now = Math.floor(Date.now() / 1000);
    const event = { 'http://schemas.openid.net/event/backchannel-logout': {} };
    const logout = signCore({ iss: ISSUER, aud: 'grovit', iat: now, exp: now + 120, jti: 'j', sub: 'core-user-1', sid: 'sid-m', events: event }, 'logout+jwt');
    expect((await request(app).post('/api/auth/core/backchannel-logout').type('form').send({ logout_token: logout })).status).toBe(200);
  });
});
