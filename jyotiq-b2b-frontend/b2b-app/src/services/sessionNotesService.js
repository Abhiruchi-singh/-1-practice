/**
 * Session notes API (B2B backend)
 * GET    /session-notes/bookings/:bookingId
 * POST   /session-notes           { bookingId, noteText }
 * PATCH or PUT /session-notes/:id  { noteText } (PUT retried if PATCH returns 405)
 * DELETE /session-notes/:id
 */

import { handleAuthError } from './authService';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/** Treat common API success codes as OK (some handlers return "0" vs "00"). */
function isSuccessResponseCode(code) {
  if (code == null) return true;
  const s = String(code);
  return s === '00' || s === '0';
}

/**
 * Notes list lives at `data` when the API wraps payloads as
 * `{ responseCode, responseMessage, data: Note[] }`.
 */
function extractNoteArray(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
    const inner = payload.data;
    if (Array.isArray(inner.notes)) return inner.notes;
    if (Array.isArray(inner.sessionNotes)) return inner.sessionNotes;
    if (Array.isArray(inner.items)) return inner.items;
  }
  if (Array.isArray(payload.notes)) return payload.notes;
  if (Array.isArray(payload.sessionNotes)) return payload.sessionNotes;
  return [];
}

/**
 * Map API note row (snake_case) to the shape used in the UI.
 * @see GET/POST envelopes: `{ responseCode, responseMessage, data }`
 */
export function normalizeSessionNoteRow(row) {
  if (!row || typeof row !== 'object') return null;
  if (row.is_deleted === 1 || row.is_deleted === true) return null;

  const raw =
    row.note_text ??
    row.noteText ??
    row.content ??
    row.note ??
    row.notes ??
    row.text ??
    row.body ??
    '';
  const content = typeof raw === 'string' ? raw : String(raw ?? '');
  const id = row.id ?? row.sessionNoteId ?? row.note_id;
  if (id == null) return null;

  return {
    id,
    bookingId: row.bookingId ?? row.booking_id ?? null,
    content,
    createdBy: row.createdBy ?? row.created_by ?? null,
    createdAt: row.createdAt ?? row.created_at ?? null,
    updatedAt: row.updatedAt ?? row.updated_at ?? null,
    isDeleted: row.is_deleted === 1 || row.is_deleted === true,
  };
}

async function requestJson(method, path, body) {
  const token = getAuthItem('accessToken');
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (token && handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const text = await response.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
  }

  if (!response.ok) {
    const msg =
      (json &&
        (json.responseMessage || json.message || json.error)) ||
      text ||
      `${response.status} ${response.statusText}`;
    const err = new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    err.status = response.status;
    throw err;
  }

  if (!text) return null;

  /* API uses HTTP success + `responseCode` (e.g. "00") for business outcome */
  if (json && json.responseCode != null && !isSuccessResponseCode(json.responseCode)) {
    const err = new Error(
      json.responseMessage ||
        json.message ||
        'Request failed',
    );
    err.status = response.status;
    throw err;
  }

  return json;
}

/**
 * @param {number|string} bookingId
 * @returns {Promise<Array<ReturnType<typeof normalizeSessionNoteRow>>>}
 */
export async function fetchSessionNotesByBooking(bookingId) {
  const json = await requestJson(
    'GET',
    `/session-notes/bookings/${encodeURIComponent(bookingId)}`,
    undefined,
  );
  return extractNoteArray(json)
    .map(normalizeSessionNoteRow)
    .filter(Boolean);
}

/**
 * @param {{ bookingId: number|string, content: string }} payload — `content` is sent as API field `noteText`
 * @returns {Promise<ReturnType<typeof normalizeSessionNoteRow>|null>} normalized created note from `data`
 */
export async function createSessionNote({ bookingId, content }) {
  const noteText = String(content ?? '').trim();
  const json = await requestJson('POST', '/session-notes', {
    bookingId: Number(bookingId),
    noteText,
  });
  const row = json?.data;
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    return normalizeSessionNoteRow(row);
  }
  return null;
}

/**
 * @param {number|string} noteId
 * @param {{ content: string }} payload — `content` is sent as `noteText` + `note_text`
 */
export async function updateSessionNote(noteId, { content }) {
  const noteText = String(content ?? '').trim();
  const path = `/session-notes/${encodeURIComponent(noteId)}`;
  const body = { noteText, note_text: noteText };

  try {
    return await requestJson('PATCH', path, body);
  } catch (e) {
    if (e?.status === 405 || e?.status === 404) {
      return await requestJson('PUT', path, body);
    }
    throw e;
  }
}

/**
 * @param {number|string} noteId
 */
export async function deleteSessionNote(noteId) {
  return requestJson(
    'DELETE',
    `/session-notes/${encodeURIComponent(noteId)}`,
    undefined,
  );
}

export default {
  fetchSessionNotesByBooking,
  createSessionNote,
  updateSessionNote,
  deleteSessionNote,
  normalizeSessionNoteRow,
};
