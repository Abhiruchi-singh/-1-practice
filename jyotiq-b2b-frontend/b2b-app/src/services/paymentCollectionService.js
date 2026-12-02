/**
 * Add-on feature / module payment collection.
 * Modules & features open Razorpay Checkout with order fields from the API
 * (`razorpayOrderId`, `razorpayKey`, `amount`, …). Plan / bill / quota flows
 * still redirect via `paymentUrl`.
 */

import { getAuthItem, getStoredBusiness, getStoredUser, setAuthItem } from '../utils/authSessionStorage.js';
import { openRazorpayCheckout } from '../utils/razorpayCheckout.js';
import {
  FOOTER_ADDON_FEATURE,
  WATERMARK_ADDON_FEATURE,
  PORTUGUESE_LANGUAGE_ADDON,
  SPANISH_LANGUAGE_ADDON,
  PREMIUM_LANGUAGE_CODES,
  PENDING_PREMIUM_LANGUAGE_STORAGE_KEY,
  getPremiumLanguageAddon,
  ADDON_PAYMENT_RETURN_ROUTE,
} from '../constants/addonFeatures.js';
import subscriptionService from './subscriptionService.js';
import { buyQuotaPackage } from './quotaPackageService.js';
import tenantService from './tenantService.js';
import { isPremiumFeatureUnlocked } from './entitlementAccessService.js';

export const ADDON_PAYMENT_RETURN_STORAGE_KEY = 'jyotiq_addon_payment_return';
export const PAYMENT_RETURN_HANDLED_STORAGE_KEY = 'jyotiq_payment_return_handled';

/**
 * Unique id for a gateway redirect so only one handler processes it.
 * @param {string} search
 * @returns {string|null}
 */
export function getPaymentReturnFingerprint(search) {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  return (
    params.get('razorpay_payment_id') ||
    params.get('orderid') ||
    params.get('order_id') ||
    params.get('payment_id') ||
    null
  );
}

/**
 * @param {string} fingerprint
 * @returns {boolean}
 */
export function wasPaymentReturnHandled(fingerprint) {
  if (!fingerprint) return false;
  try {
    return sessionStorage.getItem(PAYMENT_RETURN_HANDLED_STORAGE_KEY) === fingerprint;
  } catch {
    return false;
  }
}

/** @param {string} fingerprint */
export function markPaymentReturnHandled(fingerprint) {
  if (!fingerprint) return;
  try {
    sessionStorage.setItem(PAYMENT_RETURN_HANDLED_STORAGE_KEY, fingerprint);
  } catch {
    /* private mode / quota */
  }
}

/**
 * Dashboard URL to return after payment — always uses the browser's live origin
 * (localhost during dev, production domain in prod) plus the current path.
 * @param {string} [pathname] - optional override path (must start with `/`)
 * @returns {string}
 */
export function buildAddonPaymentReturnUrl(pathname) {
  if (typeof window === 'undefined') {
    const path = pathname && pathname.startsWith('/') ? pathname : '/dashboard';
    return path;
  }

  const origin = window.location.origin;

  if (pathname && pathname.startsWith('/')) {
    return `${origin}${pathname}`;
  }

  const path = window.location.pathname || '/dashboard';
  const search = window.location.search || '';
  return `${origin}${path}${search}`;
}

/**
 * Pathname + full return URL for the page where checkout was started.
 * Captured synchronously — call before any await so async work cannot change location.
 * @param {string} [pathname]
 * @returns {{ returnPath: string, redirectUrl: string }}
 */
export function getAddonPaymentReturnContext(pathname) {
  const returnPath =
    pathname && pathname.startsWith('/')
      ? pathname.split('?')[0]
      : typeof window !== 'undefined'
        ? window.location.pathname || '/dashboard'
        : '/dashboard';

  return {
    returnPath,
    redirectUrl: buildAddonPaymentReturnUrl(pathname),
  };
}

/**
 * Gateway callback URL + app page to restore after PaymentReturnPage forwards the user.
 * @param {string} [returnPathOverride]
 * @returns {{ returnPath: string, redirectUrl: string }}
 */
