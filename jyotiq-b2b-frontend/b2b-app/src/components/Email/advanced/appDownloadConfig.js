import { STORE_BADGE_PREVIEW } from './storeBadgeAssets';

/** @typedef {'both'|'ios'|'android'} AppPlatform */
/** @typedef {'storeBadges'|'logoAndBadges'|'logoOnly'} AppDownloadDisplay */

export const APP_PLATFORMS = [
  { id: 'both', labelKey: 'appPlatformBoth' },
  { id: 'ios', labelKey: 'appPlatformIos' },
  { id: 'android', labelKey: 'appPlatformAndroid' },
];

export const APP_DISPLAY_MODES = [
  {
    id: 'storeBadges',
    labelKey: 'appDisplayBadges',
    descKey: 'appDisplayBadgesDesc',
  },
  {
    id: 'logoAndBadges',
    labelKey: 'appDisplayLogoBadges',
    descKey: 'appDisplayLogoBadgesDesc',
  },
  {
    id: 'logoOnly',
    labelKey: 'appDisplayLogoOnly',
    descKey: 'appDisplayLogoOnlyDesc',
  },
];

export const BADGE_SIZE_PRESETS = {
  small: { ios: 120, android: 135 },
  medium: { ios: 140, android: 155 },
  large: { ios: 160, android: 175 },
};

export const DEFAULT_APP_DOWNLOAD_PROPS = {
  platform: 'both',
  display: 'storeBadges',
  align: 'center',
  iosUrl: '',
  androidUrl: '',
  logoSrc: '',
  logoWidth: 80,
  logoAlt: 'App logo',
  logoLinkMode: 'auto',
  logoHref: '',
  headline: '',
  showHeadline: false,
  badgeSize: 'medium',
  paddingTop: 16,
  paddingBottom: 16,
  gap: 12,
};

/** Empty form state when the insert modal opens. */
export const APP_DOWNLOAD_MODAL_INITIAL = {
  ...DEFAULT_APP_DOWNLOAD_PROPS,
  iosUrl: '',
  androidUrl: '',
  logoSrc: '',
  headline: '',
  logoHref: '',
};

export function normalizeAppDownloadProps(raw = {}) {
  const platform = ['both', 'ios', 'android'].includes(raw.platform)
    ? raw.platform
    : DEFAULT_APP_DOWNLOAD_PROPS.platform;
  const display = ['storeBadges', 'logoAndBadges', 'logoOnly'].includes(raw.display)
    ? raw.display
    : DEFAULT_APP_DOWNLOAD_PROPS.display;
  const badgeSize = BADGE_SIZE_PRESETS[raw.badgeSize]
    ? raw.badgeSize
    : DEFAULT_APP_DOWNLOAD_PROPS.badgeSize;

  return {
    ...DEFAULT_APP_DOWNLOAD_PROPS,
    ...raw,
    platform,
    display,
    badgeSize,
    showHeadline: Boolean(raw.showHeadline),
    logoWidth: Math.min(200, Math.max(40, Number(raw.logoWidth) || DEFAULT_APP_DOWNLOAD_PROPS.logoWidth)),
    gap: Math.min(32, Math.max(4, Number(raw.gap) || DEFAULT_APP_DOWNLOAD_PROPS.gap)),
    paddingTop: Math.max(0, Number(raw.paddingTop) ?? DEFAULT_APP_DOWNLOAD_PROPS.paddingTop),
    paddingBottom: Math.max(0, Number(raw.paddingBottom) ?? DEFAULT_APP_DOWNLOAD_PROPS.paddingBottom),
  };
}

export function showsIos(platform) {
  return platform === 'both' || platform === 'ios';
}

export function showsAndroid(platform) {
  return platform === 'both' || platform === 'android';
}

export function showsStoreBadges(display) {
  return display === 'storeBadges' || display === 'logoAndBadges';
}

export function showsLogo(display) {
  return display === 'logoAndBadges' || display === 'logoOnly';
}

export function getBadgeWidths(badgeSize) {
  return BADGE_SIZE_PRESETS[badgeSize] || BADGE_SIZE_PRESETS.medium;
}

export function resolveLogoHref(props) {
  const p = normalizeAppDownloadProps(props);
  if (p.logoLinkMode === 'custom' && p.logoHref?.trim()) {
    return p.logoHref.trim();
  }
  if (p.logoLinkMode === 'ios' && showsIos(p.platform)) {
    return p.iosUrl?.trim() || '#';
  }
  if (p.logoLinkMode === 'android' && showsAndroid(p.platform)) {
    return p.androidUrl?.trim() || '#';
  }
  if (p.platform === 'android') return p.androidUrl?.trim() || '#';
  if (p.platform === 'ios') return p.iosUrl?.trim() || '#';
  return p.iosUrl?.trim() || p.androidUrl?.trim() || '#';
}

export function createAppDownloadPropsFromForm(form) {
  return normalizeAppDownloadProps({
    platform: form.platform,
    display: form.display,
    align: form.align ?? 'center',
    iosUrl: String(form.iosUrl ?? '').trim(),
    androidUrl: String(form.androidUrl ?? '').trim(),
    logoSrc: form.logoSrc || '',
    logoWidth: form.logoWidth,
    logoAlt: form.logoAlt || DEFAULT_APP_DOWNLOAD_PROPS.logoAlt,
    logoLinkMode: form.logoLinkMode || 'auto',
    logoHref: form.logoHref || '',
    headline: form.headline || '',
    showHeadline: Boolean(form.showHeadline && form.headline?.trim()),
    badgeSize: form.badgeSize || 'medium',
  });
}

export { STORE_BADGE_PREVIEW as STORE_BADGE_IMAGES };
