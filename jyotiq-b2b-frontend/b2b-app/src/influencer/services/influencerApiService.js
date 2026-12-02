/**
 * Influencer API Service
 * Handles all influencer-specific data endpoints.
 * Completely isolated from the main B2B service layer.
 *
 * Confirmed response shapes (tested against uat-api.grovit.ai):
 *
 * GET /influencer/tenants
 *   { responseCode, responseMessage, data: { influencerId, tenants: Tenant[] } }
 *
 * GET /influencer/referral/codes
 *   { responseCode, responseMessage, data: ReferralCode[] }
 *   ReferralCode (snake_case from API; normalised to camelCase in getReferralCodes):
 *     id, influencer_id, tenant_id, code, discount_type, discount_value,
 *     max_discount_cap, usage_limit, usage_count, per_customer_limit,
 *     valid_from, valid_until, status, created_at, influencer_name, influencer_email,
 *     referral_link_url, referral_qr_url
 *
 * GET /influencer/:influencerId/commission
 *   { responseCode, responseMessage, data: CommissionRow[] }
 *
 * POST /influencer/referral/codes
 *   body: {
 *     tenantId, influencerId, code,
 *     discountType,       // "PERCENTAGE" | "FIXED"
 *     discountValue,      // number
 *     maxDiscountCap,     // number
 *     usageLimit,         // number
 *     perCustomerLimit,   // number
 *     validFrom,          // "YYYY-MM-DD"
 *     validUntil          // "YYYY-MM-DD"
 *   }
 */

/**
 * Always uses the direct UAT/production URL from the env variable.
 * We deliberately do NOT use getB2bApiBaseUrl() because that returns the
 * Vite proxy path ("/api") in dev mode, which breaks cross-origin requests
 * that need a real Authorization header (the proxy strips credentials).
 */
const BASE = (import.meta.env.VITE_B2B_API_URL || '').replace(/\/$/, '');

const authHeaders = (token) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
});

/**
 * Parses a standard API response.
 * Throws with responseMessage on non-"00" codes.
 */
const parseResponse = async (res) => {
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(res.ok ? 'Invalid JSON response' : `Request failed (${res.status})`);
  }
  if (!res.ok && data?.responseCode !== '00') {
    throw new Error(data?.responseMessage || `Request failed (${res.status})`);
  }
  if (data.responseCode === '00') return data;
  throw new Error(data.responseMessage || 'Request failed');
};

