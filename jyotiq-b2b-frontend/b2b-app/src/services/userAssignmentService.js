/**
 * B2B user ↔ client assignment (delegation) API
 */

import { formatCampaignMemberMobile } from '../constants/countryCodes';
import { handleAuthError } from './authService';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/** E.164-style digits for assign API: country_code + local number (e.g. 917524807719). */
export const clientNumberFromContact = (contact) =>
    normalizeClientNumberValue(formatCampaignMemberMobile(contact));

/** Digits-only phone for API payloads and matching */
export const clientNumberFromUser = (user) => {
    if (!user) return '';
    const combined = `${user.country_code ?? ''}${user.mobile_no ?? ''}`;
    const fromCombined = String(combined).replace(/\D/g, '');
    if (fromCombined.length > 0) return fromCombined;
    return String(user.mobile_no ?? '').replace(/\D/g, '');
};

/** Normalize any client row from GET assign-clients to digits */
export const normalizeClientNumberValue = (value) => String(value ?? '').replace(/\D/g, '');

/**
 * Parse assigned-clients GET response (shape may vary by backend version).
 * @returns {Array<{ clientNumber?: string, clientName?: string }>}
 */
export const extractAssignedClientList = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    const d = payload.data;
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object') {
        if (Array.isArray(d.clients)) return d.clients;
        if (Array.isArray(d.assignedClients)) return d.assignedClients;
        if (Array.isArray(d.items)) return d.items;
    }
    if (Array.isArray(payload.clients)) return payload.clients;
    return [];
};

/**
 * GET /users/:userId/assigned-clients — clients assigned to tenant user `userId`
 */
export const getAssignedClients = async (userId) => {
    const token = getAuthItem('accessToken');
    if (!token || userId == null) return null;

    const response = await fetch(`${API_BASE_URL}/users/${userId}/assigned-clients`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
    });

    if (handleAuthError(response)) return null;

    const data = await response.json().catch(() => ({}));
    return data;
};

/**
 * POST /users/assign-clients
 * @param {number|string} userId - delegate (team member) id
 * @param {Array<{ clientNumber: string, clientName: string }>} clients
 */
export const assignClients = async (userId, clients) => {
    const token = getAuthItem('accessToken');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/users/assign-clients`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId, clients }),
    });

    if (handleAuthError(response)) return null;

    const data = await response.json().catch(() => ({}));
    return data;
};

export const isAssignClientsSuccess = (data) => {
    if (!data || typeof data !== 'object') return false;
    if (data.responseCode === '00') return true;
    if (data.success === true) return true;
    if (data.status === 'success') return true;
    if (data.ok === true) return true;
    return false;
};

export default {
    assignClients,
    getAssignedClients,
    extractAssignedClientList,
    clientNumberFromContact,
    clientNumberFromUser,
    normalizeClientNumberValue,
    isAssignClientsSuccess,
};
