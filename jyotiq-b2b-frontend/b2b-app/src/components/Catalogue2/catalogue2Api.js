import { getAuthItem } from '../../utils/authSessionStorage.js';
import { getAstrologyBaseUrl, getJyotiqUploadUrl } from '../../config/apiEndpoints.js';

export const ASTROLOGY_BASE_URL = getAstrologyBaseUrl();

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  try {
    const raw = getAuthItem('accessToken');
    if (raw) headers.Authorization = `Bearer ${raw}`;
  } catch { /* ignore */ }
  return headers;
}

function getTenantId() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    return b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1;
  } catch {
    return 1;
  }
}

async function request(url, options = {}) {
  const res = await fetch(url, { ...options, headers: getAuthHeaders() });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }

  if (!res.ok) {
    const msg = (json && (json.responseMessage || json.message)) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (json && json.responseCode && json.responseCode !== '00') {
    const msg = json.responseMessage || json.message || 'Something went wrong';
    throw new Error(msg);
  }
  return json;
}

// ── Services ──────────────────────────────────────────────────────────────────

export async function getServices(status = 'ACTIVE') {
  const tenantId = getTenantId();
  return request(`${ASTROLOGY_BASE_URL}/services/tenants/${tenantId}?status=${status}`);
}

export async function getServiceById(serviceId) {
  return request(`${ASTROLOGY_BASE_URL}/services/${serviceId}`);
}

export async function createService({ serviceName, description, icon }) {
  const tenantId = getTenantId();
  return request(`${ASTROLOGY_BASE_URL}/services`, {
    method: 'POST',
    body: JSON.stringify({ tenantId, serviceName, description, icon }),
  });
}

// ── Durations ─────────────────────────────────────────────────────────────────

export async function getDurationsByService(serviceId) {
  return request(`${ASTROLOGY_BASE_URL}/durations/services/${serviceId}`);
}

export async function createDuration({ serviceId, durationMinutes }) {
  return request(`${ASTROLOGY_BASE_URL}/durations`, {
    method: 'POST',
    body: JSON.stringify({ serviceId, durationMinutes }),
  });
}

export async function deleteDuration(durationId) {
  return request(`${ASTROLOGY_BASE_URL}/durations/${durationId}`, { method: 'DELETE' });
}

// ── Pricing ───────────────────────────────────────────────────────────────────

export async function getPricingByService(serviceId) {
  return request(`${ASTROLOGY_BASE_URL}/pricing/services/${serviceId}`);
}

export async function upsertPricing({ serviceId, durationId, astrologerUserId = null, price, currencyCode = 'INR' }) {
  return request(`${ASTROLOGY_BASE_URL}/pricing`, {
    method: 'POST',
    body: JSON.stringify({ serviceId, durationId, astrologerUserId, price, currencyCode }),
  });
}

// ── Upload ────────────────────────────────────────────────────────────────────

const UPLOAD_BASE_URL = getJyotiqUploadUrl();

export async function uploadImage(fileDataUri) {
  const res = await fetch(UPLOAD_BASE_URL, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ file_type: 'image', file_data: fileDataUri }),
  });

  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }

  if (!res.ok) {
    throw new Error((json && (json.responseMessage || json.message)) || `Upload failed (${res.status})`);
  }
  if (!json || json.responseCode !== '00' || !json.data?.url) {
    throw new Error(json?.responseMessage || 'Image upload failed');
  }
  return json.data.url;
}

export function fileToDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
