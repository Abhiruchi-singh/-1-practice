/**
 * Session-scoped auth payload for influencer users.
 * Completely isolated from the main B2B user session keys.
 * All keys use the "influencer_" prefix to prevent collisions.
 */

export const INFLUENCER_TOKEN_KEY = 'influencer_accessToken';
export const INFLUENCER_USER_KEY  = 'influencer_user';
export const INFLUENCER_ID_KEY    = 'influencer_id'; // user.id from login response

export const INFLUENCER_SESSION_KEYS = [
  INFLUENCER_TOKEN_KEY,
  INFLUENCER_USER_KEY,
  INFLUENCER_ID_KEY,
];

export function getInfluencerItem(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setInfluencerItem(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* quota / private mode */
  }
}

export function removeInfluencerItem(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function clearInfluencerSession() {
  for (const key of INFLUENCER_SESSION_KEYS) {
    removeInfluencerItem(key);
  }
}

export function getInfluencerToken() {
  return getInfluencerItem(INFLUENCER_TOKEN_KEY);
}

export function getInfluencerUser() {
  try {
    const raw = getInfluencerItem(INFLUENCER_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/** Returns the influencer's numeric user ID stored at login (data.user.id). */
export function getInfluencerId() {
  const raw = getInfluencerItem(INFLUENCER_ID_KEY);
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}
