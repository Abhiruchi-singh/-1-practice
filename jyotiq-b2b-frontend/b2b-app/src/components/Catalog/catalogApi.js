import { getAuthItem } from '../../utils/authSessionStorage.js';
import {
  getAuthHeader,
  getCatalogBaseUrl,
  getCatalogUploadUrl,
} from '../../config/apiEndpoints.js';

export const CATALOG_BASE_URL = getCatalogBaseUrl();
export const UPLOAD_URL = getCatalogUploadUrl();
export const BASIC_AUTH_HEADER = getAuthHeader();

export function getPrmotoAuth() {
  // Follow existing project pattern: Bearer token from stored user payload (tab session)
  try {
    const raw = getAuthItem('user');
    const u = raw ? JSON.parse(raw) : null;
    const token = u?.prmoto_access_token || null;
    if (token) return { type: 'bearer', value: `Bearer ${token}` };
  } catch {
    // ignore
  }
  // fallback to Basic (matches original catalogue reference implementation)
  return { type: 'basic', value: BASIC_AUTH_HEADER };
}

export function getCatalogHeaders() {
  const auth = getPrmotoAuth();
  return {
    'Content-Type': 'application/json',
    Authorization: auth.value,
  };
}

async function postJson(url, body, headers) {
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const message = (json && (json.responseMessage || json.message)) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json;
}

export async function catalogRequest(endpoint, body) {
  const url = `${CATALOG_BASE_URL}/${endpoint}`;
  const json = await postJson(url, body, getCatalogHeaders());

  if (!json || json.responseCode !== '00') {
    const msg = (json && (json.responseMessage || json.message)) || 'Something went wrong';
    throw new Error(msg);
  }
  return json;
}

/**
 * True when the API signals an empty catalogue (not a failure). Callers should show empty UI, not a toast.
 */
function isEmptyCatalogItemsResponse(json) {
  if (!json) return false;
  const code = String(json.responseCode ?? '');
  const msg = String(json.responseMessage || json.message || '').toLowerCase();
  if (code === '01' && (json.data == null || msg.includes('no item'))) return true;
  if (/no items?\s*found/.test(msg) && (json.data == null || !Array.isArray(json.data))) return true;
  return false;
}

/**
 * Load provider items. Empty or unparseable JSON on a successful HTTP response yields [] (no throw).
 * Known empty-catalogue envelopes (e.g. responseCode "01", "No Items Found") yield [] without throwing.
 * Other non-00 codes still throw so callers can toast real errors.
 */
export async function getCatalogItems(userid, provider_id) {
  const url = `${CATALOG_BASE_URL}/getItems`;
  const json = await postJson(url, { userid, provider_id }, getCatalogHeaders());
  if (!json) return [];
  if (json.responseCode === '00') {
    return Array.isArray(json.data) ? json.data : [];
  }
  if (isEmptyCatalogItemsResponse(json)) {
    return [];
  }
  const msg = json.responseMessage || json.message || 'Failed to load items';
  throw new Error(msg);
}

/**
 * True when getItemOptions signals no rows (not a failure). Callers should show empty UI, not a toast.
 */
function isEmptyCatalogItemOptionsResponse(json) {
  if (!json) return false;
  const code = String(json.responseCode ?? '');
  const msg = String(json.responseMessage || json.message || '').toLowerCase();
  if (code === '01' && (json.data == null || msg.includes('no option'))) return true;
  if (/no options?\s*found/.test(msg) && (json.data == null || !Array.isArray(json.data))) return true;
  return false;
}

/**
 * Load options for a catalogue item. Empty body → []. responseCode "01" / "No Options Found" → [].
 * Other non-00 codes throw.
 */
export async function getCatalogItemOptions(userid, item_id) {
  const url = `${CATALOG_BASE_URL}/getItemOptions`;
  const json = await postJson(url, { userid, item_id }, getCatalogHeaders());
  if (!json) return [];
  if (json.responseCode === '00') {
    return Array.isArray(json.data) ? json.data : [];
  }
  if (isEmptyCatalogItemOptionsResponse(json)) {
    return [];
  }
  const msg = json.responseMessage || json.message || 'Failed to load options';
  throw new Error(msg);
}

export async function uploadImageBase64({ base64, name }) {
  // Upload API does NOT use Authorization header
  const json = await postJson(
    UPLOAD_URL,
    { image: base64, name },
    { 'Content-Type': 'application/json' }
  );

  if (!json || json.status !== true || !json.url) {
    throw new Error('Image upload failed');
  }
  return json.url;
}

export async function fileToBase64NoPrefix(file) {
  const asDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const str = String(asDataUrl || '');
  const idx = str.indexOf('base64,');
  return idx >= 0 ? str.slice(idx + 'base64,'.length) : str;
}

export function safeUploadName(prefix, originalName) {
  const base = String(originalName || 'image')
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 80);
  return `${prefix}_${Date.now()}_${base}`;
}

