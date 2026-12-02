/**
 * Session-scoped auth payload (per browser tab). Use this instead of localStorage
 * for login state so different tabs can hold different sessions.
 *
 * Keys must stay in sync with authService and route guards.
 */
export const AUTH_SESSION_KEYS = [
  'accessToken',
  'user',
  'business',
  'entitlements',
  'subscriptionStatus',
  'karmeq_id',
];

export function getAuthItem(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setAuthItem(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* quota / private mode */
  }
}

export function removeAuthItem(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Remove all keys used for the logged-in session in this tab. */
export function clearAuthSession() {
  for (const key of AUTH_SESSION_KEYS) {
    removeAuthItem(key);
  }
}

/** Parsed user object from session (login stores `user` JSON). */
export function getStoredUser() {
  try {
    const raw = getAuthItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/** Role string from login response (`data.user.role`), or empty if missing. */
export function getUserRole() {
  const role = getStoredUser()?.role;
  return typeof role === 'string' ? role.trim() : '';
}

/** True when the logged-in user has admin role (e.g. `role: "admin"` from /auth/login). */
export function isAdminUser() {
  return getUserRole().toLowerCase() === 'admin';
}

/** Parsed tenant/business object from session (`/tenants/my` stored as `business`). */
export function getStoredBusiness() {
  try {
    const raw = getAuthItem('business');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * One-time move from pre-sessionStorage builds so users stay signed in
 * after deploy. Prefer existing sessionStorage if both are set.
 */
export function migrateAuthFromLocalStorage() {
  if (typeof window === 'undefined') return;
  try {
    for (const key of AUTH_SESSION_KEYS) {
      const legacy = localStorage.getItem(key);
      if (legacy == null) continue;
      if (sessionStorage.getItem(key) == null) {
        sessionStorage.setItem(key, legacy);
      }
      localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}
