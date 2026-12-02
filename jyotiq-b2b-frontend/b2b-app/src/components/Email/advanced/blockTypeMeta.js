import { CONTENT_BLOCKS } from './constants';

const EXTRA = {
  appDownload: 'blockAppDownload',
  appStore: 'blockAppStore',
  playStore: 'blockPlayStore',
};

export function getBlockTypeLabelKey(type) {
  const fromPalette = CONTENT_BLOCKS.find((b) => b.type === type);
  if (fromPalette) return fromPalette.labelKey;
  return EXTRA[type] ?? 'blockHtml';
}