/** Coerce to a finite number, or return `fallback` when missing/invalid. */
const toNumber = (value, fallback = null) => {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/** Prefer first non-null/undefined string-like value. */
const pickString = (...values) => {
  for (const v of values) {
    if (v === null || v === undefined || v === '') continue;
    return String(v);
  }
  return null;
};

/**
 * Normalise a raw referral-code row (snake_case or camelCase) into a stable
 * camelCase shape used by the influencer dashboard UI.
 *
 * Live GET returns flat snake_case + referral_link_url / referral_qr_url.
 * Live CREATE nests URLs under `data.link` (link_url / qr_url / referral_url / qr_link).
 *
 * @param {Record<string, unknown>} raw
 * @returns {Object} normalised referral code (camelCase)
 */
export const mapReferralCode = (raw = {}) => {
  const link = (raw.link && typeof raw.link === 'object') ? raw.link : {};

  return {
    id: raw.id ?? null,
    influencerId: toNumber(raw.influencerId ?? raw.influencer_id),
    tenantId: toNumber(raw.tenantId ?? raw.tenant_id),
    code: String(raw.code ?? link.code ?? '').trim(),
    discountType: pickString(raw.discountType, raw.discount_type, link.discount_type, link.discountType),
    discountValue: toNumber(raw.discountValue ?? raw.discount_value ?? link.discount_value ?? link.discountValue, 0) ?? 0,
    maxDiscountCap: toNumber(raw.maxDiscountCap ?? raw.max_discount_cap ?? link.max_discount_cap ?? link.maxDiscountCap),
    usageLimit: toNumber(raw.usageLimit ?? raw.usage_limit),
    usageCount: toNumber(raw.usageCount ?? raw.usage_count, 0) ?? 0,
    perCustomerLimit: toNumber(raw.perCustomerLimit ?? raw.per_customer_limit, 1),
    validFrom: pickString(raw.validFrom, raw.valid_from),
    validUntil: pickString(raw.validUntil, raw.valid_until, link.valid_until, link.validUntil),
    status: pickString(raw.status, link.code_status) ?? null,
    createdAt: pickString(raw.createdAt, raw.created_at),
    influencerName: pickString(raw.influencerName, raw.influencer_name),
    influencerEmail: pickString(raw.influencerEmail, raw.influencer_email),
    referralLinkUrl: pickString(
      raw.referralLinkUrl,
      raw.referral_link_url,
      link.link_url,
      link.referral_url,
      link.referralLinkUrl,
    ),
    referralQrUrl: pickString(
      raw.referralQrUrl,
      raw.referral_qr_url,
      link.qr_url,
      link.qr_link,
      link.referralQrUrl,
    ),
    referralToken: pickString(raw.referralToken, raw.referral_token, link.token),
  };
};

/**
 * Build the exact POST body expected by POST /influencer/referral/codes.
 *
 * @param {Object} input
 * @returns {{
 *   tenantId: number,
 *   influencerId: number,
 *   code: string,
 *   discountType: string,
 *   discountValue: number,
 *   maxDiscountCap: number,
 *   usageLimit: number,
 *   perCustomerLimit: number,
 *   validFrom: string,
 *   validUntil: string,
 * }}
 */
export const buildCreateReferralPayload = (input = {}) => {
  const code = String(input.code ?? '').trim().toUpperCase();
  const discountType = String(input.discountType ?? 'PERCENTAGE').toUpperCase();
  const validFrom = String(input.validFrom ?? '').slice(0, 10);
  const validUntil = String(input.validUntil ?? '').slice(0, 10);

  return {
    tenantId: Number(input.tenantId),
    influencerId: Number(input.influencerId),
    code,
    discountType,
    discountValue: Number(input.discountValue),
    maxDiscountCap: Number(input.maxDiscountCap),
    usageLimit: Number(input.usageLimit),
    perCustomerLimit: Number(input.perCustomerLimit),
    validFrom,
    validUntil,
  };
};

/**
 * Fetch referral codes for the authenticated influencer.
 *
 * Supported query params (all optional):
 *   tenantId     — filter by tenant  (e.g. 1)
 *   influencerId — filter by influencer entity id
 *   status       — "ACTIVE" | "INACTIVE" | "EXPIRED"  (omit for all)
 *
 * @param {string} token - influencer accessToken
 * @param {{ tenantId?: number|string, influencerId?: number|string, status?: string }} options
 * @returns {Promise<ReturnType<typeof mapReferralCode>[]>}
 */
export const getReferralCodes = async (token, { tenantId, influencerId, status } = {}) => {
  const params = new URLSearchParams();
  if (tenantId)     params.set('tenantId',     String(tenantId));
  if (influencerId) params.set('influencerId', String(influencerId));
  if (status)       params.set('status',       status);
  const query = params.toString();

  const res = await fetch(
    `${BASE}/influencer/referral/codes${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      headers: authHeaders(token),
    },
  );
  const json = await parseResponse(res);
  const rows = Array.isArray(json.data) ? json.data : [];
  return rows.map(mapReferralCode);
};

/**
 * Fetch commission breakdown for a specific influencer entity.
 * influencerId is the `influencer_id` field from the referral codes response.
 * @param {string} token - influencer accessToken
 * @param {number} influencerId - influencer entity ID (from referral codes data)
 * @param {number|null} tenantId - optional tenant filter
 * @returns {Promise<CommissionRow[]>}
 */
export const getCommissions = async (token, influencerId, tenantId = null) => {
  const params = new URLSearchParams();
  if (tenantId) params.set('tenantId', String(tenantId));

  const res = await fetch(
    `${BASE}/influencer/${influencerId}/commission?${params}`,
    {
      method: 'GET',
      headers: authHeaders(token),
    },
  );
  const json = await parseResponse(res);
  return Array.isArray(json.data) ? json.data : [];
};

/**
 * Create a new referral code.
 *
 * Payload shape (camelCase — matches backend contract):
 * {
 *   tenantId, influencerId, code,
 *   discountType, discountValue, maxDiscountCap,
 *   usageLimit, perCustomerLimit, validFrom, validUntil
 * }
 *
 * @param {string} token - influencer accessToken
 * @param {Object} payload - raw form values; normalised via buildCreateReferralPayload
 * @returns {Promise<ReturnType<typeof mapReferralCode>|Object>}
 */
export const createReferralCode = async (token, payload) => {
  const body = buildCreateReferralPayload(payload);
  const res = await fetch(`${BASE}/influencer/referral/codes`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
  const json = await parseResponse(res);
  if (json.data && typeof json.data === 'object' && !Array.isArray(json.data)) {
    return mapReferralCode(json.data);
  }
  return json.data;
};

/**
 * Fetch the list of tenants assigned to the authenticated influencer.
 *
 * @param {string} token - influencer accessToken
 * @returns {Promise<Array<{
 *   id: number,
 *   name: string,
 *   status: string,
 *   commissionType: string,
 *   commissionValue: number,
 *   mappingStatus: string,
 * }>>}
 */
export const getTenants = async (token) => {
  const res = await fetch(`${BASE}/influencer/tenants`, {
    method: 'GET',
    headers: authHeaders(token),
  });
  const json = await parseResponse(res);
  const raw = Array.isArray(json.data?.tenants) ? json.data.tenants : [];
  return raw.map((t) => ({
    id: t.tenantId,
    name: t.tenantName,
    status: t.tenantStatus ?? 'ACTIVE',
    commissionType: t.commissionType ?? '',
    commissionValue: t.commissionValue ?? 0,
    mappingStatus: t.mappingStatus ?? 'ACTIVE',
  }));
};

export default {
  getReferralCodes,
  getCommissions,
  createReferralCode,
  getTenants,
  mapReferralCode,
  buildCreateReferralPayload,
};
