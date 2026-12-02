/**
 * Notifications API Service
 * Endpoints:
 * - GET   /notifications/me?limit&offset
 * - GET   /notifications/me/unread-count
 * - PATCH /notifications/:id/seen
 */

import { handleAuthError } from './authService';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

function getAuthHeaders() {
  const token = getAuthItem('accessToken');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function safeJson(response) {
  if (response.status === 304) return { notModified: true };
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function assertOkPayload(payload) {
  if (!payload) return;
  if (payload.responseCode && payload.responseCode !== '00') {
    const msg = payload.responseMessage || 'Request failed';
    throw new Error(msg);
  }
}

export async function fetchMyNotifications({ limit = 20, offset = 0 } = {}) {
  const query = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  const url = `${API_BASE_URL}/notifications/me?${query.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
    cache: 'no-store',
  });

  if (handleAuthError(response)) return null;
  const data = await safeJson(response);
  assertOkPayload(data);
  return data;
}

export async function fetchUnreadCount() {
  const url = `${API_BASE_URL}/notifications/me/unread-count`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
    cache: 'no-store',
  });

  if (handleAuthError(response)) return null;
  const data = await safeJson(response);
  assertOkPayload(data);
  return data;
}

export async function markNotificationSeen(notificationId) {
  if (notificationId === undefined || notificationId === null || notificationId === '') {
    throw new Error('notificationId is required');
  }

  const url = `${API_BASE_URL}/notifications/${notificationId}/seen`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    cache: 'no-store',
    // Some backends reject PATCH with Content-Type JSON + empty body.
    body: JSON.stringify({}),
  });

  if (handleAuthError(response)) return null;
  const data = await safeJson(response);
  assertOkPayload(data);
  return data;
}

export default {
  fetchMyNotifications,
  fetchUnreadCount,
  markNotificationSeen,
};

