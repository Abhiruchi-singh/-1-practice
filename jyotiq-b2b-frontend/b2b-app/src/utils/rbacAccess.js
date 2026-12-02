/**
 * RBAC sidebar visibility — reads `rbac_access` from login user (`/auth/login`).
 * Each entry: { moduleName, isVisible, accessType, accessCode }.
 */

import { getStoredUser } from './authSessionStorage.js';

/** Sidebar rail item id → API `accessCode` (normalized for lookup). */
export const RAIL_ITEM_TO_RBAC_CODE = {
  Dashboard: 'DASHBOARD',
  ClientChat: 'CRM',
  WhatsApp: 'WHATSAPP',
  Email: 'EMAIL',
  Booking: 'BOOKINGS',
  Grov_Bot: 'GROVBOT',
  CTWA: 'META_ADS',
  Reviews: 'REVIEWS',
  Content: 'CONTENT',
  Catalogue: 'CATALOGUE',
  Analytics: 'ANALYTICS',
};

/**
 * @param {string|null|undefined} code
 * @returns {string}
 */
export function normalizeRbacAccessCode(code) {
  if (code == null || code === '') return '';
  return String(code).trim().toUpperCase().replace(/\s+/g, '_');
}

/**
 * @param {object|null|undefined} user
 * @returns {Record<string, boolean>|null} `accessCode` → isVisible; null when RBAC is not configured.
 */
export function getRbacVisibilityMap(user = getStoredUser()) {
  const access = user?.rbac_access;
  if (!Array.isArray(access) || access.length === 0) return null;

  const map = {};
  for (const entry of access) {
    const code = normalizeRbacAccessCode(entry?.accessCode);
    if (!code) continue;
    map[code] = entry?.isVisible === true;
  }
  return map;
}

/**
 * Whether the user may access the main sidebar rail item (RBAC `isVisible`).
 * When `rbac_access` is absent, all items remain accessible (legacy sessions).
 *
 * @param {string} railItemId
 * @param {object|null|undefined} [user]
 * @returns {boolean}
 */
export function isRailItemRbacAllowed(railItemId, user = getStoredUser()) {
  const visibilityMap = getRbacVisibilityMap(user);
  if (!visibilityMap) return true;

  const rbacCode = RAIL_ITEM_TO_RBAC_CODE[railItemId];
  if (!rbacCode) return true;

  return visibilityMap[rbacCode] === true;
}

/** @deprecated Use {@link isRailItemRbacAllowed} */
export const isRailItemVisible = isRailItemRbacAllowed;
