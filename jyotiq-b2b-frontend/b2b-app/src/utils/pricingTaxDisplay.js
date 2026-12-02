import { formatMoney } from './billingDisplay.js';

/**
 * Normalize plan / quota / addon pricing row with tax fields from API.
 * @param {object} row
 */
export function normalizeTaxPricingRow(row) {
  if (!row) return null;

  const originalPrice = row.original_price ?? row.originalPrice ?? row.base_amount ?? row.baseAmount;
  const subtotal =
    row.subtotal ??
    row.taxable_amount ??
    row.taxableAmount ??
    originalPrice;
  let discountAmount = Number(row.discount_amount ?? row.discountAmount ?? 0);
  if (discountAmount <= 0 && originalPrice != null && subtotal != null) {
    const diff = Number(originalPrice) - Number(subtotal);
    if (Number.isFinite(diff) && diff > 0.01) discountAmount = diff;
  }
  const taxAmount = row.tax_amount ?? row.taxAmount;
  const totalAmount = row.total_amount ?? row.totalAmount;
  const taxPercentage = row.tax_percentage ?? row.taxPercentage;

  if (subtotal == null && totalAmount == null) return null;

  return {
    label: row.plan_name ?? row.planName ?? row.addon_name ?? row.addonName ?? '',
    currencyCode: row.currency_code ?? row.currencyCode ?? 'INR',
    originalPrice,
    subtotal,
    discountAmount: discountAmount > 0 ? discountAmount : null,
    discountType: row.discount_type ?? row.discountType,
    discountValue: row.discount_value ?? row.discountValue,
    taxName: row.tax_name ?? row.taxName ?? 'GST',
    taxCode: row.tax_code ?? row.taxCode,
    taxPercentage,
    taxAmount,
    totalAmount,
    isEstimated: false,
  };
}

/**
 * Per-seat overage from check-access has cost only — derive GST split for display (total treated as tax-inclusive).
 * @param {number} overageCost
 * @param {string} [currencyCode]
 * @param {number} [taxPercentage]
 */
export function deriveOverageTaxPricing(overageCost, currencyCode = 'INR', taxPercentage = 18) {
  const total = Number(overageCost) || 0;
  if (total <= 0) return null;

  const rate = Number(taxPercentage) || 18;
  const taxable = total / (1 + rate / 100);
  const tax = total - taxable;

  return {
    label: '',
    currencyCode,
    subtotal: taxable,
    taxName: 'GST',
    taxPercentage: String(rate),
    taxAmount: tax,
    totalAmount: total,
    isEstimated: true,
  };
}

/**
 * @param {ReturnType<normalizeTaxPricingRow>} pricing
 */
export function formatTaxLineValue(pricing, field) {
  if (!pricing) return '—';
  const value = pricing[field];
  return formatMoney(value, pricing.currencyCode);
}
