/**
 * Minimal OpenID Connect client for Core's central login.
 * Uses only axios + jsonwebtoken + node:crypto, so no new dependency is needed.
 */
const crypto = require('crypto');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const AppError = require('../../common/errors/app-error');

const BACKCHANNEL_EVENT = 'http://schemas.openid.net/event/backchannel-logout';
const DISCOVERY_TTL_MS = 60 * 60 * 1000;
const JWKS_REFETCH_MIN_MS = 60 * 1000;
const HTTP_TIMEOUT_MS = 10000;

const cfg = () => env.coreSso;

const isEnabled = () => Boolean(cfg().issuer && cfg().clientSecret && cfg().redirectUri);

const assertEnabled = () => {
  if (!isEnabled()) {
    throw new AppError('Sign-in through Core is not configured.', 503, '01');
  }
};

let discoveryCache = null; // { at, doc }
let jwksCache = null; // { at, keys: Map<kid, KeyObject> }

const discovery = async () => {
  if (discoveryCache && Date.now() - discoveryCache.at < DISCOVERY_TTL_MS) {
    return discoveryCache.doc;
  }
  const { data } = await axios.get(`${cfg().issuer}/.well-known/openid-configuration`, { timeout: HTTP_TIMEOUT_MS });
  if (!data || data.issuer !== cfg().issuer) {
    throw new AppError('Core discovery document has an unexpected issuer.', 502, '01');
  }
  discoveryCache = { at: Date.now(), doc: data };
  return data;
};

const loadJwks = async () => {
  const doc = await discovery();
  const { data } = await axios.get(doc.jwks_uri, { timeout: HTTP_TIMEOUT_MS });
  const keys = new Map();
  for (const jwk of (data && data.keys) || []) {
    if (jwk.kty === 'RSA' && jwk.kid) {
      keys.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: 'jwk' }));
    }
  }
  jwksCache = { at: Date.now(), keys };
  return keys;
};

const keyFor = async (kid) => {
  let keys = jwksCache ? jwksCache.keys : await loadJwks();
  if (!keys.has(kid) && Date.now() - jwksCache.at > JWKS_REFETCH_MIN_MS) {
    keys = await loadJwks(); // key rotation on Core's side
  }
  const key = keys.get(kid);
  if (!key) {
    throw new AppError('Unknown signing key.', 401, '01');
  }
  return key;
};

/** Verify a JWT signed by Core (RS256, our audience, Core's issuer). Returns { header, claims }. */
const verifyCoreJwt = async (token, { ignoreExpiration = false } = {}) => {
  const decoded = jwt.decode(token, { complete: true });
  if (!decoded || !decoded.header || decoded.header.alg !== 'RS256' || !decoded.header.kid) {
    throw new AppError('Malformed token.', 401, '01');
  }
  const key = await keyFor(decoded.header.kid);
  const claims = jwt.verify(token, key, {
    algorithms: ['RS256'],
    audience: cfg().clientId,
    issuer: cfg().issuer,
    ignoreExpiration,
    clockTolerance: 30
  });
  return { header: decoded.header, claims };
};

const b64url = (buf) => buf.toString('base64url');
const randomToken = (bytes = 32) => b64url(crypto.randomBytes(bytes));
const pkceChallenge = (verifier) => b64url(crypto.createHash('sha256').update(verifier).digest());

const buildAuthorizeUrl = async ({ state, nonce, verifier, domain, prompt }) => {
  const doc = await discovery();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: cfg().clientId,
    redirect_uri: cfg().redirectUri,
    scope: 'openid profile email business',
    state,
    nonce,
    code_challenge: pkceChallenge(verifier),
    code_challenge_method: 'S256'
  });
  if (domain) params.set('domain', domain);
  if (prompt) params.set('prompt', prompt);
  return `${doc.authorization_endpoint}?${params.toString()}`;
};

/** Exchange the authorization code; returns the verified id_token and its claims. */
const exchangeCode = async ({ code, verifier, nonce }) => {
  const doc = await discovery();
  const basic = Buffer.from(
    `${encodeURIComponent(cfg().clientId)}:${encodeURIComponent(cfg().clientSecret)}`
  ).toString('base64');
  let data;
  try {
    ({ data } = await axios.post(
      doc.token_endpoint,
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: cfg().redirectUri,
        code_verifier: verifier
      }).toString(),
      {
        timeout: HTTP_TIMEOUT_MS,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` }
      }
    ));
  } catch (error) {
    const reason = error.response && error.response.data && error.response.data.error_description;
    throw new AppError(reason || 'Core refused the sign-in code.', 401, '01');
  }
  if (!data || !data.id_token) {
    throw new AppError('Core returned no id_token.', 502, '01');
  }
  const { claims } = await verifyCoreJwt(data.id_token);
  if (!nonce || claims.nonce !== nonce) {
    throw new AppError('Sign-in nonce mismatch.', 401, '01');
  }
  return { idToken: data.id_token, claims };
};

/** Verify an OIDC Back-Channel Logout token. Returns its claims (sid, sub). */
const verifyLogoutToken = async (token) => {
  const { header, claims } = await verifyCoreJwt(token);
  if (header.typ !== 'logout+jwt') {
    throw new AppError('Not a logout token.', 400, '01');
  }
  if (!claims.events || typeof claims.events[BACKCHANNEL_EVENT] !== 'object') {
    throw new AppError('Logout token has no logout event.', 400, '01');
  }
  if (claims.nonce !== undefined) {
    throw new AppError('Logout token must not carry a nonce.', 400, '01');
  }
  if (!claims.sid && !claims.sub) {
    throw new AppError('Logout token names no session.', 400, '01');
  }
  return claims;
};

/**
 * Verify a server-to-server request from Core (Grovit switched on/off for a Business, plan list).
 * Core signs it with the same key as its id_tokens, so no extra shared secret is needed.
 * `purpose` must match, so a token minted for one call cannot be replayed on another.
 */
const verifyProvisionToken = async (token, purpose) => {
  if (typeof token !== 'string' || !token) {
    throw new AppError('Missing Core token.', 401, '01');
  }
  let header;
  let claims;
  try {
    ({ header, claims } = await verifyCoreJwt(token));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(`Invalid Core token: ${error.message}`, 401, '01'); // bad signature, audience, expiry
  }
  if (header.typ !== 'provision+jwt' || claims.purpose !== purpose) {
    throw new AppError('Not a Core provisioning token.', 401, '01');
  }
  if (!claims.exp || claims.exp - claims.iat > 300) {
    throw new AppError('Core provisioning token lives too long.', 401, '01');
  }
  return claims;
};

/** URL that signs the person out of Core (and so of every app), then returns to Grovit's login. */
const buildLogoutUrl = async (idToken) => {
  const doc = await discovery();
  const endpoint = doc.end_session_endpoint || `${cfg().issuer}/logout/`;
  const params = new URLSearchParams({
    id_token_hint: idToken,
    post_logout_redirect_uri: `${cfg().appUrl}/login`
  });
  return `${endpoint}?${params.toString()}`;
};

module.exports = {
  isEnabled,
  assertEnabled,
  randomToken,
  buildAuthorizeUrl,
  exchangeCode,
  verifyLogoutToken,
  verifyProvisionToken,
  buildLogoutUrl
};
