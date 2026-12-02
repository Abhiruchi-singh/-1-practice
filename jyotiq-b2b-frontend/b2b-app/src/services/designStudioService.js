import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../config/apiEndpoints.js';

const BASE = `${getB2bApiBaseUrl()}/design-studio`;
const UPLOAD_URL = `${getB2bApiBaseUrl()}/upload`;

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getAuthItem('accessToken')}`,
  'x-tenant-id': String(getStoredBusiness()?.id ?? ''),
});

/** Shared fetch wrapper — throws a structured error on non-OK responses */
const request = async (method, url, body) => {
  const res = await fetch(url, {
    method,
    headers: getHeaders(),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg = data?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return data;
};

// ─── Upload ───────────────────────────────────────────────────────────────────

/**
 * Uploads an image file as base64 to the CDN.
 * @param {string} base64DataUrl  e.g. "data:image/png;base64,..."
 * @returns {Promise<string>}  Public CDN URL
 */
export const uploadImageFile = async (base64DataUrl) => {
  const data = await request('POST', UPLOAD_URL, {
    file_type: 'image',
    file_data: base64DataUrl,
  });
  const url = data?.data?.url;
  if (!url) throw new Error('Upload succeeded but no URL returned');
  return url;
};

// ─── Generation ───────────────────────────────────────────────────────────────

/**
 * Initiates a new campaign generation run.
 * @param {{ input_type: 'prompt'|'image_prompt'|'draft', raw_text: string, channel: string, image_url?: string }} payload
 * @returns {Promise<{ threadUuid: string, status: string }>}
 */
export const generateCampaign = async (payload) => {
  const data = await request('POST', `${BASE}/generate`, payload);
  return data?.data;
};

/**
 * Polls the status of a generation thread.
 * @param {string} threadUuid
 * @returns {Promise<{ threadUuid, status, clarifying_questions, composed_template, error_message }>}
 */
export const getGenerationStatus = async (threadUuid) => {
  const data = await request('GET', `${BASE}/status/${threadUuid}`);
  return data?.data;
};

/**
 * Submits answers to clarifying questions, resuming graph execution.
 * @param {string} threadUuid
 * @param {{ question_id: string, answer: string }[]} answers
 */
export const resumeGeneration = async (threadUuid, answers) => {
  const data = await request('POST', `${BASE}/resume/${threadUuid}`, { answers });
  return data?.data;
};

/**
 * Triggers a targeted refinement of an existing generation.
 * @param {string} threadUuid
 * @param {{ aspect: 'text'|'image'|'all', feedback: string, specific_changes?: string }} retryPayload
 */
export const retryCampaign = async (threadUuid, retryPayload) => {
  const data = await request('POST', `${BASE}/retry/${threadUuid}`, retryPayload);
  return data?.data;
};

// ─── Thread History ───────────────────────────────────────────────────────────

/**
 * Fetches paginated thread history sorted by created_at DESC.
 * Each item contains the full composed_template.
 * @param {number} page
 * @param {number} limit
 */
export const getThreadHistory = async (page = 1, limit = 10) => {
  const data = await request('GET', `${BASE}/threads?page=${page}&limit=${limit}`);
  return data?.data;
};

// ─── Business Pillars ─────────────────────────────────────────────────────────

/**
 * Loads the brand profile for the current tenant.
 * Backend resolves the profile via x-tenant-id — no ID needed in the URL.
 */
export const getBusinessPillars = async () => {
  const data = await request('GET', `${BASE}/pillars`);
  return data?.data;
};

/**
 * Saves / overwrites the brand profile for the current tenant.
 * @param {object} payload  Full pillars payload (industry, brandTone, etc.)
 */
export const upsertBusinessPillars = async (payload) => {
  const data = await request('PUT', `${BASE}/pillars`, payload);
  return data?.data;
};
