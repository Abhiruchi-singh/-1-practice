/** Keys stored with payment return context (session). */
export const ADDON_FEATURE_KEYS = {
  FOOTER: 'footer',
  WATERMARK: 'watermark',
  LANGUAGE_PT: 'language_pt',
  LANGUAGE_ES: 'language_es',
};

/** Dashboard UI language codes that require buy-addon-feature purchase. */
export const PREMIUM_LANGUAGE_CODES = new Set(['pt', 'es']);

export const PENDING_PREMIUM_LANGUAGE_STORAGE_KEY = 'jyotiq_pending_premium_language';

/** WhatsApp template footer customization — buy-addon-feature featureId 21 */
export const FOOTER_ADDON_FEATURE = {
  key: ADDON_FEATURE_KEYS.FOOTER,
  productId: 2,
  featureId: 21,
  extraQty: 1,
  accessCode: 'TEMPLATE_FOOTER_CUSTOMIZATION',
  accessCodeAliases: ['WHATSAPP_TEMPLATE_FOOTER', 'TEMPLATE_FOOTER'],
  returnPath: '/dashboard/template/create',
};

/** Review card watermark removal — buy-addon-feature featureId 22 */
export const WATERMARK_ADDON_FEATURE = {
  key: ADDON_FEATURE_KEYS.WATERMARK,
  productId: 2,
  featureId: 22,
  extraQty: 1,
  /** From GET /entitlements/tenants/:id/effective */
  accessCode: 'REVIEW_CARD_WATERMARK',
  accessCodeAliases: ['REVIEW_WATERMARK_REMOVAL'],
  returnPath: '/dashboard/sharing',
};

/** Portuguese UI language — buy-addon-feature featureId 26 */
export const PORTUGUESE_LANGUAGE_ADDON = {
  key: ADDON_FEATURE_KEYS.LANGUAGE_PT,
  productId: 2,
  featureId: 26,
  extraQty: 1,
  langCode: 'pt',
  accessCode: 'LANGUAGE_PORTUGUESE',
  accessCodeAliases: ['PORTUGUESE_LANGUAGE', 'LANGUAGE_PT', 'PT_LANGUAGE', 'PORTUGUESE'],
};

/** Spanish UI language — buy-addon-feature featureId 28 */
export const SPANISH_LANGUAGE_ADDON = {
  key: ADDON_FEATURE_KEYS.LANGUAGE_ES,
  productId: 2,
  featureId: 28,
  extraQty: 1,
  langCode: 'es',
  accessCode: 'LANGUAGE_SPANISH',
  accessCodeAliases: ['SPANISH_LANGUAGE', 'LANGUAGE_ES', 'ES_LANGUAGE', 'SPANISH'],
};

/** @type {Record<'pt'|'es', typeof PORTUGUESE_LANGUAGE_ADDON>} */
export const PREMIUM_LANGUAGE_ADDON_BY_CODE = {
  pt: PORTUGUESE_LANGUAGE_ADDON,
  es: SPANISH_LANGUAGE_ADDON,
};

/**
 * @param {string} langCode
 * @returns {typeof PORTUGUESE_LANGUAGE_ADDON | null}
 */
export function getPremiumLanguageAddon(langCode) {
  return PREMIUM_LANGUAGE_ADDON_BY_CODE[langCode] ?? null;
}

/** Gateway return landing route (PHP callback may redirect here). */
export const ADDON_PAYMENT_RETURN_ROUTE = '/dashboard/payment-return';
