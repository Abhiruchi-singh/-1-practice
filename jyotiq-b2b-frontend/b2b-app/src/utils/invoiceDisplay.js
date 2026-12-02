/** Display helpers for invoices UI */

import { formatBillingDate, formatMoney } from './billingDisplay.js';

const INVOICE_STATUS_VARIANT = {
  PAID: 'success',
  COMPLETED: 'success',
  SUCCESS: 'success',
  SETTLED: 'success',
  PENDING: 'warning',
  UNPAID: 'warning',
  OPEN: 'warning',
  DUE: 'warning',
  PARTIALLY_PAID: 'warning',
  OVERDUE: 'danger',
  FAILED: 'danger',
  VOID: 'danger',
  CANCELLED: 'danger',
  CANCELED: 'danger',
  REFUNDED: 'info',
  DRAFT: 'neutral',
};

const SOURCE_TYPE_LABELS = {
  SUBSCRIPTION: 'Subscription',
  ADDON_PURCHASE: 'Add-on purchase',
};

/**
 * @typedef {object} NormalizedInvoice
 * @property {string|number|null} id
 * @property {string|null} number
 * @property {string|null} status
 * @property {number|null} amount
 * @property {string} currencyCode
 * @property {string|null} issuedAt
 * @property {string|null} sentAt
 * @property {string|null} dueAt
 * @property {string|null} paidAt
 * @property {string|null} sourceType
 * @property {string|null} sourceRef
 * @property {string|null} paymentMethod
 * @property {string|null} clientName
 * @property {string|null} description
 * @property {string|null} downloadUrl
 */

/**
 * @param {unknown} raw
 * @returns {NormalizedInvoice|null}
 */
export function normalizeInvoice(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const row = /** @type {Record<string, unknown>} */ (raw);
  const amountRaw =
    row.amount ??
    row.totalAmount ??
    row.total_amount ??
    row.grandTotal ??
    row.grand_total ??
    row.base_amount ??
    row.baseAmount;

  const parsedAmount = Number.parseFloat(String(amountRaw ?? ''));
  const amount = Number.isFinite(parsedAmount) ? parsedAmount : null;

  return {
    id: row.id ?? row.invoiceId ?? row.invoice_id ?? null,
    number:
      row.invoiceNumber ??
      row.invoice_number ??
      row.number ??
      row.invoiceNo ??
      row.invoice_no ??
      (row.id != null ? `INV-${row.id}` : null),
    status: row.status ?? row.invoiceStatus ?? row.invoice_status ?? null,
    amount,
    currencyCode:
      row.currencyCode ??
      row.currency_code ??
      row.currency ??
      'INR',
    issuedAt:
      row.created_at ??
      row.createdAt ??
      row.issuedAt ??
      row.issued_at ??
      row.invoiceDate ??
      row.invoice_date ??
      null,
    sentAt: row.sent_at ?? row.sentAt ?? null,
    dueAt: row.dueAt ?? row.due_at ?? row.dueDate ?? row.due_date ?? null,
    paidAt:
      row.sent_at ??
      row.sentAt ??
      row.paidAt ??
      row.paid_at ??
      row.paidDate ??
      row.paid_date ??
      null,
    sourceType: row.source_type ?? row.sourceType ?? null,
    sourceRef: row.source_ref ?? row.sourceRef ?? null,
    paymentMethod: row.payment_method ?? row.paymentMethod ?? null,
    clientName: row.client_name ?? row.clientName ?? null,
    description:
      formatSourceTypeLabel(row.source_type ?? row.sourceType) ??
      row.description ??
      row.note ??
      row.notes ??
      null,
    downloadUrl:
      row.grovit_url ??
      row.grovitUrl ??
      row.downloadUrl ??
      row.download_url ??
      row.pdfUrl ??
      row.pdf_url ??
      row.documentUrl ??
      row.document_url ??
      row.invoiceUrl ??
      row.invoice_url ??
      null,
  };
}

/**
 * @param {unknown} sourceType
 */
export function formatSourceTypeLabel(sourceType) {
  if (!sourceType) return null;
  const key = String(sourceType).toUpperCase();
  if (SOURCE_TYPE_LABELS[key]) return SOURCE_TYPE_LABELS[key];
  return String(sourceType)
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/**
 * @param {unknown} data
 * @returns {NormalizedInvoice[]}
 */
export function normalizeInvoiceListResponse(data) {
  let list = [];

  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === 'object') {
    const obj = /** @type {Record<string, unknown>} */ (data);
    const candidate =
      obj.invoices ??
      obj.items ??
      obj.list ??
      obj.records ??
      obj.results ??
      obj.data;
    list = Array.isArray(candidate) ? candidate : [];
  }

  return list
    .map(normalizeInvoice)
    .filter(Boolean)
    .sort((a, b) => {
      const aTime = a.issuedAt ? new Date(a.issuedAt).getTime() : 0;
      const bTime = b.issuedAt ? new Date(b.issuedAt).getTime() : 0;
      return bTime - aTime;
    });
}

/**
 * @param {string|null|undefined} status
 */
export function invoiceStatusVariant(status) {
  if (!status) return 'neutral';
  return INVOICE_STATUS_VARIANT[String(status).toUpperCase()] ?? 'neutral';
}

/**
 * @param {string|null|undefined} status
 */
export function formatInvoiceStatusLabel(status) {
  if (!status) return '—';
  return String(status)
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/**
 * @param {NormalizedInvoice} invoice
 */
export function formatInvoiceAmount(invoice) {
  return formatMoney(invoice.amount, invoice.currencyCode);
}

export { formatBillingDate as formatInvoiceDate };
