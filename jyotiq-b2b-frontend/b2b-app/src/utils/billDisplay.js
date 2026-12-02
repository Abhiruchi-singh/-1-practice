/** Display helpers for tenant bills (post–cron consolidated charges). */

import {
  billingStatusVariant,
  formatBillingDate,
  formatBillingStatusLabel,
  formatMoney,
  formatServiceCodeLabel,
} from './billingDisplay.js';

const PAID_STATUSES = new Set(['PAID', 'SETTLED', 'COMPLETED', 'SUCCESS']);
const PAYABLE_STATUSES = new Set([
  'PENDING',
  'UNPAID',
  'DUE',
  'OVERDUE',
  'AWAITING_PAYMENT',
  'OPEN',
  'GENERATED',
  'ISSUED',
]);

/**
 * @param {object|null|undefined} bill
 */
export function isBillAwaitingPayment(bill) {
  if (!bill) return false;
  if (bill.paidAt) return false;

  const status = String(bill.status || '').toUpperCase();
  if (!status) return true;
  if (PAID_STATUSES.has(status)) return false;
  if (PAYABLE_STATUSES.has(status)) return true;
  if (status.includes('PENDING') || status.includes('UNPAID')) return true;
  return !PAID_STATUSES.has(status);
}

/**
 * @param {object|null|undefined} raw
 */
export function normalizeBillSummary(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const status = raw.status ?? raw.bill_status ?? raw.payment_status ?? null;

  return {
    id: raw.id ?? raw.bill_id ?? raw.billId ?? null,
    tenantId: raw.tenant_id ?? raw.tenantId ?? null,
    status,
    statusLabel: formatBillStatusLabel(status),
    statusVariant: billStatusVariant(status),
    totalAmount: raw.total_amount ?? raw.totalAmount ?? raw.amount ?? raw.total ?? null,
    currencyCode: raw.currency_code ?? raw.currencyCode ?? 'INR',
    createdAt: raw.created_at ?? raw.createdAt ?? null,
    dueAt: raw.due_at ?? raw.due_date ?? raw.dueAt ?? null,
    paidAt: raw.paid_at ?? raw.paidAt ?? null,
    periodStart: raw.billing_cycle_start ?? raw.period_start ?? raw.periodStart ?? null,
    periodEnd: raw.billing_cycle_end ?? raw.period_end ?? raw.periodEnd ?? null,
    itemCount:
      raw.item_count ??
      raw.items_count ??
      (Array.isArray(raw.bill_items) ? raw.bill_items.length : null) ??
      (Array.isArray(raw.items) ? raw.items.length : null),
    description: raw.description ?? raw.remarks ?? raw.title ?? null,
    awaitingPayment: isBillAwaitingPayment({
      status,
      paidAt: raw.paid_at ?? raw.paidAt ?? null,
    }),
  };
}

/**
 * @param {object|null|undefined} item
 */
function normalizeBillLineItem(item) {
  if (!item || typeof item !== 'object') return null;
  return {
    id: item.id ?? null,
    serviceCode: item.service_code ?? item.serviceCode ?? '',
    serviceLabel: formatServiceCodeLabel(item.service_code ?? item.serviceCode),
    quantity: Number(item.quantity ?? 0) || 0,
    unitPrice: item.unit_price ?? item.unitPrice ?? null,
    totalCost: item.total_cost ?? item.totalCost ?? item.amount ?? null,
    remarks: item.remarks ?? null,
  };
}

/**
 * @param {object|null|undefined} raw
 */
export function normalizeBillDetail(raw) {
  const summary = normalizeBillSummary(raw);
  if (!summary) return null;

  const items = Array.isArray(raw?.bill_items)
    ? raw.bill_items
    : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.line_items)
        ? raw.line_items
        : [];

  return {
    ...summary,
    lineItems: items.map(normalizeBillLineItem).filter(Boolean),
  };
}

/**
 * @param {unknown} data
 * @returns {Array<ReturnType<typeof normalizeBillSummary>>}
 */
export function normalizeTenantBillsResponse(data) {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.bills)
      ? data.bills
      : Array.isArray(data?.items)
        ? data.items
        : [];

  return list.map(normalizeBillSummary).filter(Boolean);
}

/**
 * @param {string|null|undefined} status
 */
export function formatBillStatusLabel(status) {
  if (!status) return '—';
  const key = String(status).toUpperCase();
  const mapped = formatBillingStatusLabel(key);
  if (mapped !== '—') return mapped;
  if (key === 'PAID') return 'Paid';
  if (key === 'UNPAID' || key === 'OPEN') return 'Payment due';
  if (key === 'GENERATED' || key === 'ISSUED') return 'Ready to pay';
  return key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, ' ');
}

/**
 * @param {string|null|undefined} status
 */
export function billStatusVariant(status) {
  if (!status) return 'neutral';
  const key = String(status).toUpperCase();
  if (PAID_STATUSES.has(key)) return 'success';
  if (PAYABLE_STATUSES.has(key) || key.includes('PENDING') || key.includes('UNPAID')) {
    return billingStatusVariant('PENDING');
  }
  if (key === 'CANCELLED' || key === 'CANCELED') return 'neutral';
  return billingStatusVariant(status);
}

/**
 * @param {object|null|undefined} bill
 */
export function formatBillPeriodLabel(bill) {
  if (!bill) return '—';
  const start = formatBillingDate(bill.periodStart);
  const end = formatBillingDate(bill.periodEnd);
  if (start !== '—' && end !== '—') return `${start} – ${end}`;
  if (start !== '—') return `From ${start}`;
  if (end !== '—') return `Until ${end}`;
  return formatBillingDate(bill.createdAt);
}

/**
 * @param {object|null|undefined} bill
 */
export function formatBillAmount(bill) {
  return formatMoney(bill?.totalAmount, bill?.currencyCode);
}
