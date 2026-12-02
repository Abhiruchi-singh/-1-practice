import { getAuthItem } from '../../utils/authSessionStorage.js';
import { getProductCatalogBaseUrl } from '../../utils/productCatalogBaseUrl.js';
import { getCurrentTenantDefaults } from '../../constants/tenantDefaults.js';
import {
  mapCatalogService,
  mapPublicCatalogResponse,
} from '../Booking/manualBookingCatalog.js';
import { getProductCatalogDirectBaseUrl } from '../../utils/productCatalogBaseUrl.js';
import {
  addCachedSubService,
  getCachedSubServices,
  removeCachedSubService,
  setCachedSubServices,
} from './catalogue3SubServiceCache.js';
import {
  extractProvidersForSubService,
  isChildOfService,
  mergeServicesById,
} from './catalogue3Utils.js';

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

  // Stale 304 with empty body — retry once with cache-bust (common after POST + GET)
  if ((res.status === 304 || !json) && !options._retried) {
    const sep = url.includes('?') ? '&' : '?';
    return request(`${url}${sep}_=${Date.now()}`, { ...options, _retried: true });
  }

  if (!res.ok && res.status !== 304) {
    const msg = (json && (json.responseMessage || json.message)) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (json && json.responseCode && json.responseCode !== '00') {
    const msg = json.responseMessage || json.message || 'Something went wrong';
    throw new Error(msg);
  }
  return json;
}

// ── Services (top-level + sub-services via same POST) ─────────────────────────

export async function getServices(status = 'ACTIVE') {
  const tenantId = getTenantId();
  return request(`${getProductCatalogBaseUrl()}/services/tenants/${tenantId}?status=${status}`);
}

export async function getSubServices(serviceId, parentId, status = 'ACTIVE') {
  return request(
    `${getProductCatalogBaseUrl()}/subservices/service/${serviceId}?parentId=${parentId}&status=${status}`,
  );
}

/**
 * List sub-services for a parent service.
 * Primary: GET /subservices/service/{id}?parentId={id} (backend contract).
 * Fallback: filter tenant services where parent_id matches (if API returns flat list).
 */
export async function listSubServices(parentServiceId, status = 'ACTIVE') {
  const pid = String(parentServiceId);
  const cached = getCachedSubServices(pid);

  const [subRes, tenantRes] = await Promise.all([
    getSubServices(pid, pid, status).catch(() => ({ data: [], responseCode: '00' })),
    getServices(status).catch(() => ({ data: [], responseCode: '00' })),
  ]);

  const fromSubEndpoint = Array.isArray(subRes?.data) ? subRes.data : [];
  const tenantList = Array.isArray(tenantRes?.data) ? tenantRes.data : [];
  const fromTenant = tenantList.filter((s) => isChildOfService(s, pid));

  const data = mergeServicesById([...cached, ...fromSubEndpoint, ...fromTenant]);

  if (data.length) {
    setCachedSubServices(pid, data);
  }

  return {
    responseCode: subRes?.responseCode ?? tenantRes?.responseCode ?? '00',
    responseMessage: subRes?.responseMessage ?? tenantRes?.responseMessage,
    data,
  };
}

export async function createService(payload) {
  const res = await request(`${getProductCatalogBaseUrl()}/services`, {
    method: 'POST',
    body: JSON.stringify({ tenantId: getTenantId(), ...payload }),
  });
  const parentId = payload?.parentId;
  if (parentId != null && parentId !== '' && res?.data) {
    addCachedSubService(parentId, res.data);
  }
  return res;
}

/** Create sub-service per backend contract (POST /services, parentId, mode SOLO). */
export async function createSubService(parentServiceId, fields) {
  const payload = {
    parentId: String(parentServiceId),
    externalId: fields.externalId,
    name: fields.name,
    description: fields.description ?? null,
    icon: fields.icon ?? null,
    catalogType: 'BOOKING',
    mode: 'SOLO',
    sortOrder: Number(fields.sortOrder) || 1,
    discountType: null,
    discountValue: 0,
    discountLabel: null,
  };
  return createService(payload);
}

export async function deleteService(serviceId, parentServiceId = null) {
  const res = await request(`${getProductCatalogBaseUrl()}/services/${serviceId}`, { method: 'DELETE' });
  if (parentServiceId != null) {
    removeCachedSubService(parentServiceId, serviceId);
  }
  return res;
}

