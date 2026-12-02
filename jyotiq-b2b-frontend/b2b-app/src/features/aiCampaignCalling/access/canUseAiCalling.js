import { getStoredUser } from '../../../utils/authSessionStorage.js';
import {
  AI_CALLING_ALLOWED_EMAIL_SET,
  normalizeAllowlistEmail,
} from './aiCallingAllowlist.js';

/**
 * UI-only allowlist gate. Fail closed when email is missing/malformed.
 * @returns {boolean}
 */
export function canUseAiCalling() {
  try {
    const user = getStoredUser();
    const email = normalizeAllowlistEmail(
      user?.email ?? user?.Email ?? user?.user_email ?? user?.userEmail,
    );
    if (!email) return false;
    return AI_CALLING_ALLOWED_EMAIL_SET.has(email);
  } catch {
    return false;
  }
}
