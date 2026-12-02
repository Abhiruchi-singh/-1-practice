/** Visual tokens for the email canvas (editor chrome uses Jyotiq brand blue). */

export const BRAND = {
  blue: '#1d4ed8',
  blueHover: '#1e40af',
  blueDark: '#1e3a8a',
  blueLight: '#eff6ff',
  blueMuted: '#dbeafe',
  blueBorder: '#bfdbfe',
  blueBorderStrong: '#93c5fd',
  blueText: '#1e40af',
};

export const CANVAS = {
  workspace: '#e8eaed',
  stageShadow: '0 8px 32px rgba(15, 23, 42, 0.12), 0 2px 8px rgba(15, 23, 42, 0.06)',
  toolbarBg: '#ffffff',
  toolbarBorder: '#e5e7eb',
};

export const EDITOR_ACCENT = {
  primary: BRAND.blue,
  primaryHover: BRAND.blueHover,
  light: BRAND.blueLight,
  lightBorder: BRAND.blueBorder,
  dropBorder: BRAND.blueBorder,
  dropBorderActive: BRAND.blue,
  dropBg: BRAND.blueLight,
  dropBgActive: BRAND.blueMuted,
  dropText: BRAND.blueText,
  rowHover: BRAND.blueLight,
  rowSelectedTint: 'rgba(239, 246, 255, 0.65)',
  selectionRing: BRAND.blue,
  blockSelection: BRAND.blue,
  iconInactiveBg: BRAND.blueMuted,
};