export async function updateService(serviceId, payload) {
  return request(`${getProductCatalogBaseUrl()}/services/${serviceId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// ── Providers ─────────────────────────────────────────────────────────────────

export async function getProviders(status = 'ACTIVE') {
  const tenantId = getTenantId();
  return request(`${getProductCatalogBaseUrl()}/providers/tenants/${tenantId}?status=${status}`);
}

export async function createProvider(payload) {
  return request(`${getProductCatalogBaseUrl()}/providers`, {
    method: 'POST',
    body: JSON.stringify({ tenantId: getTenantId(), ...payload }),
  });
}

export async function assignProviderToService(serviceId, { providerId, sortOrder = 1 }) {
  return request(`${getProductCatalogBaseUrl()}/services/${serviceId}/providers/assign`, {
    method: 'POST',
    body: JSON.stringify({ providerId: String(providerId), sortOrder }),
  });
}

/**
 * Providers for a specific service/sub-service.
 * No dedicated list endpoint — derived from GET .../services/{id}/variants
 * (unique providerId / embedded provider) plus nested providers on sub-service if present.
 */
export async function getProvidersForService(
  serviceId,
  { status = 'ACTIVE', subService = null, assignedProviderIds = [] } = {},
) {
  const [variantsRes, allProvidersRes] = await Promise.all([
    getVariants(serviceId, { status }),
    getProviders(status),
  ]);
  const variants = Array.isArray(variantsRes?.data) ? variantsRes.data : [];
  const allProviders = Array.isArray(allProvidersRes?.data) ? allProvidersRes.data : [];
  const data = extractProvidersForSubService({
    variants,
    allProviders,
    subService,
    assignedProviderIds,
  });
  return {
    ...variantsRes,
    data,
  };
}

// ── Variants ──────────────────────────────────────────────────────────────────

export async function getVariants(serviceId, { status = 'ACTIVE', providerId } = {}) {
  const params = new URLSearchParams({ status });
  if (providerId != null && providerId !== '') {
    params.set('providerId', String(providerId));
  }
  return request(`${getProductCatalogBaseUrl()}/services/${serviceId}/variants?${params.toString()}`);
}

export async function createVariant(serviceId, payload) {
  return request(`${getProductCatalogBaseUrl()}/services/${serviceId}/variants`, {
    method: 'POST',
    body: JSON.stringify({ tenantId: getTenantId(), serviceId: String(serviceId), ...payload }),
  });
}

export async function updateVariant(variantId, payload) {
  return request(`${getProductCatalogBaseUrl()}/variants/${variantId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// ── Offers ────────────────────────────────────────────────────────────────────

export async function getOffers() {
  const tenantId = getTenantId();
  return request(`${getProductCatalogBaseUrl()}/offers/tenants/${tenantId}`);
}

export async function createOffer(payload) {
  return request(`${getProductCatalogBaseUrl()}/offers`, {
    method: 'POST',
    body: JSON.stringify({ tenantId: getTenantId(), ...payload }),
  });
}

/** POST /offers/tenants/{tenantId}/{offerId}/status — update validity + status only. */
export async function updateOfferStatus(offerId, payload) {
  const tenantId = getTenantId();
  const id = String(offerId ?? '').trim();
  if (!id) throw new Error('Offer id is required');
  return request(`${getProductCatalogBaseUrl()}/offers/tenants/${tenantId}/${id}/status`, {
    method: 'POST',
    body: JSON.stringify({
      validFrom: payload.validFrom,
      validUntil: payload.validUntil,
      status: payload.status,
    }),
  });
}

// ── Public catalog (manual booking / storefront) ─────────────────────────────

/** GET /public/tenants/{tenantId} — services with nested variants for booking. */
export async function getPublicTenantCatalog(tenantId = getTenantId()) {
  return request(`${getProductCatalogDirectBaseUrl()}/public/tenants/${tenantId}`);
}

/** @deprecated Use mapPublicCatalogResponse from manualBookingCatalog.js */
export function normalizePublicCatalogServices(
  response,
  defaultCurrencyCode = getCurrentTenantDefaults().currencyCode,
) {
  return mapPublicCatalogResponse(response, defaultCurrencyCode);
}

export { mapCatalogService, mapPublicCatalogResponse };
