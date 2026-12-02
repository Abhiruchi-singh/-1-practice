import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Calendar,
  CreditCard,
  Hash,
  Loader2,
  Mail,
  Package,
  Phone,
  ShoppingBag,
  UserRound,
  AlertCircle,
  PackagePlus,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import bookingService, {
  formatCatalogBookingDate,
  formatCatalogMoney,
  formatCatalogTimeRange,
  getCatalogAmountPaid,
  getCatalogPaymentStatusMeta,
  isTerminalCatalogOrderStatus,
  normalizeCatalogOrderToTableRow,
  normalizeCatalogPaymentMethod,
  normalizeCatalogPaymentStage,
  normalizeCatalogPaymentStatus,
} from '../../services/bookingService';
import { SubPageWrapper } from '../ui';
import PageWrapper from '../Layout/PageWrapper';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import { bookingDateLocale } from './bookingLocale';
import CatalogCustomerDetailsModal from './CatalogCustomerDetailsModal';
import CatalogPaymentDetailsModal from './CatalogPaymentDetailsModal';
import CatalogOrderStatusModal from './CatalogOrderStatusModal';

const AVATAR_PALETTE = [
  'bg-[#dbeafe] text-[#1e40af]',
  'bg-violet-50 text-violet-600',
  'bg-indigo-50 text-indigo-700',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-sky-50 text-sky-700',
  'bg-amber-50 text-amber-700',
  'bg-cyan-50 text-cyan-700',
];

const avatarColor = (name = '') =>
  AVATAR_PALETTE[(name.charCodeAt(0) || 0) % AVATAR_PALETTE.length];

const ORDER_STATUS_LABEL_KEYS = {
  PENDING: 'catalogBookingStatusPending',
  CONFIRMED: 'catalogBookingStatusConfirmed',
  IN_PROGRESS: 'catalogBookingStatusInProgress',
  COMPLETED: 'catalogBookingStatusCompleted',
  CANCELLED: 'catalogBookingStatusCancelled',
  NO_SHOW: 'catalogBookingStatusNoShow',
};

