import { getAuthItem } from '../../utils/authSessionStorage.js';
import { getProductCatalogDirectBaseUrl } from '../../utils/productCatalogBaseUrl.js';
import { getCurrentTenantDefaults } from '../../constants/tenantDefaults.js';

function getAccessToken() {
  try {
    let raw = getAuthItem('accessToken');
    if (!raw) return null;
    raw = String(raw).trim();
    if (raw.startsWith('"') && raw.endsWith('"')) {
      try {
        raw = JSON.parse(raw);
      } catch {
        /* keep raw */
      }
    }
    if (String(raw).toLowerCase().startsWith('bearer ')) {
      return String(raw).slice(7).trim();
    }
    return String(raw);
  } catch {
    return null;
  }
}

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function getManualBookingTenantId() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    return String(b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1);
  } catch {
    return '1';
  }
}

async function catalogRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: { ...getAuthHeaders(), ...(options.headers || {}) },
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const msg = (json && (json.responseMessage || json.message)) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (json?.responseCode != null && String(json.responseCode) !== '00') {
    throw new Error(json.responseMessage || json.message || 'Request failed');
  }
  return json;
}

/** GET {directBase}/public/tenants/{tenantId} */
export async function fetchManualBookingCatalog(tenantId = getManualBookingTenantId()) {
  const base = getProductCatalogDirectBaseUrl();
  return catalogRequest(`${base}/public/tenants/${tenantId}`);
}

function parseMoney(value) {
  if (value == null || value === '') return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeCurrencyCode(value, fallback) {
  const storeCurrency = getCurrentTenantDefaults().currencyCode;
  const code = String(value || fallback || storeCurrency).trim().toUpperCase();
  return code || storeCurrency;
}

/**
 * Map API variant → checkout package model used by ManualBookingPage.
 * @param {Record<string, unknown>} variant
 * @param {string} defaultCurrencyCode
 */
export function mapCatalogVariant(variant, defaultCurrencyCode) {
  const currencyCode = normalizeCurrencyCode(
    variant.currency_code,
    defaultCurrencyCode
  );

  const listPrice = parseMoney(variant.price);
  const effectivePrice = parseMoney(
    variant.effective_price ?? variant.price
  );

  const advanceAmount =
    variant.advance_amount != null
      ? parseMoney(variant.advance_amount)
      : null;

  const minimumPayableAmount =
    variant.minimum_payable_amount != null
      ? parseMoney(variant.minimum_payable_amount)
      : null;

  const balanceAmount =
    variant.balance_amount != null
      ? parseMoney(variant.balance_amount)
      : null;

  return {
    variantId: variant.id,

    // Relations
    serviceId: variant.service_id ?? null,
    subserviceId: variant.subservice_id ?? null,
    providerId: variant.provider_id ?? null,
    offerId: variant.offer_id ?? null,

    // Identity
    externalId: variant.external_id ?? null,
    name: String(variant.name ?? '').trim(),
    description: variant.description ?? null,

    // Service details
    durationMinutes: Number(variant.duration_minutes) || 0,
    quantity: parseMoney(variant.quantity) || 1,
    unit: variant.unit ?? null,

    // Pricing
    listPrice,
    effectivePrice,
    price: effectivePrice,
    currencyCode,

    // Discount (variant-level)
    discountType: variant.discount_type ?? null,
    discountValue:
      variant.discount_value != null
        ? parseMoney(variant.discount_value)
        : null,
    discountLabel: variant.discount_label ?? null,

    // Offer details
    offerName: variant.offer_name ?? null,
    offerType: variant.offer_type ?? null,
    offerDiscountType: variant.offer_discount_type ?? null,
    offerDiscountValue:
      variant.offer_discount_value != null
        ? parseMoney(variant.offer_discount_value)
        : null,
    offerAppliesTo: variant.offer_applies_to ?? null,
    offerVariantId: variant.offer_variant_id ?? null,

    // Offer validity
    validFrom: variant.valid_from ?? null,
    validUntil: variant.valid_until ?? null,

    // Applied discount
    appliedDiscountType: variant.applied_discount_type ?? null,
    appliedDiscountValue:
      variant.applied_discount_value != null
        ? parseMoney(variant.applied_discount_value)
        : null,
    appliedDiscountLabel: variant.applied_discount_label ?? null,
    appliedDiscountSource: variant.applied_discount_source ?? null,

    // Payment
    paymentMode: variant.payment_mode ?? 'ADVANCE_OR_FULL',
    advanceType: variant.advance_type ?? null,
    advanceValue:
      variant.advance_value != null
        ? parseMoney(variant.advance_value)
        : null,
    advanceAmount,
    minimumPayableAmount,
    balanceAmount,
    isAdvanceRefundable: Boolean(
      Number(variant.is_advance_refundable)
    ),

    // Sorting
    sortOrder: Number(variant.sort_order) || 0,

    // Addon flag — addons cannot be booked without a main package
    isAddon: Boolean(Number(variant.is_addon)),
  };
}

/**
 * Map API service → manual booking service with sorted variants.
 * @param {Record<string, unknown>} service
 * @param {string} defaultCurrencyCode
 */
export function mapCatalogService(service, defaultCurrencyCode) {
  const rawVariants = Array.isArray(service.variants) ? service.variants : [];
  const mappedVariants = rawVariants.map((variant) =>
    mapCatalogVariant(variant, defaultCurrencyCode),
  );

  const variants = mappedVariants
    .filter((variant) => !variant.isAddon)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.variantId - b.variantId);

  // Addons may come from is_addon variants and/or explicit addon arrays on the service
  const rawExplicitAddons = Array.isArray(service.addons)
    ? service.addons
    : Array.isArray(service.addon_variants)
      ? service.addon_variants
      : [];
  const explicitAddons = rawExplicitAddons.map((addon) =>
    mapCatalogVariant(addon, defaultCurrencyCode),
  );

  const addonById = new Map();
  mappedVariants
    .filter((variant) => variant.isAddon)
    .concat(explicitAddons)
    .forEach((addon) => {
      addonById.set(addon.variantId, addon);
    });
  const addons = Array.from(addonById.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.variantId - b.variantId,
  );

  return {
    id: service.id,
    externalId: service.external_id ?? null,
    serviceName: String(service.name ?? service.serviceName ?? '').trim(),
    description: service.description ?? null,
    icon: service.icon ?? null,
    catalogType: service.catalog_type ?? 'BOOKING',
    mode: service.mode ?? null,
    sortOrder: Number(service.sort_order) || 0,
    status: service.status ?? 'ACTIVE',
    variants,
    addons,
  };
}

