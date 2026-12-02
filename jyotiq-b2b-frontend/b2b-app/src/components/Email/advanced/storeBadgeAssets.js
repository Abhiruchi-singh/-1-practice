/**
 * App Store / Google Play badge URLs.
 * Wikimedia thumbnails often return 400 — use bundled public assets + official CDNs.
 */

const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

/** Served from /public/email-badges — reliable in the visual builder on any origin. */
export const STORE_BADGE_PREVIEW = {
  appStore: `${base}email-badges/app-store-en.svg`,
  playStore: `${base}email-badges/google-play-en.png`,
};

/** HTTPS URLs that work in outgoing email HTML (no relative paths). */
export const STORE_BADGE_EMAIL = {
  appStore:
    'https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg',
  playStore:
    'https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png',
};

/** @deprecated Use STORE_BADGE_PREVIEW or STORE_BADGE_EMAIL */
export const STORE_BADGE_IMAGES = STORE_BADGE_PREVIEW;

export function getStoreBadgeSrc(store, { forEmail = false } = {}) {
  const map = forEmail ? STORE_BADGE_EMAIL : STORE_BADGE_PREVIEW;
  return store === 'android' ? map.playStore : map.appStore;
}
