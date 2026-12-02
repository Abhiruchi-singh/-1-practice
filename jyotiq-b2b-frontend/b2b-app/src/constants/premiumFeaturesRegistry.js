/**
 * Registry of purchasable premium add-on features (payment + entitlement gate).
 * Add new entries here when introducing more premium capabilities.
 */

import {
  FOOTER_ADDON_FEATURE,
  WATERMARK_ADDON_FEATURE,
  PORTUGUESE_LANGUAGE_ADDON,
  SPANISH_LANGUAGE_ADDON,
  ADDON_FEATURE_KEYS,
  getPremiumLanguageAddon,
} from './addonFeatures.js';

/** @type {Record<string, import('./addonFeatures.js').FOOTER_ADDON_FEATURE>} */
export const PREMIUM_FEATURE_REGISTRY = {
  [ADDON_FEATURE_KEYS.FOOTER]: FOOTER_ADDON_FEATURE,
  [ADDON_FEATURE_KEYS.WATERMARK]: WATERMARK_ADDON_FEATURE,
  [ADDON_FEATURE_KEYS.LANGUAGE_PT]: PORTUGUESE_LANGUAGE_ADDON,
  [ADDON_FEATURE_KEYS.LANGUAGE_ES]: SPANISH_LANGUAGE_ADDON,
};

/** All registered premium feature configs (for docs / iteration). */
export const ALL_PREMIUM_FEATURES = Object.values(PREMIUM_FEATURE_REGISTRY);

/**
 * @param {string} featureKey - ADDON_FEATURE_KEYS value
 */
export function getPremiumFeatureByKey(featureKey) {
  return PREMIUM_FEATURE_REGISTRY[featureKey] ?? null;
}

export {
  FOOTER_ADDON_FEATURE,
  WATERMARK_ADDON_FEATURE,
  PORTUGUESE_LANGUAGE_ADDON,
  SPANISH_LANGUAGE_ADDON,
  getPremiumLanguageAddon,
};
