/**
 * Central API endpoint configuration.
 * All backend base URLs are read from environment variables.
 *
 * Local dev (`npm run dev`): Jyotiq B2B routes use the Vite `/api` proxy to avoid CORS.
 * Hosted builds: full URLs from `.env.development` or `.env.production`.
 */

import { isViteDevServer, normalizeUrl, readEnv, requireEnv } from './env.js';

// ---------------------------------------------------------------------------
// Jyotiq B2B
// ---------------------------------------------------------------------------

export function getB2bApiBaseUrl() {
  if (isViteDevServer()) {
    return '/api';
  }
  return requireEnv('VITE_B2B_API_URL');
}

export function getAstrologyBaseUrl() {
  if (isViteDevServer()) {
    return '/api/astrology';
  }
  const fromEnv = readEnv('VITE_ASTROLOGY_BASE_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getB2bApiBaseUrl()}/astrology`;
}

export function getProductCatalogBaseUrl() {
  if (isViteDevServer()) {
    return '/api/product-catalog';
  }
  const fromEnv = readEnv('VITE_PRODUCT_CATALOG_BASE_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getB2bApiBaseUrl()}/product-catalog`;
}

/**
 * Always calls the remote product-catalog host (never the Vite /api proxy).
 * Used for public catalog reads in manual booking flows.
 */
export function getProductCatalogDirectBaseUrl() {
  const fromEnv = readEnv('VITE_PRODUCT_CATALOG_BASE_URL');
  if (fromEnv && !fromEnv.startsWith('/')) {
    return normalizeUrl(fromEnv);
  }
  if (isViteDevServer()) {
    return requireEnv('VITE_PRODUCT_CATALOG_BASE_URL');
  }
  return getProductCatalogBaseUrl();
}

export function getSlotManagementBaseUrl() {
  if (isViteDevServer()) {
    return '/api/slot-management';
  }
  const fromEnv = readEnv('VITE_SLOT_MANAGEMENT_BASE_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getB2bApiBaseUrl()}/slot-management`;
}

export function getCatalogCustomizerBaseUrl() {
  const fromEnv = readEnv('VITE_CATALOG_CUSTOMIZER_BASE_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getB2bApiBaseUrl()}/catalog-customizer`;
}

export function getContentApiBaseUrl() {
  if (isViteDevServer()) {
    return '/api/content';
  }
  return `${getB2bApiBaseUrl()}/content`;
}

export function getJyotiqUploadUrl() {
  if (isViteDevServer()) {
    return '/api/upload';
  }
  const fromEnv = readEnv('VITE_JYOTIQ_UPLOAD_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getB2bApiBaseUrl()}/upload`;
}

/**
 * Booking analytics (server-aggregated SUMMARY / DAILY_TREND reports).
 * Served by the Jyotiq B2B API; requires Authorization + x-tenant-id headers.
 */
export function getBookingAnalyticsUrl() {
  return `${getB2bApiBaseUrl()}/analytics/booking-analytics`;
}

// ---------------------------------------------------------------------------
// Prmoto / legacy marketing platform
// ---------------------------------------------------------------------------

export function getPrmotoApiBaseUrl() {
  const value = readEnv('VITE_PRMOTO_API_BASE_URL') || readEnv('VITE_API_BASE_URL');
  if (!value) {
    throw new Error(
      '[config] Missing required environment variable "VITE_PRMOTO_API_BASE_URL". ' +
        'Set it in `.env.development` / `.env.production` or your deployment platform.',
    );
  }
  return normalizeUrl(value);
}

export function getPrmotoApiRoot() {
  return `${getPrmotoApiBaseUrl()}/api/marketing`;
}

export function getMarketingBaseUrl() {
  return `${getPrmotoApiRoot()}/Whatsapp`;
}

export function getPrmotoBetaApiBaseUrl() {
  return requireEnv('VITE_PRMOTO_BETA_API_BASE_URL');
}

export function getPrmotoBetaApiRoot() {
  return `${getPrmotoBetaApiBaseUrl()}/api/marketing`;
}

export function getTemplateAttributesBaseUrl() {
  return `${getPrmotoBetaApiRoot()}/Whatsapp`;
}

export function getChatbotBaseUrl() {
  return `${getPrmotoBetaApiRoot()}/Chatbot`;
}

export function getEmailApiBase() {
  return `${getPrmotoBetaApiRoot()}/Email`;
}

export function getEmailLogsApiBase() {
  return `${getPrmotoBetaApiRoot()}/email`;
}

export function getEmailSmtpApiBase() {
  return `${getPrmotoBetaApiRoot()}/email`;
}

export function getSmsApiBase() {
  return `${getPrmotoBetaApiRoot()}/Sms`;
}

export function getCtwaBaseUrl() {
  return `${getPrmotoApiRoot()}/Marketing/Ads`;
}

export function getCampaignAnalyticsV2Url() {
  return `${getPrmotoApiRoot()}/Campaign/v2.0/getCampaignAnalytics`;
}

export function getAnalyticsOverviewUrl() {
  return `${getPrmotoApiRoot()}/Campaign/v2.0/getAnalyticsOverview`;
}

export function getCommonAnalyticsUrl() {
  if (isViteDevServer()) {
    return '/api/marketing/campaign/v3.0/getCommonAnalytics';
  }
  const baseUrl = readEnv('VITE_MARKETING_ANALYTICS_API_BASE_URL') || getPrmotoApiBaseUrl() || 'https://api-live.grovit.ai';
  return `${normalizeUrl(baseUrl)}/api/marketing/campaign/v3.0/getCommonAnalytics`;
}

export function getMetaPhoneNumbersUrl() {
  return `${getPrmotoApiRoot()}/Meta/v1.0/phoneNumbers`;
}

export function getPrmotoSubscriptionApiBase() {
  const fromEnv = readEnv('VITE_PRMOTO_SUBSCRIPTION_API_BASE');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getPrmotoApiRoot()}/Subscription`;
}

// ---------------------------------------------------------------------------
// Astroraag legacy booking APIs
// ---------------------------------------------------------------------------

export function getAstroraagApiBaseUrl() {
  return requireEnv('VITE_ASTRORAAG_API_BASE_URL');
}

export function getAstroraagApiV2Url() {
  const fromEnv = readEnv('VITE_ASTRORAAG_API_V2_URL');
  if (fromEnv) {
    return normalizeUrl(fromEnv);
  }
  return `${getAstroraagApiBaseUrl()}/v2`;
}

// ---------------------------------------------------------------------------
// Uploads, auth, catalog, public app URLs
// ---------------------------------------------------------------------------

export function getAuthHeader() {
  return requireEnv('VITE_AUTH_HEADER');
}

export function getImageUploadUrl() {
  return requireEnv('VITE_IMAGE_UPLOAD_URL');
}

export function getCatalogUploadUrl() {
  return requireEnv('VITE_UPLOAD_URL');
}

export function getCatalogBaseUrl() {
  return requireEnv('VITE_CATALOG_BASE_URL');
}

export function getContentImageUploadUrl() {
  return requireEnv('VITE_CONTENT_IMAGE_UPLOAD_URL');
}

export function getPublicAppUrl() {
  return requireEnv('VITE_PUBLIC_APP_URL');
}

export function getFeedbackReviewBaseUrl() {
  return `${normalizeUrl(getPublicAppUrl())}/feedback-review`;
}

export function getWsBaseUrl() {
  return requireEnv('VITE_WS_BASE_URL');
}

export function getGrovitWebSocketUrl() {
  return `${normalizeUrl(getWsBaseUrl())}/ws`;
}
