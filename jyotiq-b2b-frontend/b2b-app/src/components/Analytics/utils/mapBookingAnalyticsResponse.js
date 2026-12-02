/**
 * Normalizes the booking-analytics SUMMARY API response into a render-ready
 * shape for the dashboard overview.
 *
 * API returns `data` as an array (one aggregated row per currency_code).
 * Most numeric fields arrive as strings; a couple arrive as numbers — this
 * mapper coerces everything to numbers and groups status/payment breakdowns.
 *
 * Output shape:
 *   {
 *     currencyCode,
 *     totalOrders, bookingsCount, ordersCount, purchasesCount, visitsCount,
 *     uniqueClients,
 *     statusBreakdown: [{ key, label, value, color }],
 *     paymentBreakdown: [{ key, label, value, color }],
 *     grossRevenue, netRevenue, totalCollected, totalOutstanding,
 *     totalAdvanceCollected, totalDiscounts,
 *     avgOrderValue, maxOrderValue, minOrderValue,
 *     collectionRate, cancellationRate, completionRate,
 *     earliestOrder, latestOrder,
 *   }
 */

const num = (v) => {
  if (v === null || v === undefined || v === '') return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Order-status buckets → donut segments. Colors match the dashboard palette.
const STATUS_BUCKETS = [
  { key: 'orders_completed', labelKey: 'analytics.statusCompleted', color: '#1d4ed8' },
  { key: 'orders_in_progress', labelKey: 'analytics.statusInProgress', color: '#53bdeb' },
  { key: 'orders_confirmed', labelKey: 'analytics.statusConfirmed', color: '#60a5fa' },
  { key: 'orders_pending', labelKey: 'analytics.statusPending', color: '#fbbf24' },
  { key: 'orders_no_show', labelKey: 'analytics.statusNoShow', color: '#f97316' },
  { key: 'orders_cancelled', labelKey: 'analytics.statusCancelled', color: '#f28b82' },
];

// Payment-status buckets → payment mini-bar segments.
const PAYMENT_BUCKETS = [
  { key: 'orders_paid', labelKey: 'analytics.payPaid', color: '#16a34a' },
  { key: 'orders_partially_paid', labelKey: 'analytics.payPartiallyPaid', color: '#fbbf24' },
  { key: 'orders_payment_pending', labelKey: 'analytics.payPending', color: '#f97316' },
  { key: 'orders_refunded', labelKey: 'analytics.payRefunded', color: '#6366f1' },
  { key: 'orders_payment_failed', labelKey: 'analytics.payFailed', color: '#ef4444' },
];

/**
 * Maps a single currency row from the API `data` array.
 * @param {Object} row raw API row
 * @param {Function} [tx] optional i18n function for labels
 */
export function mapBookingAnalyticsRow(row, tx) {
  if (!row || typeof row !== 'object') return null;

  const t = (key, fallback) => (typeof tx === 'function' ? tx(key, fallback) : fallback);

  const statusBreakdown = STATUS_BUCKETS.map((b) => ({
    key: b.key,
    label: t(b.labelKey, b.key.replace('orders_', '').replace(/_/g, ' ')),
    value: num(row[b.key]),
    color: b.color,
  }));

  const paymentBreakdown = PAYMENT_BUCKETS.map((b) => ({
    key: b.key,
    label: t(b.labelKey, b.key.replace('orders_', '').replace(/_/g, ' ')),
    value: num(row[b.key]),
    color: b.color,
  }));

  return {
    currencyCode: String(row.currency_code || 'INR'),
    totalOrders: num(row.total_orders),
    bookingsCount: num(row.bookings_count),
    ordersCount: num(row.orders_count),
    purchasesCount: num(row.purchases_count),
    visitsCount: num(row.visits_count),
    uniqueClients: num(row.unique_clients),
    statusBreakdown,
    paymentBreakdown,
    grossRevenue: num(row.gross_revenue),
    netRevenue: num(row.net_revenue),
    totalCollected: num(row.total_collected),
    totalOutstanding: num(row.total_outstanding),
    totalAdvanceCollected: num(row.total_advance_collected),
    totalDiscounts: num(row.total_discounts),
    avgOrderValue: num(row.avg_order_value),
    maxOrderValue: num(row.max_order_value),
    minOrderValue: num(row.min_order_value),
    // Rates may exceed 100 (e.g. collection_rate_pct) — do not clamp.
    collectionRate: num(row.collection_rate_pct),
    cancellationRate: num(row.cancellation_rate_pct),
    completionRate: num(row.completion_rate_pct),
    earliestOrder: row.earliest_order || null,
    latestOrder: row.latest_order || null,
  };
}

/**
 * Maps the full booking-analytics response. Returns the first currency row
 * (the dashboard overview is single-currency per tenant for now) or null.
 * @param {Object} response raw API response ({ responseCode, data: [...] })
 * @param {Function} [tx]
 */
export function mapBookingAnalyticsResponse(response, tx) {
  if (!response) return null;
  const rows = Array.isArray(response.data) ? response.data : [];
  if (!rows.length) return null;
  return mapBookingAnalyticsRow(rows[0], tx);
}

export { STATUS_BUCKETS, PAYMENT_BUCKETS };
