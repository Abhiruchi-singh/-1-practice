/**
 * B2B file upload (JSON body with base64 data URL), same host as auth/tenant APIs.
 */

import { handleAuthError } from './authService';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Read a File as a full data URL (e.g. data:image/jpeg;base64,...).
 * @param {File} file
 * @returns {Promise<string>}
 */
export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * POST /upload — expects `file_data` as a full data URL string (e.g. from FileReader.readAsDataURL).
 * @param {string} fileDataUrl - e.g. data:image/jpeg;base64,... or data:application/pdf;base64,...
 * @param {string} fileType - API file_type, e.g. image | pdf | video | excel
 * @returns {Promise<{ ok: boolean, status: number, data: object }>}
 */
export async function uploadB2bFileDataUrl(fileDataUrl, fileType) {
  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('You are not signed in. Please log in again.');
  }
  if (!fileDataUrl || typeof fileDataUrl !== 'string' || !fileDataUrl.includes('base64')) {
    throw new Error('Invalid file data.');
  }
  const normalizedType = String(fileType || '').trim().toLowerCase();
  if (!normalizedType) {
    throw new Error('File type is required.');
  }

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      file_type: normalizedType,
      file_data: fileDataUrl,
    }),
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  return { ok: response.ok, status: response.status, data };
}

/**
 * POST /upload — expects `file_data` as a full data URL string (e.g. from FileReader.readAsDataURL).
 * @param {string} fileDataUrl - e.g. data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,...
 * @returns {Promise<{ ok: boolean, status: number, data: object }>}
 */
export async function uploadExcelDataUrl(fileDataUrl) {
  return uploadB2bFileDataUrl(fileDataUrl, 'excel');
}

export function isB2bUploadSuccess({ ok, data }) {
  if (!ok) return false;
  if (data && typeof data.responseCode === 'string') {
    return data.responseCode === '00';
  }
  if (data && typeof data.success === 'boolean') {
    return data.success;
  }
  return ok;
}

export function getB2bUploadMessage(data) {
  if (!data || typeof data !== 'object') return '';
  const nested = data.data && typeof data.data === 'object' ? data.data : null;
  return (
    data.responseMessage ||
    (nested && nested.message) ||
    data.message ||
    data.error ||
    (data.data && typeof data.data === 'string' ? data.data : '') ||
    ''
  );
}

/**
 * GET /upload/tenant/:tenantId/media — list tenant media (paginated).
 * Backend accepts pageIndex + recordPerPage (query string or JSON body).
 * @param {{ tenantId?: number|string, pageIndex?: string|number, recordPerPage?: string|number }} [options]
 * @returns {Promise<object>}
 */
export async function fetchTenantMedia({
  tenantId,
  pageIndex = '1',
  recordPerPage = '20',
  fileType,
} = {}) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('You are not signed in. Please log in again.');
  }

  const payload = {
    pageIndex: String(pageIndex),
    recordPerPage: String(recordPerPage),
  };
  if (fileType) {
    payload.file_type = String(fileType).toLowerCase();
  }
  const query = new URLSearchParams(payload);
  const url = `${API_BASE_URL}/upload/tenant/${encodeURIComponent(resolvedId)}/media?${query.toString()}`;

  console.log('🚀 Request: GET /upload/tenant/:tenantId/media', {
    tenantId: resolvedId,
    ...payload,
  });

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  console.log('📥 Response: GET /upload/tenant/:tenantId/media', data);
  return data;
}

export function isTenantMediaSuccess(data) {
  if (!data || typeof data !== 'object') return false;
  return data.responseCode === '00' || data.responseCode === 0;
}

/** Extract media rows from a tenant media list response. */
export function parseTenantMediaItems(data) {
  if (!data || typeof data !== 'object') return [];
  const root = data.data;
  if (Array.isArray(root)) return root;
  if (root && typeof root === 'object') {
    for (const key of ['items', 'media', 'records', 'list', 'rows']) {
      if (Array.isArray(root[key])) return root[key];
    }
  }
  return [];
}

/** Public URL from a tenant media list row. */
export function getTenantMediaItemUrl(item) {
  if (!item || typeof item !== 'object') return '';
  return String(
    item.url || item.mediaUrl || item.image_url || item.file_url || item.path || '',
  ).trim();
}

/** Display label from a tenant media list row. */
export function getTenantMediaItemLabel(item, fallback = 'Image') {
  if (!item || typeof item !== 'object') return fallback;
  const label = item.name || item.file_name || item.fileName || item.title || '';
  return String(label).trim() || fallback;
}

/** Pagination hints from a tenant media list response. */
export function getTenantMediaPagination(data) {
  const root = data?.data;
  if (!root || typeof root !== 'object' || Array.isArray(root)) {
    return { pageIndex: 1, totalPages: 1, totalItems: 0 };
  }
  return {
    pageIndex: Number(root.pageIndex || root.currentPage || 1),
    totalPages: Number(root.totalPages || root.total_pages || 1),
    totalItems: Number(root.totalItems || root.total_records || root.totalCount || 0),
  };
}

/** Public URL from a successful /upload response. */
export function getB2bUploadedUrl(data) {
  if (!data || typeof data !== 'object') return '';
  const nested = data.data;
  if (nested && typeof nested === 'object') {
    return String(
      nested.url || nested.mediaUrl || nested.video_url || nested.image_url || '',
    ).trim();
  }
  return String(data.url || data.mediaUrl || data.video_url || data.image_url || '').trim();
}
