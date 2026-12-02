import { normalizeTaxPricingRow } from './pricingTaxDisplay.js';

function buildQuotaTaxPricing(pkg) {
  return normalizeTaxPricingRow({
    addon_name: pkg.addonName,
    currency_code: pkg.currencyCode,
    original_price: pkg.originalPrice,
    taxable_amount: pkg.taxableAmount,
    tax_name: pkg.taxName,
    tax_percentage: pkg.taxPercentage,
    tax_amount: pkg.taxAmount,
    total_amount: pkg.totalAmount,
    discount_amount: pkg.discountAmount,
  });
}

/**
 * Normalize quota package rows from GET /addons/subscriptions/:id/quota-packages
 * @param {unknown} data
 * @returns {Array<object>}
 */
export function normalizeQuotaPackages(data) {
  const list = Array.isArray(data) ? data : data?.packages ?? data?.items ?? [];
  return list
    .map((row) => {
      if (!row) return null;
      const pricingId = row.pricing_id ?? row.pricingId ?? row.packageId ?? row.package_id;
      const normalized = {
        addonId: row.addon_id ?? row.addonId,
        addonCode: row.addon_code ?? row.addonCode ?? '',
        addonName: row.addon_name ?? row.addonName ?? '',
        serviceCode: String(row.service_code ?? row.serviceCode ?? '').toUpperCase(),
        quotaAmount: Number(row.quota_amount ?? row.quotaAmount ?? 0),
        pricingId: pricingId != null ? Number(pricingId) : null,
        originalPrice: row.original_price ?? row.originalPrice,
        discountAmount: row.discount_amount ?? row.discountAmount,
        taxableAmount: row.taxable_amount ?? row.taxableAmount,
        taxName: row.tax_name ?? row.taxName ?? 'GST',
        taxPercentage: row.tax_percentage ?? row.taxPercentage,
        taxAmount: row.tax_amount ?? row.taxAmount,
        totalAmount: row.total_amount ?? row.totalAmount ?? '0',
        currencyCode: row.currency_code ?? row.currencyCode ?? 'INR',
        validityType: row.validity_type ?? row.validityType ?? '',
        status: row.status ?? 'ACTIVE',
        raw: row,
      };
      return { ...normalized, taxPricing: buildQuotaTaxPricing(normalized) };
    })
    .filter(Boolean)
    .filter((p) => String(p.status).toUpperCase() === 'ACTIVE');
}

/**
 * Packages for a service, sorted by quota ascending (smallest pack first).
 * @param {Array<object>} packages
 * @param {string} serviceCode
 */
export function filterQuotaPackagesByService(packages, serviceCode) {
  const code = String(serviceCode || '').toUpperCase();
  return [...packages]
    .filter((p) => p.serviceCode === code)
    .sort((a, b) => a.quotaAmount - b.quotaAmount);
}

/**
 * Recommended pack: smallest active pack for the service (e.g. 10 Users).
 * @param {Array<object>} packages
 * @param {string} serviceCode
 */
export function pickRecommendedQuotaPackage(packages, serviceCode) {
  const filtered = filterQuotaPackagesByService(packages, serviceCode);
  return filtered[0] ?? null;
}