export function getGatewayPaymentReturnContext(returnPathOverride) {
  const { returnPath } = getAddonPaymentReturnContext(returnPathOverride);

  return {
    returnPath,
    redirectUrl: buildAddonPaymentReturnUrl(ADDON_PAYMENT_RETURN_ROUTE),
  };
}

/** Query params gateways/backends may use for post-payment redirect. */
const GATEWAY_RETURN_QUERY_KEYS = [
  'callback_url',
  'redirect_url',
  'redirectUrl',
  'return_url',
  'returnUrl',
  'success_url',
  'cancel_url',
];

/** Backend default callbacks that ignore localhost — replace with the live app URL. */
const HARDCODED_RETURN_HOST_PATTERN = /grovit\.ai|dashboard-new/i;

/**
 * Replace hardcoded production callback URLs inside a gateway payment link
 * with the URL where checkout actually started (e.g. localhost in dev).
 * @param {string} paymentUrl
 * @param {string} returnUrl
 * @returns {string}
 */
export function applyReturnUrlToGatewayPayment(paymentUrl, returnUrl) {
  if (!paymentUrl || typeof paymentUrl !== 'string' || !returnUrl) return paymentUrl;

  let result = paymentUrl;

  try {
    const url = new URL(paymentUrl);

    for (const key of GATEWAY_RETURN_QUERY_KEYS) {
      if (url.searchParams.has(key)) {
        url.searchParams.set(key, returnUrl);
      }
    }

    for (const [key, value] of url.searchParams.entries()) {
      if (typeof value === 'string' && HARDCODED_RETURN_HOST_PATTERN.test(decodeURIComponent(value))) {
        url.searchParams.set(key, returnUrl);
      }
    }

    result = url.toString();
  } catch {
    /* relative or non-standard URL — string replace below */
  }

  if (HARDCODED_RETURN_HOST_PATTERN.test(result)) {
    result = result.replace(
      /https?:%2F%2F[^&"']*grovit\.ai[^&"']*/gi,
      encodeURIComponent(returnUrl),
    );
    result = result.replace(
      /https?:\/\/[^&"'\s]*grovit\.ai[^&"'\s]*/gi,
      returnUrl,
    );
  }

  return result;
}

/**
 * @param {string|Date|number|null|undefined} value
 * @returns {string} YYYY-MM-DD for buy-addon-feature API
 */
export function formatAddonSubscriptionDate(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

/**
 * Razorpay / gateway URL from buy-addon-feature response (`data.paymentUrl`).
 * Also rewrites any hardcoded production callback embedded in the link.
 * @param {{ paymentUrl?: string, amount?: number, redirectUrl?: string }} paymentData
 * @param {string} [returnUrl] - current app URL to return after payment
 * @returns {string|null}
 */
export function resolveGatewayPaymentUrl(paymentData, returnUrl) {
  const rawUrl = paymentData?.paymentUrl;
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let url = rawUrl;
  const amount = paymentData?.amount;
  if (amount != null && url.includes('amount=undefined')) {
    const numericAmount = Number(amount);
    if (Number.isFinite(numericAmount)) {
      const amountForGateway = numericAmount >= 100 ? numericAmount / 100 : numericAmount;
      url = url.replace('amount=undefined', `amount=${amountForGateway}`);
    }
  }

  const resolvedReturnUrl = returnUrl || paymentData?.redirectUrl;
  if (resolvedReturnUrl) {
    url = applyReturnUrlToGatewayPayment(url, resolvedReturnUrl);
  }

  return url;
}

/**
 * Normalize buy-addon-module / buy-addon-feature `data` into Razorpay Checkout options.
 * Prefers `razorpayOrderId` + `razorpayKey` over `paymentUrl`.
 *
 * @param {object|null|undefined} paymentData
 * @returns {{
 *   key: string,
 *   orderId: string,
 *   amount: number,
 *   currency: string,
 *   receipt: string|null,
 *   subscriptionId: number|string|null,
 *   productId: number|string|null,
 *   moduleId: number|string|null,
 *   featureId: number|string|null,
 * }|null}
 */
export function extractRazorpayCheckoutPayload(paymentData) {
  if (!paymentData || typeof paymentData !== 'object') return null;

  const key = paymentData.razorpayKey ?? paymentData.razorpay_key ?? null;
  const orderId =
    paymentData.razorpayOrderId ??
    paymentData.razorpay_order_id ??
    paymentData.orderId ??
    null;
  const amount = Number(paymentData.amount);

  if (!key || !orderId || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return {
    key: String(key),
    orderId: String(orderId),
    amount,
    currency: String(paymentData.currency || paymentData.currencyCode || 'INR'),
    receipt: paymentData.receipt != null ? String(paymentData.receipt) : null,
    subscriptionId: paymentData.subscriptionId ?? null,
    productId: paymentData.productId ?? null,
    moduleId: paymentData.moduleId ?? null,
    featureId: paymentData.featureId ?? null,
  };
}

/**
 * Prefill Razorpay Checkout from the signed-in business / user.
 * @returns {{ name: string, email: string, contact: string }}
 */
export function getRazorpayPrefillFromSession() {
  const business = getStoredBusiness() || {};
  const user = getStoredUser() || {};

  return {
    name:
      String(business.legalName || business.legal_name || business.tenantName || business.tenant_name || user.name || '').trim(),
    email: String(business.email || user.email || '').trim(),
    contact: String(business.mobile || user.mobile || '').trim(),
  };
}

/**
 * Open Razorpay Checkout using order fields from buy-addon-* response data.
 *
 * @param {ReturnType<typeof extractRazorpayCheckoutPayload>} checkoutPayload
 * @param {{ description?: string, name?: string }} [options]
 * @returns {Promise<{
 *   status: 'success'|'cancelled'|'failed',
 *   payment?: object,
 *   error?: object,
 *   message?: string,
 * }>}
 */
export async function openAddonRazorpayCheckout(checkoutPayload, options = {}) {
  if (!checkoutPayload?.key || !checkoutPayload?.orderId) {
    throw new Error('Razorpay checkout details were not provided. Please try again or contact support.');
  }

  return openRazorpayCheckout({
    key: checkoutPayload.key,
    orderId: checkoutPayload.orderId,
    amount: checkoutPayload.amount,
    currency: checkoutPayload.currency,
    receipt: checkoutPayload.receipt,
    name: options.name || 'GrovIT',
    description: options.description || 'Add-on purchase',
    prefill: getRazorpayPrefillFromSession(),
    notes: {
      receipt: checkoutPayload.receipt,
      subscriptionId: checkoutPayload.subscriptionId,
      productId: checkoutPayload.productId,
      moduleId: checkoutPayload.moduleId,
      featureId: checkoutPayload.featureId,
    },
  });
}

function assertAuthenticatedForPayment() {
  const token = getAuthItem('accessToken');
  if (!token) throw new Error('Please sign in to continue with payment.');
}

/**
 * @returns {Promise<{ business: object, activeSub: object }>}
 */
export async function getPaymentCheckoutContext() {
  assertAuthenticatedForPayment();

  const business = getStoredBusiness();
  if (!business?.id) {
    throw new Error('Please complete your business profile setup first.');
  }

  const subRes = await subscriptionService.getActiveSubscription(business.id);
  const activeSub = subRes?.data;
  if (!activeSub?.id) {
    throw new Error('You must have an active subscription before purchasing this add-on.');
  }

  return { business, activeSub };
}

/**
 * @param {{ productId: number, featureId: number, extraQty?: number, redirectUrl?: string }} params
 */
export async function collectAddonFeaturePayment({
  productId,
  featureId,
  extraQty = 1,
  redirectUrl: redirectUrlOverride,
}) {
  if (!productId || !featureId) {
    throw new Error('Invalid add-on configuration. Please contact support.');
  }

  const { returnPath, redirectUrl: currentPageRedirectUrl } = getAddonPaymentReturnContext();
  const postPaymentRedirectUrl = redirectUrlOverride || currentPageRedirectUrl;

  const { business, activeSub } = await getPaymentCheckoutContext();

  const payload = {
    tenantId: business.id,
    subscriptionId: activeSub.id,
    productId,
    featureId,
    extraQty,
    startsAt: formatAddonSubscriptionDate(activeSub.starts_at ?? activeSub.startsAt),
    endsAt: formatAddonSubscriptionDate(activeSub.ends_at ?? activeSub.endsAt),
    redirectUrl: postPaymentRedirectUrl,
  };

  const response = await subscriptionService.buyAddonFeature(activeSub.id, payload);
  if (!response || response.responseCode !== '00') {
    throw new Error(response?.responseMessage || 'Failed to initialize payment.');
  }

  const razorpayCheckout = extractRazorpayCheckoutPayload(response.data);
  if (!razorpayCheckout) {
    throw new Error('Razorpay checkout details were not provided. Please try again or contact support.');
  }

  return {
    response,
    razorpayCheckout,
    payload,
    returnPath,
    redirectUrl: postPaymentRedirectUrl,
  };
}

/**
 * Buy add-on module (Catalogue, Email Marketing, Advanced Analytics, etc.).
 * Mirrors collectAddonFeaturePayment / language checkout: `redirectUrl` is the
 * current dashboard page on this origin so the user returns where payment started.
 *
 * @param {{ productId: number, moduleId: number, extraQty?: number }} moduleConfig
 */
export async function collectAddonModulePayment(moduleConfig) {
  if (!moduleConfig?.productId || !moduleConfig?.moduleId) {
    throw new Error('Invalid module add-on configuration. Please contact support.');
  }

  const { returnPath, redirectUrl: postPaymentRedirectUrl } = getAddonPaymentReturnContext();

  const { business, activeSub } = await getPaymentCheckoutContext();

  const payload = {
    tenantId: business.id,
    subscriptionId: activeSub.id,
    productId: moduleConfig.productId,
    moduleId: moduleConfig.moduleId,
    extraQty: moduleConfig.extraQty ?? 1,
    startsAt: formatAddonSubscriptionDate(activeSub.starts_at ?? activeSub.startsAt),
    endsAt: formatAddonSubscriptionDate(activeSub.ends_at ?? activeSub.endsAt),
    redirectUrl: postPaymentRedirectUrl,
  };

  const response = await subscriptionService.buyAddonModule(activeSub.id, payload);
  const isSuccess = response?.responseCode === '00' || response?.responseCode === 0;
  if (!isSuccess) {
    throw new Error(response?.responseMessage || 'Failed to initialize payment.');
  }

  const razorpayCheckout = extractRazorpayCheckoutPayload(response.data);
  if (!razorpayCheckout) {
    throw new Error('Razorpay checkout details were not provided. Please try again or contact support.');
  }

  return {
    response,
    razorpayCheckout,
    payload,
    returnPath,
    redirectUrl: postPaymentRedirectUrl,
  };
}

/**
 * @param {{ productId: number, moduleId: number, extraQty?: number }} moduleConfig
 */
export async function collectAddonModulePaymentForConfig(moduleConfig) {
  return collectAddonModulePayment(moduleConfig);
}

/**
 * Subscription plan checkout with payment-return forwarding.
 * @param {{ tenantId: number|string, planId: number|string, billingCycle: string, returnPath?: string, redirectUrl?: string }} params
 */
export async function collectPlanPayment({
  tenantId,
  planId,
  billingCycle,
  returnPath: returnPathOverride,
  redirectUrl: redirectUrlOverride,
}) {
  if (tenantId == null || tenantId === '') {
    throw new Error('Tenant ID is required.');
  }
  if (planId == null || planId === '') {
    throw new Error('Plan ID is required.');
  }

  const { returnPath, redirectUrl: gatewayRedirectUrl } =
    getGatewayPaymentReturnContext(returnPathOverride);
  const resolvedRedirect = redirectUrlOverride || gatewayRedirectUrl;

  const response = await subscriptionService.buyPlan({
    tenantId,
    planId,
    billingCycle,
    redirectUrl: resolvedRedirect,
  });

  if (!response || response.responseCode !== '00') {
    throw new Error(response?.responseMessage || 'Failed to initialize payment.');
  }

  const paymentUrl = resolveGatewayPaymentUrl(response.data, resolvedRedirect);
  if (!paymentUrl) {
    throw new Error('Payment URL was not provided. Please try again or contact support.');
  }

  return {
    response,
    paymentUrl,
    returnPath,
    redirectUrl: resolvedRedirect,
  };
}

/**
 * Quota package checkout (e.g. +10 users pack).
 * @param {{ packageId: number|string, returnPath?: string, redirectUrl?: string }} params - `packageId` is pricing_id from quota-packages API
 */
export async function collectQuotaPackagePayment({
  packageId,
  returnPath: returnPathOverride,
  redirectUrl: redirectUrlOverride,
}) {
  if (packageId == null || packageId === '') {
    throw new Error('Package ID is required.');
  }

  const { returnPath, redirectUrl: gatewayRedirectUrl } =
    getGatewayPaymentReturnContext(returnPathOverride);
  const resolvedRedirect = redirectUrlOverride || gatewayRedirectUrl;
  const { business, activeSub } = await getPaymentCheckoutContext();

  const response = await buyQuotaPackage(activeSub.id, {
    tenantId: business.id,
    subscriptionId: activeSub.id,
    packageId,
    redirectUrl: resolvedRedirect,
  });

  const paymentUrl = resolveGatewayPaymentUrl(response.data, resolvedRedirect);
  if (!paymentUrl) {
    throw new Error('Payment URL was not provided. Please try again or contact support.');
  }

  return {
    response,
    paymentUrl,
    returnPath,
    redirectUrl: resolvedRedirect,
  };
}

/**
 * Uses current browser path for `redirectUrl` in the API payload.
 * @param {{ productId: number, featureId: number, extraQty?: number }} featureConfig
 */
export async function collectAddonFeaturePaymentForConfig(featureConfig) {
  return collectAddonFeaturePayment({
    productId: featureConfig.productId,
    featureId: featureConfig.featureId,
    extraQty: featureConfig.extraQty ?? 1,
  });
}

export async function collectFooterCustomizationPayment() {
  return collectAddonFeaturePaymentForConfig(FOOTER_ADDON_FEATURE);
}

export async function collectWatermarkRemovalPayment() {
  return collectAddonFeaturePaymentForConfig(WATERMARK_ADDON_FEATURE);
}

/**
 * @param {'pt'|'es'|string} langCode
 */
export async function collectPremiumLanguagePayment(langCode) {
  const config = getPremiumLanguageAddon(langCode);
  if (!config) {
    throw new Error('This language is not available for purchase.');
  }
  return collectAddonFeaturePaymentForConfig(config);
}

/**
 * @param {string} langCode - e.g. pt, es
 */
export function savePendingPremiumLanguage(langCode) {
  if (!langCode || !PREMIUM_LANGUAGE_CODES.has(langCode)) return;
  try {
    sessionStorage.setItem(PENDING_PREMIUM_LANGUAGE_STORAGE_KEY, langCode);
  } catch {
    /* private mode / quota */
  }
}

/**
 * @returns {'pt'|'es'|null}
 */
export function readPendingPremiumLanguage() {
  try {
    const code = sessionStorage.getItem(PENDING_PREMIUM_LANGUAGE_STORAGE_KEY);
    return code && PREMIUM_LANGUAGE_CODES.has(code) ? code : null;
  } catch {
    return null;
  }
}

export function clearPendingPremiumLanguage() {
  try {
    sessionStorage.removeItem(PENDING_PREMIUM_LANGUAGE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * @param {{ returnPath: string, featureKey: string, flowMeta?: object|null }} context
 */
export function saveAddonPaymentReturnContext(context) {
  try {
    sessionStorage.setItem(
      ADDON_PAYMENT_RETURN_STORAGE_KEY,
      JSON.stringify({
        returnPath: context.returnPath,
        featureKey: context.featureKey,
        flowMeta: context.flowMeta ?? null,
        startedAt: Date.now(),
      }),
    );
  } catch {
    /* private mode / quota */
  }
}

/**
 * @returns {{ returnPath: string, featureKey: string, startedAt: number }|null}
 */
export function readAddonPaymentReturnContext() {
  try {
    const raw = sessionStorage.getItem(ADDON_PAYMENT_RETURN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.returnPath || !parsed?.featureKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearAddonPaymentReturnContext() {
  try {
    sessionStorage.removeItem(ADDON_PAYMENT_RETURN_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Parse payment outcome from gateway redirect query string.
 * @param {string} search
 * @returns {'success'|'failed'|'cancelled'|null}
 */
export function detectPaymentOutcomeFromSearch(search) {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const addonPayment = params.get('addon_payment')?.toLowerCase();
  if (addonPayment === 'success') return 'success';
  if (addonPayment === 'failed' || addonPayment === 'failure') return 'failed';
  if (addonPayment === 'cancelled' || addonPayment === 'canceled') return 'cancelled';

  const raw =
    params.get('payment_status') ??
    params.get('status') ??
    params.get('paymentStatus') ??
    params.get('responseCode');

  if (raw != null) {
    const norm = String(raw).toLowerCase();
    if (norm === '00' || norm === 'success' || norm === 'paid' || norm === 'completed') return 'success';
    if (norm === 'failed' || norm === 'failure' || norm === 'error') return 'failed';
    if (norm === 'cancelled' || norm === 'canceled') return 'cancelled';
  }

  if (params.get('success') === 'true' || params.get('success') === '1') return 'success';
  if (params.get('failed') === 'true' || params.get('failed') === '1') return 'failed';

  const razorpayStatus = params.get('razorpay_payment_link_status')?.toLowerCase();
  if (razorpayStatus === 'paid') return 'success';

  if (params.get('razorpay_payment_id')) return 'success';

  return null;
}

/**
 * Save return context and leave for payment gateway.
 * @param {string} paymentUrl - gateway URL from API `data.paymentUrl`
 * @param {{ returnPath: string, featureKey: string, flowMeta?: object|null }} returnContext
 */
export function redirectToAddonPayment(paymentUrl, returnContext) {
  try {
    sessionStorage.removeItem(PAYMENT_RETURN_HANDLED_STORAGE_KEY);
  } catch {
    /* private mode / quota */
  }
  saveAddonPaymentReturnContext(returnContext);
  window.location.assign(paymentUrl);
}

/** @deprecated Use redirectToAddonPayment */
export function redirectToPaymentUrl(paymentUrl) {
  window.location.assign(paymentUrl);
}

/** @deprecated Use resolveGatewayPaymentUrl */
export const resolvePaymentRedirectUrl = resolveGatewayPaymentUrl;

/**
 * Refresh entitlements in session after successful payment.
 * @returns {Promise<Array>}
 */
export async function refreshEntitlementsCache() {
  const business = getStoredBusiness();
  if (!business?.id) return [];

  const res = await tenantService.getEffectiveEntitlements(business.id);
  const ents = res?.responseCode === '00' ? res.data?.entitlements || [] : [];
  setAuthItem('entitlements', JSON.stringify(ents));
  return ents;
}

/**
 * @param {Array|null|undefined} entitlements
 * @param {{ featureId?: number, accessCode?: string, accessCodeAliases?: string[] }} featureConfig
 */
export function hasAddonFeatureEntitlement(entitlements, featureConfig) {
  return isPremiumFeatureUnlocked(entitlements, featureConfig);
}

export function hasFooterCustomizationEntitlement(entitlements) {
  return hasAddonFeatureEntitlement(entitlements, FOOTER_ADDON_FEATURE);
}

export function hasWatermarkRemovalEntitlement(entitlements) {
  return hasAddonFeatureEntitlement(entitlements, WATERMARK_ADDON_FEATURE);
}

/**
 * @param {Array|null|undefined} entitlements
 * @param {string} langCode
 */
export function hasPremiumLanguageEntitlement(entitlements, langCode) {
  if (!PREMIUM_LANGUAGE_CODES.has(langCode)) return true;
  const config = getPremiumLanguageAddon(langCode);
  if (!config) return false;
  return hasAddonFeatureEntitlement(entitlements, config);
}

export function hasPortugueseLanguageEntitlement(entitlements) {
  return hasPremiumLanguageEntitlement(entitlements, 'pt');
}

export function hasSpanishLanguageEntitlement(entitlements) {
  return hasPremiumLanguageEntitlement(entitlements, 'es');
}

export function readCachedEntitlements() {
  try {
    const raw = getAuthItem('entitlements');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export {
  FOOTER_ADDON_FEATURE,
  WATERMARK_ADDON_FEATURE,
  PORTUGUESE_LANGUAGE_ADDON,
  SPANISH_LANGUAGE_ADDON,
  PREMIUM_LANGUAGE_CODES,
  getPremiumLanguageAddon,
  ADDON_PAYMENT_RETURN_ROUTE,
};