const ORDER_STATUS_STYLE = {
  PENDING: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-500' },
  CONFIRMED: { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#bfdbfe]', dot: 'bg-[#1d4ed8]' },
  IN_PROGRESS: { bg: 'bg-sky-50', text: 'text-sky-800', border: 'border-sky-200', dot: 'bg-sky-500' },
  COMPLETED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  CANCELLED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
  NO_SHOW: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-500' },
};

const STAGE_LABEL_KEYS = {
  UNPAID: 'catalogPaymentStageUnpaid',
  ADVANCE_PAID: 'catalogPaymentStageAdvancePaid',
  FULLY_PAID: 'catalogPaymentStageFullyPaid',
  PARTIALLY_REFUNDED: 'catalogPaymentStagePartiallyRefunded',
  REFUNDED: 'catalogPaymentStageRefunded',
};

const METHOD_LABEL_KEYS = {
  CASH: 'catalogPaymentMethodCash',
  QR: 'catalogPaymentMethodQr',
  ONLINE: 'catalogPaymentMethodOnline',
  PAYMENT_GATEWAY: 'catalogPaymentMethodGateway',
  CREDIT_CARD: 'catalogPaymentMethodCreditCard',
  DEBIT_CARD: 'catalogPaymentMethodDebitCard',
};

function getOrderIdCandidates(row) {
  return [row?.order_id, row?.orderId, row?.id, row?.booking_id];
}

function resolveOrderId(rowOrId) {
  if (rowOrId == null || rowOrId === '') return null;
  if (typeof rowOrId !== 'object') {
    const n = Number(rowOrId);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  for (const c of getOrderIdCandidates(rowOrId)) {
    if (c === undefined || c === null || c === '') continue;
    const n = Number(c);
    if (Number.isInteger(n) && n > 0) return n;
  }
  return null;
}

function formatDateTime(iso, locale) {
  if (!iso || typeof iso !== 'string') return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale || undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function formatDisplayDate(value, locale) {
  if (!value) return '—';
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    if (Number.isNaN(date.getTime())) return raw;
    return date.toLocaleDateString(locale || undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return formatCatalogBookingDate(raw);
}

function DetailRow({ label, value, mono }) {
  if (value == null || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-[#e9edef]/80 last:border-0">
      <span className="text-[11px] text-[#667781] shrink-0">{label}</span>
      <span
        className={`text-[12px] font-semibold text-[#111b21] text-right break-words min-w-0 ${
          mono ? 'tabular-nums' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children, action }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-[#f0f2f5] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8]">
              <Icon size={14} strokeWidth={2} />
            </div>
          ) : null}
          <h3 className="truncate text-[13px] font-semibold tracking-tight text-[#111b21]">{title}</h3>
        </div>
        {action || null}
      </div>
      <div className="px-4 py-3.5">{children}</div>
    </div>
  );
}

function StatusPill({ className, dot, children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-wide shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

const BookingDetails = () => {
  const { orderId: orderIdParam } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { t, language } = useLanguage();
  const dateLocale = bookingDateLocale(language);

  const seedBooking = location.state?.booking
    ? normalizeCatalogOrderToTableRow(location.state.booking)
    : null;
  const orderId = resolveOrderId(orderIdParam) || resolveOrderId(seedBooking);

  const [booking, setBooking] = useState(seedBooking);
  const [loading, setLoading] = useState(!seedBooking);
  const [error, setError] = useState('');
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [customerSubmitting, setCustomerSubmitting] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setError(t('booking.bookingDetailsMissingId'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const row = await bookingService.fetchCatalogOrderById(orderId);
      setBooking(row);
    } catch (err) {
      setError(err?.message || t('booking.bookingDetailsLoadError'));
    } finally {
      setLoading(false);
    }
  }, [orderId, t]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const applyLocalPatch = useCallback((patch) => {
    setBooking((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (patch.client_name != null) next.name = patch.client_name;
      if (patch.client_email != null) next.booking_user_email = patch.client_email;
      if (patch.client_mobile != null) {
        next.booking_user_mobile_no = patch.client_mobile;
        next.client_mobile = patch.client_mobile;
      }
      if (patch.order_status != null || patch.catalog_status != null) {
        const status = String(patch.order_status || patch.catalog_status).toUpperCase();
        next.catalog_status = status;
        next.booking_status = status;
        next.order_status = status;
        next.is_completed = status === 'COMPLETED' ? 'completed' : 'pending';
      }
      if (patch.payment_status != null) {
        const nextPaymentStatus = normalizeCatalogPaymentStatus(patch.payment_status);
        const paymentStatusMeta = getCatalogPaymentStatusMeta(nextPaymentStatus);
        next.payment_status = nextPaymentStatus;
        next.catalog_payment_status = nextPaymentStatus;
        next.paid_status = paymentStatusMeta.paid_status;
      }
      if (patch.payment_stage != null) {
        next.payment_stage = normalizeCatalogPaymentStage(patch.payment_stage);
      }
      if (patch.payment_method != null) {
        next.payment_method = normalizeCatalogPaymentMethod(patch.payment_method);
      }
      if ('completed_payment_at' in patch && patch.completed_payment_at == null) {
        // Not sent to the API for unpaid statuses, so keep whatever the order already had.
        next.completed_payment_at = prev.completed_payment_at;
      }
      return next;
    });
  }, []);

  const handleCustomerSubmit = async (payload) => {
    if (!orderId) return;
    setCustomerSubmitting(true);
    try {
      await bookingService.updateCatalogCustomerDetails(orderId, payload);
      applyLocalPatch(payload);
      toast.success(t('booking.catalogCustomerUpdated'));
      setCustomerModalOpen(false);
      loadOrder();
    } catch (err) {
      toast.error(err?.message || t('booking.catalogCustomerUpdateError'));
    } finally {
      setCustomerSubmitting(false);
    }
  };

  const handlePaymentSubmit = async (payload) => {
    if (!orderId) return;
    setPaymentSubmitting(true);
    try {
      await bookingService.updateCatalogPaymentDetails(orderId, payload);
      applyLocalPatch(payload);
      toast.success(t('booking.catalogPaymentUpdated'));
      setPaymentModalOpen(false);
      loadOrder();
    } catch (err) {
      toast.error(err?.message || t('booking.catalogPaymentUpdateError'));
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleStatusSubmit = async (nextOrderStatus) => {
    if (!orderId) return;
    setStatusSubmitting(true);
    try {
      await bookingService.updateTenantCatalogOrderStatus(orderId, nextOrderStatus);
      applyLocalPatch({ catalog_status: nextOrderStatus, order_status: nextOrderStatus });
      toast.success(t('booking.catalogStatusUpdated'));
      setStatusModalOpen(false);
      loadOrder();
    } catch (err) {
      toast.error(err?.message || t('booking.catalogStatusUpdateError'));
    } finally {
      setStatusSubmitting(false);
    }
  };

  const meta = useMemo(
    () => (booking?.meta && typeof booking.meta === 'object' ? booking.meta : {}),
    [booking],
  );

  const items = useMemo(
    () => (Array.isArray(booking?.items) ? booking.items : []),
    [booking],
  );

  const extraPurchaseNotes = String(
    booking?.extra_purchase_notes
    ?? booking?.extraPurchaseNotes
    ?? meta.extraPurchaseNotes
    ?? meta.extraBuyNotes
    ?? booking?.extra_buy_notes
    ?? booking?.extraBuyNotes
    ?? '',
  ).trim();
  const extraPurchaseAmount = Number(
    booking?.extra_purchase_amount
    ?? booking?.extraPurchaseAmount
    ?? meta.extraPurchaseAmount
    ?? meta.extraBuyPricing
    ?? booking?.extra_buy_pricing
    ?? booking?.extraBuyPricing
    ?? 0,
  );
  const hasExtraPurchase = Boolean(
    Number(booking?.has_extra_purchase ?? booking?.hasExtraPurchase ?? meta.hasExtraPurchase) === 1
    || extraPurchaseNotes
    || (Number.isFinite(extraPurchaseAmount) && extraPurchaseAmount > 0),
  );

  const orderStatus = String(booking?.catalog_status || booking?.order_status || 'PENDING').toUpperCase();
  const statusStyle = ORDER_STATUS_STYLE[orderStatus] || ORDER_STATUS_STYLE.PENDING;
  const paymentStatus = normalizeCatalogPaymentStatus(
    booking?.catalog_payment_status ?? booking?.payment_status,
  );
  const paymentMeta = getCatalogPaymentStatusMeta(paymentStatus);
  const paymentMethod = normalizeCatalogPaymentMethod(
    booking?.payment_method || meta.paymentMethod,
  );
  const paymentStage = normalizeCatalogPaymentStage(booking?.payment_stage);
  const currency = booking?.currency_code || booking?.currency || 'INR';
  const amountPaid = getCatalogAmountPaid(booking);
  const paymentMethodFee = Number(meta.paymentMethodFee ?? booking?.payment_method_fee);
  const canUpdateStatus = Boolean(booking && !isTerminalCatalogOrderStatus(orderStatus));
  const clientName = booking?.name || booking?.client_name || t('booking.clientFallback');
  const clientColor = avatarColor(clientName);
  const money = (amount) => formatCatalogMoney(amount, currency);

  const goBack = () => navigate('/dashboard/booking');

  const backButton = (
    <button
      type="button"
      onClick={goBack}
      title={t('booking.bookingDetailsBack')}
      aria-label={t('booking.bookingDetailsBack')}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#54656f] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
    >
      <ArrowLeft size={16} strokeWidth={2} aria-hidden />
    </button>
  );

  if (!orderId) {
    return (
      <PageWrapper
        title={t('booking.bookingDetailsTitle')}
        headerBeforeTitle={backButton}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-white">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f2f5]">
            <Calendar size={24} className="text-slate-300" />
          </div>
          <p className="text-[13px] font-semibold text-[#667781]">
            {t('booking.bookingDetailsMissingId')}
          </p>
        </div>
      </PageWrapper>
    );
  }

  if (loading && !booking) {
    return (
      <PageWrapper
        title={t('booking.bookingDetailsTitle')}
        headerBeforeTitle={backButton}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-white">
          <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
          <p className="text-[12px] font-medium text-[#667781]">{t('booking.bookingDetailsLoading')}</p>
        </div>
      </PageWrapper>
    );
  }

  if (error && !booking) {
    return (
      <PageWrapper
        title={t('booking.bookingDetailsTitle')}
        headerBeforeTitle={backButton}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-white px-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
            <AlertCircle size={24} className="text-rose-400" />
          </div>
          <p className="max-w-sm text-center text-[13px] font-semibold text-[#667781]">{error}</p>
          <button
            type="button"
            onClick={loadOrder}
            className="rounded-xl bg-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1e40af]"
          >
            {t('booking.bookingDetailsRetry')}
          </button>
        </div>
      </PageWrapper>
    );
  }

  const scheduleLabel = [
    formatDisplayDate(booking?.scheduled_date, dateLocale),
    booking?.scheduled_time
      || formatCatalogTimeRange(booking?.scheduled_start, booking?.scheduled_end),
  ].filter(Boolean).join(' · ');

  return (
    <PageWrapper
      title={t('booking.bookingDetailsTitle')}
      headerBeforeTitle={backButton}
      headerRight={(
        canUpdateStatus ? (
          <button
            type="button"
            onClick={() => setStatusModalOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#dbeafe]"
          >
            {t('booking.updateCatalogStatus')}
          </button>
        ) : null
      )}
    >
      <SubPageWrapper maxWidth="max-w-6xl" innerClassName="space-y-3">
        {error ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            {error}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-4 sm:px-5">
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[18px] font-bold ${clientColor}`}
                >
                  {clientName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-bold tracking-tight text-[#111b21]">
                    {clientName}
                  </h2>
                  <p className="mt-1 text-[12px] text-[#667781]">
                    {t('booking.bookingDetailsOrderLabel').replace('{{id}}', String(orderId))}
                    {scheduleLabel ? ` · ${scheduleLabel}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 sm:px-2">
                <StatusPill
                  className={`${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                  dot={statusStyle.dot}
                >
                  {t(`booking.${ORDER_STATUS_LABEL_KEYS[orderStatus] || ORDER_STATUS_LABEL_KEYS.PENDING}`)}
                </StatusPill>
                <StatusPill
                  className={`${paymentMeta.bg} ${paymentMeta.text} ${paymentMeta.border}`}
                  dot={paymentMeta.dot}
                >
                  {t(`booking.${paymentMeta.labelKey}`)}
                </StatusPill>
                {loading ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#667781]">
                    <Loader2 size={11} className="animate-spin" />
                    {t('booking.bookingDetailsRefreshing')}
                  </span>
                ) : null}
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[11px] font-medium text-[#8696a0]">{t('booking.bookingDetailsTotal')}</p>
                <p className="mt-0.5 text-[20px] font-bold tabular-nums text-[#1d4ed8]">
                  {money(booking?.total_amount ?? booking?.price)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#f0f2f5] px-4 py-3 sm:px-5">
            {(booking?.booking_user_email || booking?.client_email) ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] text-[#667781]">
                <Mail size={13} className="shrink-0 text-[#8696a0]" />
                <span className="truncate">{booking?.booking_user_email || booking?.client_email}</span>
              </span>
            ) : null}
            {(booking?.booking_user_mobile_no || booking?.client_mobile) ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#667781]">
                <Phone size={13} className="shrink-0 text-[#8696a0]" />
                <span>{booking?.booking_user_mobile_no || booking?.client_mobile}</span>
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setCustomerModalOpen(true)}
              className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667781] transition-colors hover:text-[#1d4ed8]"
            >
              <UserRound size={13} />
              {t('booking.editCustomer')}
            </button>
          </div>

          {booking?.notes ? (
            <div className="border-t border-[#f0f2f5] px-4 py-3 sm:px-5">
              <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                {t('booking.bookingDetailsNotes')}
              </p>
              <p className="whitespace-pre-wrap text-[12px] text-[#111b21]">{booking.notes}</p>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <SectionCard title={t('booking.bookingDetailsSchedule')} icon={Calendar}>
              <DetailRow
                label={t('booking.bookingDetailsService')}
                value={booking?.service_name || meta.serviceName || '—'}
              />
              <DetailRow
                label={t('booking.bookingDetailsVariant')}
                value={meta.variantName || items[0]?.variant_name || ''}
              />
              <DetailRow
                label={t('booking.bookingDetailsDate')}
                value={formatDisplayDate(booking?.scheduled_date, dateLocale)}
              />
              <DetailRow
                label={t('booking.bookingDetailsTime')}
                value={
                  booking?.scheduled_time
                  || formatCatalogTimeRange(booking?.scheduled_start, booking?.scheduled_end)
                  || '—'
                }
              />
              <DetailRow
                label={t('booking.bookingDetailsDuration')}
                value={
                  booking?.duration || meta.durationMinutes
                    ? t('booking.durationMinutes').replace(
                      '{{count}}',
                      String(booking?.duration || meta.durationMinutes),
                    )
                    : ''
                }
              />
              <DetailRow
                label={t('booking.bookingDetailsStaff')}
                value={booking?.provider_name || meta.resourceName || ''}
              />
              <DetailRow
                label={t('booking.bookingDetailsSeat')}
                value={
                  meta.seatLabel || meta.seatNumber != null
                    ? String(meta.seatLabel || meta.seatNumber)
                    : ''
                }
              />
              <DetailRow
                label={t('booking.bookingDetailsMethod')}
                value={meta.bookingMethod || ''}
              />
            </SectionCard>

            <SectionCard title={t('booking.bookingDetailsItems')} icon={Package}>
              {items.length === 0 ? (
                <p className="py-2 text-[12px] text-[#667781]">{t('booking.bookingDetailsNoItems')}</p>
              ) : (
                <div className="-mx-1 overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left">
                    <thead>
                      <tr className="text-[10px] font-semibold uppercase tracking-wider text-[#8696a0]">
                        <th className="pb-2">{t('booking.bookingDetailsItemName')}</th>
                        <th className="pb-2 text-right">{t('booking.bookingDetailsQty')}</th>
                        <th className="pb-2 text-right">{t('booking.bookingDetailsUnit')}</th>
                        <th className="pb-2 text-right">{t('booking.bookingDetailsTax')}</th>
                        <th className="pb-2 text-right">{t('booking.bookingDetailsLineTotal')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f2f5]">
                      {items.map((item) => (
                        <tr key={item.id || `${item.variant_id}-${item.variant_name}`}>
                          <td className="py-2.5 pr-2">
                            <p className="text-[12px] font-semibold text-[#111b21]">
                              {item.variant_name || '—'}
                            </p>
                            {item.meta?.type ? (
                              <p className="text-[10px] capitalize text-[#8696a0]">{item.meta.type}</p>
                            ) : null}
                          </td>
                          <td className="py-2.5 text-right text-[12px] tabular-nums text-[#111b21]">
                            {item.quantity ?? '—'}
                          </td>
                          <td className="py-2.5 text-right text-[12px] tabular-nums text-[#111b21]">
                            {money(item.unit_price)}
                          </td>
                          <td className="py-2.5 text-right text-[12px] tabular-nums text-[#111b21]">
                            {money(item.tax_amount)}
                            {item.tax_percentage != null ? (
                              <span className="block text-[10px] text-[#8696a0]">
                                {item.tax_percentage}%
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2.5 text-right text-[12px] font-semibold tabular-nums text-[#111b21]">
                            {money(item.line_total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            {hasExtraPurchase ? (
              <SectionCard title={t('booking.bookingDetailsExtraItems')} icon={PackagePlus}>
                {extraPurchaseNotes ? (
                  <DetailRow
                    label={t('booking.bookingDetailsExtraItemsNotes')}
                    value={extraPurchaseNotes}
                  />
                ) : null}
                {Number.isFinite(extraPurchaseAmount) && extraPurchaseAmount > 0 ? (
                  <DetailRow
                    label={t('booking.bookingDetailsExtraItemsAmount')}
                    value={money(extraPurchaseAmount)}
                    mono
                  />
                ) : null}
              </SectionCard>
            ) : null}
          </div>

          <div className="space-y-3">
            <SectionCard
              title={t('booking.bookingDetailsPayment')}
              icon={Banknote}
              action={(
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4ed8] hover:text-[#1e40af]"
                >
                  <CreditCard size={12} />
                  {t('booking.updatePayment')}
                </button>
              )}
            >
              <DetailRow
                label={t('booking.catalogPaymentStatusLabel')}
                value={t(`booking.${paymentMeta.labelKey}`)}
              />
              <DetailRow
                label={t('booking.catalogPaymentStageLabel')}
                value={
                  paymentStage
                    ? t(`booking.${STAGE_LABEL_KEYS[paymentStage] || STAGE_LABEL_KEYS.UNPAID}`)
                    : ''
                }
              />
              <DetailRow
                label={t('booking.catalogPaymentMethodLabel')}
                value={
                  paymentMethod
                    ? t(`booking.${METHOD_LABEL_KEYS[paymentMethod] || METHOD_LABEL_KEYS.QR}`)
                    : ''
                }
              />
              <DetailRow
                label={t('booking.bookingDetailsUnitPrice')}
                value={money(booking?.unit_price ?? meta.listPrice)}
                mono
              />
              <DetailRow
                label={t('booking.bookingDetailsTax')}
                value={money(booking?.total_tax)}
                mono
              />
              {Number.isFinite(paymentMethodFee) && paymentMethodFee > 0 ? (
                <DetailRow
                  label={t('booking.bookingDetailsPaymentFee')}
                  value={money(paymentMethodFee)}
                  mono
                />
              ) : null}
              {(Number(booking?.total_discount) > 0
                || Number(booking?.offer_discount) > 0
                || Number(booking?.referral_discount) > 0) ? (
                <DetailRow
                  label={t('booking.bookingDetailsDiscount')}
                  value={`-${money(
                    booking?.total_discount
                    ?? (
                      Number(booking?.offer_discount || 0)
                      + Number(booking?.referral_discount || 0)
                    ),
                  )}`}
                  mono
                />
              ) : null}
              {Number.isFinite(extraPurchaseAmount) && extraPurchaseAmount > 0 ? (
                <DetailRow
                  label={t('booking.bookingDetailsExtraItems')}
                  value={`+${money(extraPurchaseAmount)}`}
                  mono
                />
              ) : null}
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#f0f2f5] pt-2.5">
                <span className="text-[12px] font-semibold text-[#111b21]">
                  {t('booking.bookingDetailsTotal')}
                </span>
                <span className="text-[16px] font-bold tabular-nums text-[#1d4ed8]">
                  {money(booking?.total_amount ?? booking?.price)}
                </span>
              </div>
              <DetailRow
                label={t('booking.bookingDetailsAmountPaid')}
                value={money(amountPaid)}
                mono
              />
              {Number(booking?.balance_amount) > 0 ? (
                <DetailRow
                  label={t('booking.bookingDetailsBalance')}
                  value={money(booking.balance_amount)}
                  mono
                />
              ) : null}
              <DetailRow
                label={t('booking.catalogPaymentCompletedAtLabel')}
                value={formatDateTime(booking?.completed_payment_at, dateLocale)}
              />
            </SectionCard>

            <SectionCard title={t('booking.bookingDetailsMeta')} icon={Hash}>
              <DetailRow label={t('booking.bookingDetailsOrderId')} value={`#${orderId}`} />
              <DetailRow
                label={t('booking.bookingDetailsCatalogType')}
                value={booking?.catalog_type || ''}
              />
              <DetailRow
                label={t('booking.bookingDetailsChannel')}
                value={(
                  <span className="inline-flex items-center gap-1 text-violet-700">
                    <ShoppingBag size={11} />
                    {t('booking.channelCatalogue')}
                  </span>
                )}
              />
              {(booking?.referral_code || meta.referralCode) ? (
                <DetailRow
                  label={t('booking.referralCodeLabel')}
                  value={booking?.referral_code || meta.referralCode}
                />
              ) : null}
              {booking?.influencer_name ? (
                <DetailRow
                  label={t('booking.influencerLabel')}
                  value={booking.influencer_name}
                />
              ) : null}
              <DetailRow
                label={t('booking.bookingDetailsBookedOn')}
                value={formatDateTime(booking?.created_at, dateLocale)}
              />
              <DetailRow
                label={t('booking.bookingDetailsUpdatedOn')}
                value={formatDateTime(booking?.updated_at, dateLocale)}
              />
              {booking?.razorpay_order_id ? (
                <DetailRow
                  label={t('booking.bookingDetailsRazorpayOrder')}
                  value={booking.razorpay_order_id}
                />
              ) : null}
              {booking?.payment_mode || meta.paymentMode ? (
                <DetailRow
                  label={t('booking.bookingDetailsPaymentMode')}
                  value={(() => {
                    const raw = String(booking?.payment_mode || meta.paymentMode || '');
                    const normalized = normalizeCatalogPaymentMethod(raw) || raw.toUpperCase().replace(/\s+/g, '_');
                    const key = METHOD_LABEL_KEYS[normalized];
                    return key ? t(`booking.${key}`) : raw.replace(/_/g, ' ');
                  })()}
                />
              ) : null}
            </SectionCard>
          </div>
        </div>
      </SubPageWrapper>

      <CatalogCustomerDetailsModal
        isOpen={customerModalOpen}
        booking={booking}
        onClose={() => setCustomerModalOpen(false)}
        onSubmit={handleCustomerSubmit}
        isSubmitting={customerSubmitting}
      />
      <CatalogPaymentDetailsModal
        isOpen={paymentModalOpen}
        booking={booking}
        onClose={() => setPaymentModalOpen(false)}
        onSubmit={handlePaymentSubmit}
        isSubmitting={paymentSubmitting}
      />
      <CatalogOrderStatusModal
        isOpen={statusModalOpen}
        booking={booking}
        onClose={() => setStatusModalOpen(false)}
        onSubmit={handleStatusSubmit}
        isSubmitting={statusSubmitting}
      />
    </PageWrapper>
  );
};

export default BookingDetails;