/**
 * Map GET /public/tenants/{id} response → services[] for ManualBookingPage.
 * @param {unknown} response
 * @param {string} [defaultCurrencyCode]
 */
export function mapPublicCatalogResponse(
  response,
  defaultCurrencyCode = getCurrentTenantDefaults().currencyCode,
) {
  const fallbackCurrency = normalizeCurrencyCode(
    defaultCurrencyCode,
    getCurrentTenantDefaults().currencyCode,
  );
  const raw = response?.data?.services;
  const services = Array.isArray(raw) ? raw : [];

  return services
    .filter((service) => !service.status || service.status === 'ACTIVE')
    .map((service) => mapCatalogService(service, fallbackCurrency))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
}

/** Build POST /public/previewOrderSummary body for manual booking checkout. */
export function buildPreviewOrderSummaryPayload({
  tenantId,
  serviceId,
  variantId,
  quantity = 1,
  bookingMethod = 'MANUAL',
  paymentMethod = '',
  paymentOption = 'FULL',
  clientName = '',
  clientMobile = '',
  clientEmail = '',
  clientOrderCount = 0,
  notes = '',
  referralCode = '',
  items = [],
  hasExtraPurchase = 0,
  extraBuyNotes = null,
  extraBuyPricing = 0,
}) {
  const extraFlag = Number(hasExtraPurchase) === 1 || Number(extraBuyPricing) > 0 ? 1 : 0;
  const payload = {
    tenantId: Number(tenantId),
    bookingMethod,
    catalogType: 'BOOKING',
    serviceId: Number(serviceId),
    variantId: Number(variantId),
    quantity: Number(quantity) || 1,
    paymentOption,
    clientName: String(clientName || '').trim(),
    clientMobile: String(clientMobile || '').trim(),
    clientEmail: String(clientEmail || '').trim(),
    clientOrderCount: Number(clientOrderCount) || 0,
    notes: String(notes || '').trim(),
    referralCode: String(referralCode || '').trim(),
    items,
    hasExtraPurchase: extraFlag,
    extraBuyNotes: extraFlag ? (String(extraBuyNotes || '').trim() || null) : null,
    extraBuyPricing: extraFlag ? (Number(extraBuyPricing) || 0) : 0,
    meta: { source: 'b2b-manual-booking' },
  };
  // Only sent when a method is explicitly chosen (past booking / card collection); omitted otherwise.
  if (paymentMethod) {
    payload.paymentMethod = paymentMethod;
  }
  return payload;
}

/** Extra-purchase amount already present on a previewOrderSummary / order response (0 if absent). */
export function resolveSummaryExtraPurchaseAmount(summary) {
  if (!summary || typeof summary !== 'object') return 0;
  const amount = Number(
    summary.extra_purchase_amount
    ?? summary.extraPurchaseAmount
    ?? summary.extraBuyPricing
    ?? summary.summaryMeta?.extraPurchaseAmount
    ?? summary.summaryMeta?.extraBuyPricing
    ?? summary.meta?.extraPurchaseAmount
    ?? summary.meta?.extraBuyPricing
    ?? 0,
  );
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

/** POST {directBase}/public/previewOrderSummary */
export async function fetchPreviewOrderSummary(payload) {
  const base = getProductCatalogDirectBaseUrl();
  const json = await catalogRequest(`${base}/public/previewOrderSummary`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json?.data ?? null;
}

/** Resolve payable amount for the selected payment option. */
export function resolvePackagePayableAmount(pkg, paymentOption, quantity = 1) {
  const unitPrice = pkg?.effectivePrice ?? pkg?.price ?? 0;
  const totalAmount = unitPrice * quantity;

  if (paymentOption === 'ADVANCE') {
    const perUnitAdvance = pkg?.minimumPayableAmount ?? pkg?.advanceAmount;
    if (perUnitAdvance != null && perUnitAdvance > 0) {
      return perUnitAdvance * quantity;
    }
  }

  return totalAmount;
}

/** Amount to display/charge for a previewOrderSummary response and payment option. */
export function resolveOrderSummaryPaymentAmount(summary, paymentOption) {
  if (!summary) return null;
  const totalAmount = Number(summary.totalAmount ?? 0);
  if (paymentOption === 'ADVANCE') {
    const bookingAmount = Number(summary.bookingAmount);
    if (Number.isFinite(bookingAmount) && bookingAmount > 0) {
      return bookingAmount;
    }
    const minimumPayable = Number(summary.minimumPayableAmount);
    if (Number.isFinite(minimumPayable) && minimumPayable > 0) {
      return minimumPayable;
    }
    return totalAmount;
  }
  return totalAmount;
}
