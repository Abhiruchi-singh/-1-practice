import { getAuthItem } from '../../utils/authSessionStorage.js';
import { getCatalogCustomizerBaseUrl } from '../../utils/catalogCustomizerBaseUrl.js';

function getAccessToken() {
  try {
    let raw = getAuthItem('accessToken');
    if (!raw) return null;
    raw = String(raw).trim();
    if (raw.startsWith('"') && raw.endsWith('"')) {
      try {
        raw = JSON.parse(raw);
      } catch {
        /* keep raw */
      }
    }
    if (String(raw).toLowerCase().startsWith('bearer ')) {
      return String(raw).slice(7).trim();
    }
    return String(raw);
  } catch {
    return null;
  }
}

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function getTenantId() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    return String(b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1);
  } catch {
    return '1';
  }
}

export const DEFAULT_CATALOG_ID = '1';

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: { ...getAuthHeaders(), ...(options.headers || {}) },
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if ((res.status === 304 || !json) && !options._retried) {
    const sep = url.includes('?') ? '&' : '?';
    return request(`${url}${sep}_=${Date.now()}`, { ...options, _retried: true });
  }

  if (!res.ok && res.status !== 304) {
    const msg = (json && (json.responseMessage || json.message)) || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.responseCode = json?.responseCode;
    throw err;
  }

  return json;
}

function base() {
  return getCatalogCustomizerBaseUrl();
}

function assertSuccess(json) {
  if (json && json.responseCode && json.responseCode !== '00') {
    const err = new Error(json.responseMessage || json.message || 'Something went wrong');
    err.responseCode = json.responseCode;
    throw err;
  }
  return json;
}

/** GET theme config only (no flows). */
export async function getConfig(tenantId = getTenantId(), catalogId = DEFAULT_CATALOG_ID) {
  const json = await request(`${base()}/tenants/${tenantId}/catalogs/${catalogId}/config`);
  return assertSuccess(json);
}

/** GET theme + all flows with steps — primary load endpoint. */
export async function getFullConfig(tenantId = getTenantId(), catalogId = DEFAULT_CATALOG_ID) {
  const json = await request(`${base()}/tenants/${tenantId}/catalogs/${catalogId}/config/full`);
  return assertSuccess(json);
}

/** POST — create config for a catalog (first time only). */
export async function createConfig(catalogId, payload) {
  const json = await request(`${base()}/catalogs/${catalogId}/config`, {
    method: 'POST',
    body: JSON.stringify({ tenantId: getTenantId(), ...payload }),
  });
  return assertSuccess(json);
}

/** PUT — update theme / branding fields. */
export async function updateConfig(configId, payload) {
  const json = await request(`${base()}/configs/${configId}`, {
    method: 'PUT',
    body: JSON.stringify({ tenantId: getTenantId(), ...payload }),
  });
  return assertSuccess(json);
}

/** GET all flows for a config. */
export async function getFlows(configId) {
  const json = await request(`${base()}/configs/${configId}/flows`);
  return assertSuccess(json);
}

/** POST — create a flow with steps. */
export async function createFlow(configId, payload) {
  const json = await request(`${base()}/configs/${configId}/flows`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return assertSuccess(json);
}

/** GET a single flow with steps. */
export async function getFlow(flowId) {
  const json = await request(`${base()}/flows/${flowId}`);
  return assertSuccess(json);
}

/** PUT — replace/update an entire flow (must include full steps array). */
export async function updateFlow(configId, flowId, payload) {
  const json = await request(`${base()}/configs/${configId}/flows/${flowId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return assertSuccess(json);
}

/** DELETE a flow. */
export async function deleteFlow(configId, flowId) {
  const json = await request(`${base()}/configs/${configId}/flows/${flowId}`, {
    method: 'DELETE',
  });
  return assertSuccess(json);
}

/** PATCH — update a single step. */
export async function updateStep(flowId, stepOrder, payload) {
  const json = await request(`${base()}/flows/${flowId}/steps/${stepOrder}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return assertSuccess(json);
}

/** GET step render payload (same data the customer catalogue app uses). */
export async function getStepRender(flowId, stepOrder) {
  const json = await request(`${base()}/flows/${flowId}/steps/${stepOrder}/render`);
  return assertSuccess(json);
}
