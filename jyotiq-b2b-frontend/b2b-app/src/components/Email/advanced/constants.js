/** @typedef {'title'|'paragraph'|'image'|'button'|'divider'|'spacer'|'html'|'appDownload'|'appStore'|'playStore'|'social'} BlockType */

export const DESIGN_VERSION = 1;

export const DESIGN_MARKER_REGEX = /<!--JYOTIQ_EMAIL_DESIGN:([A-Za-z0-9+/=]+)-->/;

export const DRAG_TYPES = {
  BLOCK: 'application/x-jyotiq-block-type',
  ROW_LAYOUT: 'application/x-jyotiq-row-layout',
  BLOCK_MOVE: 'application/x-jyotiq-block-id',
};

export { STORE_BADGE_IMAGES, STORE_BADGE_PREVIEW, STORE_BADGE_EMAIL } from './storeBadgeAssets';

export const DEFAULT_SETTINGS = {
  contentWidth: 600,
  contentAlign: 'center',
  backgroundColor: '#f0f2f5',
  contentBackgroundColor: '#ffffff',
  defaultFontFamily: 'Arial, Helvetica, sans-serif',
  linkColor: '#1d4ed8',
  language: 'en',
};

export const ROW_LAYOUTS = [
  { id: 'full', labelKey: 'rowFull', columns: [100] },
  { id: 'half-half', labelKey: 'rowHalf', columns: [50, 50] },
  { id: 'thirds', labelKey: 'rowThirds', columns: [33.33, 33.33, 33.34] },
  { id: 'sidebar-left', labelKey: 'rowSidebarLeft', columns: [30, 70] },
  { id: 'sidebar-right', labelKey: 'rowSidebarRight', columns: [70, 30] },
];

export const CONTENT_BLOCKS = [
  { type: 'title', labelKey: 'blockTitle', icon: 'title' },
  { type: 'paragraph', labelKey: 'blockParagraph', icon: 'paragraph' },
  { type: 'image', labelKey: 'blockImage', icon: 'image' },
  { type: 'button', labelKey: 'blockButton', icon: 'button' },
  { type: 'divider', labelKey: 'blockDivider', icon: 'divider' },
  { type: 'spacer', labelKey: 'blockSpacer', icon: 'spacer' },
  { type: 'social', labelKey: 'blockSocial', icon: 'social' },
  { type: 'html', labelKey: 'blockHtml', icon: 'html' },
];

export { SOCIAL_NETWORKS } from './socialNetworks';

export const DEFAULT_BLOCK_PROPS = {
  title: {
    text: "I'm a new title",
    level: 'h1',
    align: 'left',
    color: '#111b21',
    fontSize: 28,
    fontFamily: '',
    fontWeight: 'bold',
    fontStyle: 'normal',
    paddingTop: 16,
    paddingBottom: 8,
  },
  paragraph: {
    text: 'Start typing your message here.',
    align: 'left',
    color: '#374151',
    fontSize: 15,
    lineHeight: 1.6,
    fontFamily: '',
    fontWeight: 'normal',
    fontStyle: 'normal',
    paddingTop: 8,
    paddingBottom: 8,
  },
  image: {
    src: '',
    alt: 'Image',
    width: 100,
    href: '',
    align: 'center',
    paddingTop: 8,
    paddingBottom: 8,
  },
  button: {
    text: 'Click here',
    href: 'https://',
    align: 'center',
    backgroundColor: '#1d4ed8',
    textColor: '#ffffff',
    fontSize: 15,
    borderRadius: 6,
    paddingX: 24,
    paddingY: 12,
    paddingTop: 12,
    paddingBottom: 12,
  },
  divider: {
    color: '#e5e7eb',
    height: 1,
    widthPercent: 100,
    paddingTop: 12,
    paddingBottom: 12,
  },
  spacer: { height: 24 },
  html: {
    code: '<p style="margin:0;font-family:Arial,sans-serif;font-size:14px;color:#374151;">Custom HTML block</p>',
    paddingTop: 8,
    paddingBottom: 8,
  },
  appDownload: {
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
    headline: 'Download our app',
    showHeadline: false,
    badgeSize: 'medium',
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  appStore: {
    href: 'https://apps.apple.com/app/id000000000',
    width: 140,
    align: 'center',
    paddingTop: 8,
    paddingBottom: 8,
  },
  playStore: {
    href: 'https://play.google.com/store/apps/details?id=com.example.app',
    width: 155,
    align: 'center',
    paddingTop: 8,
    paddingBottom: 8,
  },
  social: {
    align: 'center',
    iconSize: 32,
    gap: 8,
    links: [
      { network: 'facebook', url: 'https://facebook.com/' },
      { network: 'instagram', url: 'https://instagram.com/' },
    ],
    paddingTop: 12,
    paddingBottom: 12,
  },
};
