import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import PageWrapper from '../Layout/PageWrapper';
import { StatCard, SpinnerPage, EmptyState, Skeleton } from '../ui';
import { useLanguage } from '../../i18n';
import {
  Filter,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  ChevronRight,
  Loader2,
  History,
  CalendarDays,
  Video,
  Banknote,
  ExternalLink,
  Play,
  LayoutList,
  LayoutGrid,
  MapPin,
  SlidersHorizontal,
  ShoppingBag,
  Smartphone,
  PlusCircle,
  Tag,
  User,
  X,
  Mail,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import bookingService, {
  isTerminalCatalogOrderStatus,
  getCatalogPaymentStatusMeta,
  getCatalogAmountPaid,
  formatCatalogMoney,
  normalizeCatalogPaymentStatus,
} from '../../services/bookingService';
import RescheduleModal from './RescheduleModal';
import { useRescheduleFlow } from './useRescheduleFlow';
import ConfirmCompleteModal from './ConfirmCompleteModal';
import CatalogOrderStatusModal from './CatalogOrderStatusModal';
import ComposeEmailDrawer from './ComposeEmailDrawer';
import { useToast } from '../shared/Toast';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { useTenantDefaults } from '../../stores/tenantDefaultsStore.js';
import { formatBookingPrice } from './bookingLocale';

/* ─────────────────────── helpers ─────────────────────── */
const AVATAR_PALETTE = [
  'bg-blue-50 text-blue-700',
  'bg-violet-50 text-violet-600',
  'bg-indigo-50 text-indigo-700',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-sky-50 text-sky-700',
  'bg-amber-50 text-amber-700',
  'bg-cyan-50 text-cyan-700',
];
const avatarColor = (id) =>
  AVATAR_PALETTE[(String(id).charCodeAt(0) || 0) % AVATAR_PALETTE.length];

const formatDuration = (duration, t) => {
  if (duration == null || duration === '') return '—';
  return t('booking.durationMinutes').replace('{{count}}', String(duration));
};

const formatCatalogRowAmount = (booking) => {
  if (booking.price == null || booking.price === '') return '—';
  return formatCatalogMoney(booking.price, booking.currency);
};

const CatalogPaymentBadge = ({ booking, t, compact = false }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const paymentStatus = normalizeCatalogPaymentStatus(
    booking.catalog_payment_status ?? booking.payment_status,
  );
  const meta = getCatalogPaymentStatusMeta(paymentStatus);
  const label = t(`booking.${meta.labelKey}`);
  const balance = parseFloat(booking.balance_amount);
  const total = parseFloat(booking.price ?? booking.total_amount);
  const paidAmount = getCatalogAmountPaid(booking);
  const currency = booking.currency;
  const hasPartialDetail =
    paymentStatus === 'PARTIAL' && Number.isFinite(balance) && balance > 0;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (rootRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const showTooltip = () => {
    if (hasPartialDetail) setOpen(true);
  };

  const hideTooltip = () => {
    if (hasPartialDetail) setOpen(false);
  };

  const toggleTooltip = (event) => {
    if (!hasPartialDetail) return;
    event.stopPropagation();
    setOpen((prev) => !prev);
  };

  return (
    <div
      ref={rootRef}
      className={`relative inline-flex min-w-0 ${compact ? 'justify-end' : 'justify-start'}`}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
    >
      <span
        role={hasPartialDetail ? 'button' : undefined}
        tabIndex={hasPartialDetail ? 0 : undefined}
        aria-expanded={hasPartialDetail ? open : undefined}
        aria-label={
          hasPartialDetail ? t('booking.catalogPaymentPartialTooltipTitle') : label
        }
        onClick={toggleTooltip}
        onKeyDown={(event) => {
          if (!hasPartialDetail) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            setOpen((prev) => !prev);
          }
        }}
        className={`inline-flex max-w-full items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-none border ${meta.border} ${meta.bg} ${meta.text} ${hasPartialDetail ? 'cursor-help hover:brightness-[0.98]' : ''
          }`}
      >
        <span className={`w-1 h-1 rounded-full shrink-0 ${meta.dot}`} />
        <span className="truncate">{label}</span>
      </span>

      {hasPartialDetail && open && (
        <div
          role="tooltip"
          className={`absolute z-[60] w-max max-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.25)] pointer-events-none ${compact ? 'right-0 bottom-full mb-1.5' : 'left-0 bottom-full mb-1.5'
            }`}
        >
          <p className="text-[10px] font-bold text-slate-800 mb-1.5">
            {t('booking.catalogPaymentPartialTooltipTitle')}
          </p>
          <dl className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-[10px]">
              <dt className="font-medium text-slate-500">
                {t('booking.catalogPaymentPartialPaidLabel')}
              </dt>
              <dd className="font-semibold text-slate-800 tabular-nums">
                {formatCatalogMoney(paidAmount, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 text-[10px]">
              <dt className="font-medium text-slate-500">
                {t('booking.catalogPaymentPartialDueLabel')}
              </dt>
              <dd className="font-semibold text-amber-800 tabular-nums">
                {formatCatalogMoney(balance, currency)}
              </dd>
            </div>
            {Number.isFinite(total) && (
              <div className="flex items-center justify-between gap-3 text-[10px] pt-1 border-t border-slate-100">
                <dt className="font-medium text-slate-500">
                  {t('booking.catalogPaymentPartialTotalLabel')}
                </dt>
                <dd className="font-semibold text-slate-800 tabular-nums">
                  {formatCatalogMoney(total, currency)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </div>
  );
};

const CatalogAmountCell = ({ booking, t, compact = false }) => (
  <div className={`flex flex-col gap-0.5 min-w-0 ${compact ? 'items-end' : 'items-start'}`}>
    <div className="text-[11px] font-semibold text-slate-900 tabular-nums whitespace-nowrap">
      {formatCatalogRowAmount(booking)}
    </div>
    <CatalogPaymentBadge booking={booking} t={t} compact={compact} />
  </div>
);

const REFERRAL_CODE_DISPLAY_MAX = 8;
const REFERRAL_TOOLTIP_WIDTH = 208;
const REFERRAL_TOOLTIP_GAP = 10;

const truncateReferralCode = (code, max = REFERRAL_CODE_DISPLAY_MAX) => {
  const value = String(code ?? '').trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max)}…`;
};

const ReferralCodeCell = ({
  referralCode,
  influencerName,
  compact = false,
  onUpdateReferralCode,
  booking,
}) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [tooltipStyle, setTooltipStyle] = useState(null);
  const triggerRef = useRef(null);

  const updateTooltipPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const viewportPad = 12;
    const estimatedHeight = influencerName ? 118 : 96;
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeBelow =
      spaceAbove < estimatedHeight + REFERRAL_TOOLTIP_GAP + viewportPad &&
      spaceBelow >= estimatedHeight + REFERRAL_TOOLTIP_GAP;

    let left = rect.left + rect.width / 2 - REFERRAL_TOOLTIP_WIDTH / 2;
    left = Math.max(
      viewportPad,
      Math.min(left, window.innerWidth - REFERRAL_TOOLTIP_WIDTH - viewportPad),
    );

    const arrowLeft = Math.max(
      16,
      Math.min(rect.left + rect.width / 2 - left, REFERRAL_TOOLTIP_WIDTH - 16),
    );

    setTooltipStyle({
      left,
      arrowLeft,
      top: placeBelow ? rect.bottom + REFERRAL_TOOLTIP_GAP : rect.top - REFERRAL_TOOLTIP_GAP,
      placement: placeBelow ? 'bottom' : 'top',
    });
  }, [influencerName]);

  useEffect(() => {
    if (!open) return undefined;

    updateTooltipPosition();

    const onReposition = () => updateTooltipPosition();
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);

    return () => {
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [open, updateTooltipPosition]);

  if (!referralCode) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onUpdateReferralCode?.(booking);
        }}
        className={`inline-flex items-center gap-1 rounded-full border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] font-semibold hover:bg-[#dbeafe] transition-all ${compact ? 'text-[9px] px-2 py-1' : 'text-[10px] px-2.5 py-1'
          }`}
      >
        <Tag size={compact ? 8 : 10} />
        {t('booking.updateReferral')}
      </button>
    );
  }

  const badgeSize = compact ? 'text-[9px] px-1.5' : 'text-[10px] px-2';
  const iconSize = compact ? 8 : 9;
  const badgeMaxWidth = compact ? 'max-w-[4.25rem]' : 'max-w-[4.75rem]';
  const displayCode = truncateReferralCode(referralCode);
  const isTruncated = displayCode !== String(referralCode).trim();

  const showTooltip = () => {
    updateTooltipPosition();
    setOpen(true);
  };

  const hideTooltip = () => {
    setOpen(false);
    setTooltipStyle(null);
  };

  const tooltip =
    open && tooltipStyle && typeof document !== 'undefined'
      ? createPortal(
        <div
          role="tooltip"
          className="pointer-events-none animate-in fade-in zoom-in-95 duration-150"
          style={{
            position: 'fixed',
            top: tooltipStyle.top,
            left: tooltipStyle.left,
            width: REFERRAL_TOOLTIP_WIDTH,
            zIndex: 9999,
            transform: tooltipStyle.placement === 'top' ? 'translateY(-100%)' : undefined,
          }}
        >
          <div className="overflow-hidden rounded-2xl border border-[#bfdbfe] bg-white shadow-[0_16px_48px_-12px_rgba(30,64,175,0.35)]">
            <div className="bg-gradient-to-br from-[#1e40af] via-[#1d4ed8] to-[#2563eb] px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 backdrop-blur-sm shrink-0">
                  <Tag size={11} className="text-white" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#dbeafe]">
                    {t('booking.referralCodeLabel')}
                  </p>
                  <p className="text-[13px] font-black tracking-wide text-white break-all leading-snug">
                    {referralCode}
                  </p>
                </div>
              </div>
            </div>

            {influencerName ? (
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-gradient-to-b from-[#eff6ff] to-white">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] ring-2 ring-white shadow-sm">
                  <User size={12} className="text-[#1e40af]" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                    {t('booking.influencerLabel')}
                  </p>
                  <p className="text-[11px] font-bold text-slate-800 break-words leading-snug">
                    {influencerName}
                  </p>
                </div>
              </div>
            ) : (
              <div className="px-3 py-2 text-[10px] font-medium text-slate-500 bg-[#eff6ff]">
                {t('booking.noInfluencerLinked')}
              </div>
            )}
          </div>

          <div
            className={`absolute h-2.5 w-2.5 rotate-45 border border-[#bfdbfe] bg-white ${tooltipStyle.placement === 'top'
                ? 'top-full -mt-[5px] border-t-0 border-l-0'
                : 'bottom-full -mb-[5px] border-b-0 border-r-0'
              }`}
            style={{ left: tooltipStyle.arrowLeft }}
          />
        </div>,
        document.body,
      )
      : null;

  return (
    <>
      <div
        className={`inline-flex min-w-0 max-w-full ${compact ? 'justify-end' : 'justify-start'}`}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
      >
        <div className={`flex min-w-0 max-w-full ${compact ? 'justify-end' : 'justify-start'}`}>
          <span
            ref={triggerRef}
            title={isTruncated ? referralCode : undefined}
            className={`inline-flex min-w-0 max-w-full items-center gap-1 font-semibold py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 cursor-default transition-all duration-200 hover:bg-violet-100 hover:border-violet-300 hover:shadow-sm ${badgeSize} ${badgeMaxWidth}`}
          >
            <Tag size={iconSize} className="shrink-0" />
            <span className="truncate">{displayCode}</span>
          </span>
        </div>
      </div>
      {tooltip}
    </>
  );
};

const CatalogFilterSelect = ({
  icon: Icon,
  label,
  value,
  onChange,
  onClear,
  allLabel,
  clearTitle,
  options,
  accent = 'brand',
}) => {
  const isActive = value !== 'all';
  const accentStyles =
    accent === 'violet'
      ? {
        icon: 'text-violet-500',
        label: 'text-violet-600',
        clear: 'bg-violet-100 hover:bg-violet-200 text-violet-600',
      }
      : {
        icon: 'text-[#1d4ed8]',
        label: 'text-[#1d4ed8]',
        clear: 'bg-[#dbeafe] hover:bg-[#bfdbfe] text-[#1d4ed8]',
      };

  return (
    <div className="inline-flex items-stretch min-w-0 max-w-full bg-white border border-[#e9edef] rounded-xl shadow-sm">
      <div className={`flex items-center gap-1 pl-2 pr-2 border-r border-[#e9edef] shrink-0 ${accentStyles.icon}`}>
        <Icon size={11} strokeWidth={2.3} className="shrink-0" />
        <span className={`text-[10px] font-bold whitespace-nowrap hidden lg:inline ${accentStyles.label}`}>
          {label}
        </span>
      </div>

      <div className="relative flex items-center min-w-0">
        <select
          value={value}
          onChange={onChange}
          title={isActive ? value : allLabel}
          className={`appearance-none bg-transparent pl-2 py-[7px] text-[11px] font-semibold text-[#111b21] focus:outline-none cursor-pointer min-w-0 w-[7.25rem] sm:w-[8.5rem] truncate ${isActive ? 'pr-11' : 'pr-7'
            }`}
        >
          <option value="all">{allLabel}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="absolute inset-y-0 right-0 flex items-center gap-0.5 pr-1.5">
          {isActive && (
            <button
              type="button"
              onClick={onClear}
              className={`flex items-center justify-center w-5 h-5 rounded-full transition-colors shrink-0 ${accentStyles.clear}`}
              title={clearTitle || label}
            >
              <X size={10} strokeWidth={2.5} />
            </button>
          )}
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="currentColor"
            className="text-[#8696a0] shrink-0 pointer-events-none"
            aria-hidden
          >
            <path
              d="M2 3.5l3 3 3-3"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

const STATUS_MAP = {
  incomplete: {
    key: 'incomplete',
    label: 'Incomplete',
    bg: 'bg-[var(--color-danger-bg)]',
    text: 'text-[var(--color-danger)]',
    dot: 'bg-[#f28b82]',
    border: 'border-[var(--color-danger-ring)]',
  },
  pending: {
    key: 'incomplete',
    label: 'Active',
    bg: 'bg-[var(--color-info-bg)]',
    text: 'text-[var(--color-brand-dark)]',
    dot: 'bg-[var(--color-brand)]',
    border: 'border-[var(--color-brand-border)]',
  },
  completed: {
    key: 'completed',
    label: 'Completed',
    bg: 'bg-[var(--color-brand-light)]',
    text: 'text-[var(--color-brand-dark)]',
    dot: 'bg-[var(--color-brand)]',
    border: 'border-[var(--color-brand-border)]',
  },
};

const isCatalogueBooking = (booking) => booking?.booking_source === 'catalogue';

const canRescheduleBooking = (booking) => {
  if (isCatalogueBooking(booking)) {
    return (
      !isTerminalCatalogOrderStatus(booking.catalog_status) &&
      String(booking.catalog_status || '').toUpperCase() !== 'NO_SHOW'
    );
  }
  const completed =
    booking.is_completed === 'completed' || booking.is_completed === 'done';
  return !completed;
};

const getStatus = (booking) => {
  if (isCatalogueBooking(booking)) {
    const s = String(booking.catalog_status || 'PENDING').toUpperCase();
    if (s === 'COMPLETED') return STATUS_MAP.completed;
    if (s === 'CANCELLED' || s === 'NO_SHOW') return STATUS_MAP.incomplete;
    if (s === 'CONFIRMED' || s === 'PENDING' || s === 'IN_PROGRESS') return STATUS_MAP.pending;
    return STATUS_MAP.pending;
  }
  if (booking.is_completed === 'completed' || booking.is_completed === 'done') {
    return STATUS_MAP.completed;
  }
  if (booking.paid_status === null && !booking.donation) return STATUS_MAP.incomplete;
  return STATUS_MAP.pending;
};

const getSessionStatusLabel = (booking, statusCfg, t) => {
  if (isCatalogueBooking(booking)) {
    const s = String(booking.catalog_status || 'PENDING').toUpperCase();
    const keyMap = {
      PENDING: 'catalogBookingStatusPending',
      CONFIRMED: 'catalogBookingStatusConfirmed',
      IN_PROGRESS: 'catalogBookingStatusInProgress',
      COMPLETED: 'catalogBookingStatusCompleted',
      CANCELLED: 'catalogBookingStatusCancelled',
      NO_SHOW: 'catalogBookingStatusNoShow',
    };
    return t(`booking.${keyMap[s] || keyMap.PENDING}`);
  }
  if (statusCfg === STATUS_MAP.incomplete) return t('booking.statusIncomplete');
  if (statusCfg === STATUS_MAP.pending) return t('booking.statusActive');
  return t('booking.statusCompleted');
};

const getTableStatusBadgeLabel = (booking, statusCfg, t) => {
  if (isCatalogueBooking(booking)) {
    const s = String(booking.catalog_status || 'PENDING').toUpperCase();
    const keyMap = {
      PENDING: 'badgePending',
      CONFIRMED: 'badgeConfirmed',
      IN_PROGRESS: 'badgeInProgress',
      COMPLETED: 'badgeCompleted',
      CANCELLED: 'badgeCancelled',
      NO_SHOW: 'badgeNoShow',
    };
    return t(`booking.${keyMap[s] || keyMap.PENDING}`);
  }
  if (statusCfg === STATUS_MAP.incomplete) return t('booking.badgeIncomplete');
  if (statusCfg === STATUS_MAP.pending) return t('booking.badgeActive');
  return t('booking.badgeCompleted');
};

const ChannelBadge = ({ booking, t }) => {
  const catalogue = isCatalogueBooking(booking);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${catalogue
          ? 'border border-violet-100 bg-violet-50 text-violet-800'
          : 'border border-blue-100 bg-blue-50 text-blue-800'
        }`}
    >
      {catalogue ? <ShoppingBag size={10} /> : <Smartphone size={10} />}
      {catalogue ? t('booking.channelCatalogue') : t('booking.channelMobileApp')}
    </span>
  );
};

const KANBAN_COLUMNS = [
  {
    key: 'incomplete',
    label: 'Incomplete',
    accentBar: 'bg-[#f28b82]',
    countBg: 'bg-[#fdecea] text-[#b3261e]',
    dotColor: 'bg-[#f28b82]',
    emptyIcon: 'text-[#f6c8c4]',
    ringColor: 'ring-[#f9dddb]',
  },
  {
    key: 'completed',
    label: 'Completed',
    accentBar: 'bg-[#53bdeb]',
    countBg: 'bg-[#e8f4fb] text-[#1f6f93]',
    dotColor: 'bg-[#53bdeb]',
    emptyIcon: 'text-[#c7e4f3]',
    ringColor: 'ring-[#d7ecf7]',
  },
];

const BOOKING_TH = 'px-3 py-3 text-[11px] font-bold text-slate-500';
const BOOKING_TD = 'px-3 py-2.5 align-middle';

const TEXT_ACTION_BTN =
  'h-8 w-full px-2 rounded-lg text-[10px] font-semibold border transition-all whitespace-nowrap inline-flex items-center justify-center gap-1 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed';

const BookingRowActions = ({
  booking,
  catalogue,
  isCompleted,
  canReschedule,
  onReschedule,
  onDetails,
  onOpenMeeting,
  onChangeStatus,
  onCatalogStatusChange,
  onComposeEmail,
  t,
}) => {
  const detailsBtn = (
    <button
      type="button"
      onClick={() => onDetails(booking)}
      className={`${TEXT_ACTION_BTN} bg-white text-slate-700 border-slate-200 hover:bg-slate-50`}
    >
      {t('booking.viewDetails')}
      <ChevronRight size={11} />
    </button>
  );

  const rescheduleBtn = canReschedule ? (
    <button
      type="button"
      onClick={() => onReschedule(booking)}
      className={`${TEXT_ACTION_BTN} bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100`}
    >
      <History size={11} strokeWidth={2.2} />
      {t('booking.reschedule')}
    </button>
  ) : null;

  const startBtn = !isCompleted && booking.meet_link ? (
    <button
      type="button"
      onClick={() => onOpenMeeting(booking)}
      className={`${TEXT_ACTION_BTN} bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100`}
    >
      <Play size={11} fill="currentColor" />
      {t('booking.startSession')}
    </button>
  ) : (
    <button
      type="button"
      disabled
      className={`${TEXT_ACTION_BTN} bg-slate-50 text-slate-400 border-slate-100`}
    >
      <Play size={11} fill="currentColor" />
      {t('booking.startSession')}
    </button>
  );

  const completeBtn = !isCompleted ? (
    <button
      type="button"
      onClick={() => onChangeStatus(booking)}
      className={`${TEXT_ACTION_BTN} bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100`}
    >
      <CheckCircle2 size={12} strokeWidth={2.5} />
      {t('booking.markComplete')}
    </button>
  ) : (
    <button
      type="button"
      disabled
      className={`${TEXT_ACTION_BTN} bg-slate-50 text-slate-400 border-slate-100`}
    >
      <CheckCircle2 size={12} strokeWidth={2.5} />
      {t('booking.markComplete')}
    </button>
  );

  const statusBtn =
    catalogue && !isTerminalCatalogOrderStatus(booking?.catalog_status) ? (
      <button
        type="button"
        onClick={() => onCatalogStatusChange(booking)}
        className={`${TEXT_ACTION_BTN} bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe] hover:bg-[#bfdbfe]`}
      >
        <SlidersHorizontal size={11} strokeWidth={2.2} />
        {t('booking.updateCatalogStatus')}
      </button>
    ) : null;

  if (catalogue) {
    const showStatusActions = !isTerminalCatalogOrderStatus(booking?.catalog_status);
    return (
      <div
        className="grid grid-cols-2 gap-x-2 gap-y-1.5 w-full min-w-0"
        onClick={(e) => e.stopPropagation()}
      >
        {rescheduleBtn ?? detailsBtn}
        {rescheduleBtn ? detailsBtn : showStatusActions ? completeBtn : null}
        {rescheduleBtn && showStatusActions ? completeBtn : null}
        {statusBtn}
      </div>
    );
  }

  const emailBtn =
    !catalogue && booking.booking_user_email ? (
      <button
        type="button"
        onClick={() => onComposeEmail(booking)}
        className={`${TEXT_ACTION_BTN} bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100`}
      >
        <Mail size={11} strokeWidth={2.2} />
        {t('bookingComposeEmail.emailButton')}
      </button>
    ) : null;

  return (
    <div
      className="grid grid-cols-2 gap-x-2 gap-y-1.5 w-full min-w-0"
      onClick={(e) => e.stopPropagation()}
    >
      {rescheduleBtn ?? detailsBtn}
      {canReschedule ? detailsBtn : startBtn}
      {canReschedule ? startBtn : completeBtn}
      {canReschedule ? completeBtn : emailBtn ?? <span aria-hidden="true" />}
      {emailBtn && canReschedule ? emailBtn : null}
    </div>
  );
};

const BookingCard = ({
  booking,
  onOpenMeeting,
  onMarkComplete,
  onChangeStatus,
  onCatalogStatusChange,
  onDetails,
  onReschedule,
  onUpdateReferralCode,
  onComposeEmail,
  todayStr,
}) => {
  const { t } = useLanguage();
  const statusCfg = getStatus(booking);
  const isCompleted = statusCfg === STATUS_MAP.completed;
  const canReschedule = canRescheduleBooking(booking);
  const statusLabel = getSessionStatusLabel(booking, statusCfg, t);
  const catalogue = isCatalogueBooking(booking);

  return (
    <div
      onClick={() => onDetails(booking)}
      className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 hover:border-slate-300 hover:shadow-[0_18px_46px_-28px_rgba(15,23,42,0.55)] transition-all cursor-pointer"
    >
      <div className="grid grid-cols-[auto_1fr_auto] gap-3 items-center min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-[11px] shrink-0 ring-1 ring-inset ring-white shadow-sm ${avatarColor(
              booking.booking_id,
            )}`}
          >
            {booking.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-[12.5px] font-semibold text-slate-900 truncate leading-tight">
                {booking.name || t('booking.clientFallback')}
              </p>
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[9.5px] font-semibold px-2 py-1 rounded-full leading-none shrink-0 ${statusCfg.bg} ${statusCfg.text}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                {statusLabel}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-500 font-medium truncate">
              {booking.booking_user_email || booking.booking_user_mobile_no || ''}
            </p>
          </div>
        </div>

        <div className="hidden xl:grid grid-cols-[220px_220px_140px] gap-3 items-center min-w-0">
          <div className="min-w-0 flex justify-start">
            {booking.service_name ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0f2f5] border border-[#e9edef] px-3 py-1 text-[10px] font-bold text-[#3b4a54] min-w-0">
                <Video size={11} className="text-slate-400 shrink-0" />
                <span className="truncate">{booking.service_name}</span>
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 font-semibold">—</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-semibold">
              <CalendarIcon size={12} className="text-slate-400 shrink-0" />
              <span className="truncate">{booking.scheduled_date || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium mt-0.5">
              <Clock size={11} className="text-slate-400 shrink-0" />
              <span className="truncate">{booking.scheduled_time || t('common.tbd')}</span>
            </div>
          </div>

          <div className="text-right">
            {catalogue ? (
              <CatalogAmountCell booking={booking} t={t} compact />
            ) : (
              <>
                <p className="text-[11px] font-black text-slate-900 tabular-nums">
                  {booking.price != null && booking.price !== ''
                    ? `₹${parseFloat(booking.price).toLocaleString()}`
                    : '—'}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5 truncate">
                  {booking.currency ? String(booking.currency).toUpperCase() : ''}
                </p>
              </>
            )}

            <div className="mt-1">
              <ReferralCodeCell
                referralCode={booking.referral_code}
                influencerName={booking.influencer_name}
                compact
                booking={booking}
                onUpdateReferralCode={onUpdateReferralCode}
              />
            </div>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          {canReschedule && (
            <button
              type="button"
              onClick={() => onReschedule(booking)}
              className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <History size={12} /> {t('booking.reschedule')}
            </button>
          )}
          <button
            onClick={() => onDetails(booking)}
            className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
          >
            {t('booking.viewDetails')} <ChevronRight size={11} />
          </button>

          {catalogue && !isTerminalCatalogOrderStatus(booking?.catalog_status) && (
            <>
              <button
                type="button"
                onClick={() => onChangeStatus(booking)}
                className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <CheckCircle2 size={13} strokeWidth={2.6} /> {t('booking.markComplete')}
              </button>
              <button
                type="button"
                onClick={() => onCatalogStatusChange(booking)}
                className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-[#dbeafe] text-[#1d4ed8] border border-[#bfdbfe] hover:bg-[#bfdbfe] transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <SlidersHorizontal size={12} /> {t('booking.updateCatalogStatus')}
              </button>
            </>
          )}

          {!catalogue && (
            <>
              {!isCompleted && booking.meet_link ? (
                <button
                  onClick={() => onOpenMeeting(booking)}
                  className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 transition-all inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Play size={12} fill="currentColor" /> {t('booking.startSession')}
                </button>
              ) : (
                <button
                  disabled
                  className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-slate-50 text-slate-400 border border-slate-100 opacity-60 cursor-not-allowed inline-flex items-center gap-1.5"
                >
                  <Play size={12} fill="currentColor" /> {t('booking.startSession')}
                </button>
              )}

              {!isCompleted ? (
                <button
                  onClick={() => onChangeStatus(booking)}
                  className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 transition-all inline-flex items-center gap-1.5 shadow-sm"
                >
                  <CheckCircle2 size={13} strokeWidth={2.6} /> {t('booking.markComplete')}
                </button>
              ) : (
                <button
                  disabled
                  className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-slate-50 text-slate-400 border border-slate-100 opacity-60 cursor-not-allowed inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 size={13} strokeWidth={2.6} /> {t('booking.markComplete')}
                </button>
              )}

              {booking.booking_user_email && (
                <button
                  type="button"
                  onClick={() => onComposeEmail(booking)}
                  className="h-9 px-3.5 rounded-2xl text-[11px] font-semibold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
                >
                  <Mail size={12} strokeWidth={2.2} /> {t('bookingComposeEmail.emailButton')}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const BookingRow = ({
  booking,
  index,
  onOpenMeeting,
  onChangeStatus,
  onCatalogStatusChange,
  onDetails,
  onReschedule,
  onUpdateReferralCode,
  onComposeEmail,
  todayStr,
}) => {
  const { t } = useLanguage();
  const statusCfg = getStatus(booking);
  const isCompleted = statusCfg === STATUS_MAP.completed;
  const catalogue = isCatalogueBooking(booking);
  const canReschedule = canRescheduleBooking(booking);
  const statusBadgeLabel = getTableStatusBadgeLabel(booking, statusCfg, t);

  return (
    <tr className="group border-b border-slate-100 hover:bg-[#f8fafc] transition-colors">
      <td className={`${BOOKING_TD} text-center`}>
        <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
          {(index ?? 0) + 1}
        </span>
      </td>

      <td className={BOOKING_TD}>
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-[11px] shrink-0 ring-1 ring-inset ring-white shadow-sm ${avatarColor(
              booking.booking_id,
            )}`}
          >
            {booking.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0 flex flex-col leading-tight pt-0.5">
            <p className="text-[12px] font-semibold text-slate-900 truncate">
              {booking.name || t('booking.clientFallback')}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
              {booking.booking_user_email || booking.booking_user_mobile_no || '—'}
            </p>
          </div>
        </div>
      </td>

      <td className={`${BOOKING_TD} text-left overflow-hidden`}>
        {booking.service_name ? (
          <div className="flex items-center gap-1.5 min-w-0">
            <Video size={11} className="text-slate-400 shrink-0" />
            <p className="text-[11px] font-semibold text-slate-800 truncate">
              {booking.service_name}
            </p>
          </div>
        ) : (
          <p className="text-[10px] font-semibold text-slate-400">—</p>
        )}
        <p className={`text-[10px] font-medium text-slate-500 mt-0.5 ${booking.service_name ? 'pl-[19px]' : ''}`}>
          {formatDuration(booking?.duration, t)}
        </p>
      </td>

      <td className="px-3 py-2.5 align-middle text-left overflow-hidden pr-1">
        <div className="text-[11px] font-semibold text-slate-800 truncate">
          {booking.scheduled_date || '—'}
        </div>
        <div className="text-[10px] font-medium text-slate-500 mt-0.5 truncate">
          {booking.scheduled_time || t('common.tbd')}
        </div>
      </td>

      <td className={`px-3 py-2.5 align-middle text-left pl-1 ${catalogue ? 'overflow-visible' : 'overflow-hidden'}`}>
        {catalogue ? (
          <CatalogAmountCell booking={booking} t={t} />
        ) : (
          <div className="text-[11px] font-semibold text-slate-900 tabular-nums whitespace-nowrap">
            {booking.price != null && booking.price !== ''
              ? `${parseFloat(booking.price).toLocaleString()}${booking.currency ? ` ${String(booking.currency).toUpperCase()}` : ''
              }`
              : '—'}
          </div>
        )}
      </td>

      <td className={`${BOOKING_TD} overflow-hidden max-w-0`}>
        <ReferralCodeCell
          referralCode={booking.referral_code}
          influencerName={booking.influencer_name}
          booking={booking}
          onUpdateReferralCode={onUpdateReferralCode}
        />
      </td>

      <td className={`${BOOKING_TD} text-center hidden xl:table-cell`}>
        <ChannelBadge booking={booking} t={t} />
      </td>

      <td className={`${BOOKING_TD} text-center overflow-hidden`}>
        <span
          className={`inline-flex max-w-full items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full leading-none border ${statusCfg.border} ${statusCfg.bg} ${statusCfg.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusCfg.dot}`} />
          <span className="truncate">{statusBadgeLabel}</span>
        </span>
      </td>

      <td className={`${BOOKING_TD} text-right`}>
        <BookingRowActions
          booking={booking}
          catalogue={catalogue}
          isCompleted={isCompleted}
          canReschedule={canReschedule}
          onReschedule={onReschedule}
          onDetails={onDetails}
          onOpenMeeting={onOpenMeeting}
          onChangeStatus={onChangeStatus}
          onCatalogStatusChange={onCatalogStatusChange}
          onComposeEmail={onComposeEmail}
          t={t}
        />
      </td>
    </tr>
  );
};

const KanbanCard = ({
  booking,
  onStart,
  onChangeStatus,
  onCatalogStatusChange,
  onDetails,
  onReschedule,
  onComposeEmail,
  todayStr,
}) => {
  const { t } = useLanguage();
  const statusCfg = getStatus(booking);
  const isPending = statusCfg === STATUS_MAP.pending;
  const isIncomplete = statusCfg === STATUS_MAP.incomplete;
  const isCompleted = statusCfg === STATUS_MAP.completed;
  const canReschedule = canRescheduleBooking(booking);
  const catalogue = isCatalogueBooking(booking);
  const sessionStatusLabel = getSessionStatusLabel(booking, statusCfg, t);
  const locationText =
    booking.birth_city && booking.birth_country
      ? `${booking.birth_city}, ${booking.birth_country}`
      : booking.birth_city || booking.birth_country || '';
  const bookingRef = booking?.booking_id ?? booking?.s_no ?? booking?.pk_id;

  return (
    <div
      onClick={() => onDetails(booking)}
      className="group relative bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:border-slate-300 hover:shadow-[0_8px_28px_-6px_rgba(15,23,42,0.16)] active:scale-[0.99] transition-all duration-200 cursor-pointer overflow-hidden"
    >
      <div
        className={`absolute left-0 inset-y-0 w-[3px] rounded-l-2xl ${isIncomplete ? 'bg-rose-400' : isPending ? 'bg-[#1e40af]' : 'bg-blue-400'
          }`}
      />

      <div className="pl-3.5 pr-3 pt-3 pb-2.5">
        <div className="flex items-start gap-2 mb-2">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-[11px] shrink-0 shadow-sm ring-2 ring-white ${avatarColor(
              booking.booking_id,
            )}`}
          >
            {booking.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-start gap-1.5">
              <p className="text-[12px] font-semibold text-slate-900 truncate leading-tight flex-1">
                {booking.name}
              </p>
              <span
                className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 leading-none ${statusCfg.bg} ${statusCfg.text}`}
              >
                <span className={`w-1 h-1 rounded-full ${statusCfg.dot}`} />
                {sessionStatusLabel}
              </span>
            </div>
            {booking.booking_user_email && (
              <p className="text-[9.5px] text-slate-400 truncate mt-0.5 leading-tight">
                {booking.booking_user_email}
              </p>
            )}
            <p className="text-[9.5px] text-slate-400 font-semibold truncate mt-0.5 leading-tight tabular-nums">
              {bookingRef != null && bookingRef !== '' ? `#${bookingRef}` : '—'}
            </p>
          </div>
        </div>

        <div className="mb-2 space-y-1">
          <div className="flex items-center gap-1.5 text-[9.5px] text-slate-500 min-w-0">
            <Video size={9} className="text-[#1e40af] shrink-0" />
            <span className="truncate font-medium text-slate-600">{booking.service_name}</span>
            <span className="text-slate-300 shrink-0">·</span>
            <CalendarIcon size={9} className="text-slate-400 shrink-0" />
            <span className="truncate">{booking.scheduled_date}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[9.5px] text-slate-500 min-w-0">
            <Clock size={9} className="text-slate-400 shrink-0" />
            <span className="truncate">{booking.scheduled_time || t('common.tbd')}</span>
            {booking.duration && (
              <>
                <span className="text-slate-300 shrink-0">·</span>
                <Clock size={9} className="text-slate-400 shrink-0" />
                <span className="truncate">{formatDuration(booking.duration, t)}</span>
              </>
            )}
            {booking.price && (
              <>
                <span className="text-slate-300 shrink-0">·</span>
                <Banknote size={9} className="text-[#1e40af] shrink-0" />
                <span className="truncate font-semibold text-slate-700">
                  {catalogue
                    ? formatCatalogRowAmount(booking)
                    : `₹${parseFloat(booking.price).toLocaleString()}`}
                </span>
              </>
            )}
            {catalogue && (
              <>
                <span className="text-slate-300 shrink-0">·</span>
                <CatalogPaymentBadge booking={booking} t={t} />
              </>
            )}
            {locationText && (
              <>
                <span className="text-slate-300 shrink-0">·</span>
                <MapPin size={9} className="text-slate-400 shrink-0" />
                <span className="truncate">{locationText}</span>
              </>
            )}
          </div>
        </div>

        <div className="h-px bg-slate-100 -mx-3 mb-2" />

        <div
          className="flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {canReschedule && (
            <button
              type="button"
              onClick={() => onReschedule(booking)}
              className="h-8 px-3 rounded-xl text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
            >
              <History size={10} /> {t('booking.reschedule')}
            </button>
          )}

          <button
            onClick={() => onDetails(booking)}
            className="flex-1 min-w-[88px] h-8 rounded-xl text-[10px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-all shadow-sm"
          >
            {t('booking.viewDetails')}
          </button>

          {catalogue && !isTerminalCatalogOrderStatus(booking?.catalog_status) && (
            <>
              <button
                type="button"
                onClick={() => onChangeStatus(booking)}
                className="h-8 px-3 rounded-xl text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
              >
                <CheckCircle2 size={11} strokeWidth={2.8} /> {t('booking.markComplete')}
              </button>
              <button
                type="button"
                onClick={() => onCatalogStatusChange(booking)}
                className="h-8 px-3 rounded-xl text-[10px] font-bold bg-[#dbeafe] text-[#1d4ed8] border border-[#bfdbfe] hover:bg-[#bfdbfe] transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
              >
                <SlidersHorizontal size={10} /> {t('booking.updateCatalogStatus')}
              </button>
            </>
          )}

          {!catalogue && (
            <>
              {!isCompleted && booking.meet_link ? (
                <button
                  onClick={() => onStart(booking)}
                  className="h-8 px-3 rounded-xl text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
                >
                  <Play size={10} fill="currentColor" /> {t('booking.start')}
                </button>
              ) : (
                <button
                  disabled
                  className="h-8 px-3 rounded-xl text-[10px] font-bold bg-slate-50 text-slate-400 border border-slate-100 opacity-60 cursor-not-allowed inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <Play size={10} fill="currentColor" /> {t('booking.start')}
                </button>
              )}

              {!isCompleted ? (
                <button
                  onClick={() => onChangeStatus(booking)}
                  className="h-8 px-3 rounded-xl text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
                >
                  <CheckCircle2 size={11} strokeWidth={2.8} /> {t('booking.markComplete')}
                </button>
              ) : (
                <button
                  disabled
                  className="h-8 px-3 rounded-xl text-[10px] font-bold bg-slate-50 text-slate-400 border border-slate-100 opacity-60 cursor-not-allowed inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <CheckCircle2 size={11} strokeWidth={2.8} /> {t('booking.markComplete')}
                </button>
              )}

              {booking.booking_user_email && (
                <button
                  type="button"
                  onClick={() => onComposeEmail(booking)}
                  className="h-8 px-3 rounded-xl text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 transition-all inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
                >
                  <Mail size={10} strokeWidth={2.2} /> {t('bookingComposeEmail.emailButton')}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const BookingUnavailableState = ({ t, isCatalogueView }) => (
  <EmptyState
    icon={isCatalogueView ? ShoppingBag : Smartphone}
    title={
      isCatalogueView
        ? t('booking.noCatalogBookingsFound')
        : t('booking.bookingsLoadErrorTitle')
    }
    description={
      isCatalogueView
        ? t('booking.noCatalogBookingsDescription')
        : t('booking.bookingsLoadErrorDescription')
    }
  />
);

const BookingListSkeleton = () => (
  <div className="flex flex-col gap-2 animate-in fade-in duration-300">
    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} className="flex items-center gap-4 bg-white p-4 rounded-xl border border-[#e9edef]">
        <Skeleton className="w-12 h-12 shrink-0" rounded="xl" />
        <div className="flex flex-col gap-2 flex-1">
          <Skeleton className="h-4 w-48" rounded="sm" />
          <Skeleton className="h-3 w-32" rounded="sm" />
        </div>
        <div className="hidden md:flex flex-col items-end gap-2 shrink-0">
          <Skeleton className="h-4 w-24" rounded="sm" />
          <Skeleton className="h-6 w-20" rounded="full" />
        </div>
      </div>
    ))}
  </div>
);

const BookingDashboard = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const tenantDefaults = useTenantDefaults();
  const toast = useToast();

  const [bookingsData, setBookingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [referralFilter, setReferralFilter] = useState('all');
  const [influencerFilter, setInfluencerFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmBooking, setConfirmBooking] = useState(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const [catalogStatusOpen, setCatalogStatusOpen] = useState(false);
  const [catalogStatusBooking, setCatalogStatusBooking] = useState(null);
  const [catalogStatusSubmitting, setCatalogStatusSubmitting] = useState(false);

  const [bookingSource, setBookingSource] = useState('catalogue');
  const [catalogBookings, setCatalogBookings] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [referralBooking, setReferralBooking] = useState(null);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [referralSubmitting, setReferralSubmitting] = useState(false);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeBooking, setComposeBooking] = useState(null);

  console.log(referralCodeInput);
  

  const todayStr = new Date().toISOString().split('T')[0];
  const isCatalogueView = bookingSource === 'catalogue';

  useEffect(() => {
    fetchAppBookings();
    fetchCatalogBookingsList();
  }, []);

  const fetchAppBookings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await bookingService.fetchAppointments();
      if (data.status === 0) setBookingsData(data.data);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalogBookingsList = async () => {
    try {
      setCatalogLoading(true);
      setCatalogError(null);
      const rows = await bookingService.fetchCatalogBookings();
      setCatalogBookings(rows);
    } catch {
      setCatalogError(true);
      setCatalogBookings([]);
    } finally {
      setCatalogLoading(false);
    }
  };

  const refreshBookings = () => {
    fetchAppBookings();
    fetchCatalogBookingsList();
  };

  const astrologerNameForReschedule = bookingsData?.astrologer_info?.name || '';
  const { openReschedule, rescheduleModalProps } = useRescheduleFlow(refreshBookings, {
    advisorName: astrologerNameForReschedule,
  });

  const getNumericOrderId = (booking) => {
    const candidates = [
      booking?.order_id,
      booking?.orderId,
      booking?.booking_order_id,
      booking?.topup_order_id,
      booking?.booking_id,
      booking?.s_no,
      booking?.pk_id,
    ];
    for (const c of candidates) {
      if (c === undefined || c === null || c === '') continue;
      const n = Number(c);
      if (Number.isInteger(n) && n > 0) return n;
    }
    return null;
  };

  const getCatalogOrderId = (booking) => {
    const candidates = [
      booking?.order_id,
      booking?.orderId,
      booking?.id,
      booking?.booking_id,
    ];
    for (const c of candidates) {
      if (c === undefined || c === null || c === '') continue;
      const n = Number(c);
      if (Number.isInteger(n) && n > 0) return n;
    }
    return null;
  };

  const openConfirmComplete = (booking) => {
    setConfirmBooking(booking);
    setConfirmOpen(true);
  };

  const openCatalogStatusModal = (booking) => {
    setCatalogStatusBooking(booking);
    setCatalogStatusOpen(true);
  };

  const patchCatalogOrderStatus = async (booking, orderStatus) => {
    try {
      const orderId = getCatalogOrderId(booking);
      if (!orderId) {
        toast.error(t('booking.catalogStatusUpdateError'));
        return false;
      }
      await bookingService.updateTenantCatalogOrderStatus(orderId, orderStatus);
      try {
        await fetchCatalogBookingsList();
      } catch (refreshErr) {
        console.warn('Catalogue bookings refresh failed after status update:', refreshErr);
      }
      toast.success(t('booking.catalogStatusUpdated'));
      return true;
    } catch (err) {
      toast.error(err?.message || t('booking.catalogStatusUpdateError'));
      return false;
    }
  };

  const handleMarkComplete = async (booking) => {
    try {
      const karmeqId = getAuthItem('karmeq_id');
      const numericOrderId = getNumericOrderId(booking);
      if (!numericOrderId) {
        toast.error(t('booking.retryAfterSomeTime'));
        return;
      }
      const result = await bookingService.updateBookingStatus({
        order_id: booking.topup_order_id,
        user_id: booking.user_id,
        service_type: booking.service_type?.toLowerCase() || 'consultancy',
        service_id: booking.service_id,
        astrologer_id: Number(karmeqId),
        status: 'done',
        mode: 'online',
        duration: Number(booking.duration) || 90,
      });
      if (result.status === 0) {
        alert(t('booking.sessionMarkedCompleted'));
        fetchAppBookings();
      } else {
        alert(result.message || t('booking.failedUpdateStatus'));
      }
    } catch {
      alert(t('booking.errorUpdatingStatus'));
    }
  };

  const handleConfirmComplete = async () => {
    if (!confirmBooking) return;
    try {
      setConfirmSubmitting(true);
      const booking = confirmBooking;

      if (isCatalogueBooking(booking)) {
        const ok = await patchCatalogOrderStatus(booking, 'COMPLETED');
        if (ok) {
          setConfirmOpen(false);
          setConfirmBooking(null);
        }
        return;
      }

      const karmeqId = getAuthItem('karmeq_id');
      const numericOrderId = getNumericOrderId(booking);
      if (!numericOrderId) {
        setConfirmOpen(false);
        setConfirmBooking(null);
        toast.error(t('booking.retryAfterSomeTime'));
        return;
      }

      const payload = {
        order_id: booking.topup_order_id,
        user_id: booking.user_id,
        service_type: booking.service_type?.toLowerCase() || 'consultancy',
        service_id: booking.service_id,
        astrologer_id: Number(karmeqId),
        status: 'done',
        mode: 'online',
        duration: Number(booking.duration) || 90,
      };

      const result = await bookingService.updateBookingStatus(payload);
      if (result?.status === 0) {
        setConfirmOpen(false);
        setConfirmBooking(null);
        fetchAppBookings();
      } else {
        setConfirmOpen(false);
        setConfirmBooking(null);
        toast.error(t('booking.retryAfterSomeTime'));
      }
    } catch {
      setConfirmOpen(false);
      setConfirmBooking(null);
      toast.error(
        isCatalogueBooking(confirmBooking)
          ? t('booking.catalogStatusUpdateError')
          : t('booking.retryAfterSomeTime'),
      );
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const handleCatalogStatusSubmit = async (orderStatus, bookingRow) => {
    const booking = bookingRow ?? catalogStatusBooking;
    if (!booking) return;
    setCatalogStatusSubmitting(true);
    try {
      const ok = await patchCatalogOrderStatus(booking, orderStatus);
      if (ok) {
        setCatalogStatusOpen(false);
        setCatalogStatusBooking(null);
      }
    } finally {
      setCatalogStatusSubmitting(false);
    }
  };

  const handleStart = (booking) => {
    if (booking.meet_link) window.open(booking.meet_link, '_blank');
    else alert(t('booking.meetingLinkUnavailable'));
  };

  const handleOpenMeeting = (booking) => {
    if (booking?.meet_link) window.open(booking.meet_link, '_blank');
    else alert(t('booking.meetingLinkUnavailable'));
  };

  const openComposeEmail = (booking) => {
    setComposeBooking(booking);
    setComposeOpen(true);
  };

  const closeComposeEmail = () => {
    setComposeOpen(false);
    setComposeBooking(null);
  };

  const handleUpdateReferralCode = (booking) => {
    setReferralBooking(booking);
    setReferralCodeInput(String(booking?.referral_code ?? '').trim());
    setReferralModalOpen(true);
  };

  const closeReferralModal = () => {
    if (referralSubmitting) return;
    setReferralModalOpen(false);
    setReferralBooking(null);
    setReferralCodeInput('');
  };

  const handleReferralSubmit = async () => {
    if (!referralBooking) return;

    const code = referralCodeInput.trim();
    if (!code) {
      toast.error(t('booking.referralCodeRequired'));
      return;
    }

    try {
      setReferralSubmitting(true);

      const orderId =
        referralBooking?.order_id ||
        referralBooking?.orderId ||
        referralBooking?.id ||
        referralBooking?.booking_id;

      if (!orderId) {
        toast.error(t('booking.orderIdNotFound'));
        return;
      }

      await bookingService.updateCatalogReferralCode(orderId, {
        referral_code: code,
      });

      toast.success(t('booking.referralCodeUpdated'));
      setReferralModalOpen(false);
      setReferralBooking(null);
      setReferralCodeInput('');
      fetchCatalogBookingsList();
    } catch (err) {
      toast.error(err?.message || t('booking.referralUpdateFailed'));
    } finally {
      setReferralSubmitting(false);
    }
  };

  const webBookings = bookingsData?.bookings?.web_consultation_bookings || [];
  const activeBookings = isCatalogueView ? catalogBookings : webBookings;
  const listLoading = isCatalogueView ? catalogLoading : loading;
  const listError = isCatalogueView ? catalogError : error;

  const totalRevenue = useMemo(() => {
    if (isCatalogueView) {
      return catalogBookings.reduce((sum, b) => sum + (parseFloat(b.price) || 0), 0);
    }
    return webBookings.reduce(
      (sum, b) =>
        b.paid_status === null && !b.donation ? sum : sum + (parseFloat(b.price) || 0),
      0,
    );
  }, [isCatalogueView, catalogBookings, webBookings]);

  const pendingCount = useMemo(
    () => activeBookings.filter((b) => getStatus(b) === STATUS_MAP.pending).length,
    [activeBookings],
  );

  const completedCount = useMemo(
    () => activeBookings.filter((b) => getStatus(b) === STATUS_MAP.completed).length,
    [activeBookings],
  );

  const totalCount = isCatalogueView
    ? catalogBookings.length
    : bookingsData?.summary?.total_bookings ?? webBookings.length;

  const uniqueReferralCodes = useMemo(() => {
    const codes = catalogBookings
      .map((b) => b.referral_code)
      .filter((c) => c && String(c).trim() !== '');
    return [...new Set(codes)].sort();
  }, [catalogBookings]);

  const uniqueInfluencerNames = useMemo(() => {
    const names = catalogBookings
      .map((b) => b.influencer_name)
      .filter((n) => n && String(n).trim() !== '');
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  }, [catalogBookings]);

  const filteredBookings = useMemo(() => {
    let list = activeBookings;

    if (statusFilter !== 'all') {
      list = list.filter((b) => getStatus(b).key === statusFilter);
    }

    if (isCatalogueView && referralFilter !== 'all') {
      list = list.filter((b) => b.referral_code === referralFilter);
    }

    if (isCatalogueView && influencerFilter !== 'all') {
      list = list.filter((b) => b.influencer_name === influencerFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (b) =>
          b.name?.toLowerCase().includes(q) ||
          b.booking_user_email?.toLowerCase().includes(q) ||
          b.booking_user_mobile_no?.includes(q) ||
          b.service_name?.toLowerCase().includes(q) ||
          String(b.booking_id ?? b.id ?? '').includes(q) ||
          b.referral_code?.toLowerCase().includes(q) ||
          b.influencer_name?.toLowerCase().includes(q),
      );
    }

    return list;
  }, [
    activeBookings,
    statusFilter,
    referralFilter,
    influencerFilter,
    isCatalogueView,
    searchQuery,
  ]);

  const kanbanColumns = useMemo(
    () =>
      KANBAN_COLUMNS.map((col) => ({
        ...col,
        cards: filteredBookings.filter((b) => getStatus(b).key === col.key),
      })),
    [filteredBookings],
  );

  const stats = [
    {
      label: t('booking.totalBookings'),
      value: listLoading ? '—' : totalCount,
      icon: CalendarDays,
      accent: 'blue',
    },
    {
      label: t('booking.activeBookings'),
      value: listLoading ? '—' : pendingCount,
      icon: Clock,
      accent: 'brand',
    },
    {
      label: t('booking.completedSessions'),
      value: listLoading ? '—' : completedCount,
      icon: CheckCircle2,
      accent: 'teal',
    },
    {
      label: t('booking.totalRevenue'),
      value: listLoading
        ? '—'
        : formatBookingPrice(totalRevenue, tenantDefaults.currencyCode, language),
      icon: Banknote,
      accent: 'amber',
    },
  ];

  const FILTER_OPTIONS = [
    { id: 'all', label: t('booking.filterAll') },
    { id: 'incomplete', label: t('booking.filterIncomplete') },
    { id: 'completed', label: t('booking.filterCompleted') },
  ];

  const astrologerName = bookingsData?.astrologer_info?.name;
  const astrologerImg = bookingsData?.astrologer_info?.image_url;

  const cardProps = {
    onStart: handleStart,
    onOpenMeeting: handleOpenMeeting,
    onMarkComplete: handleMarkComplete,
    onChangeStatus: openConfirmComplete,
    onCatalogStatusChange: openCatalogStatusModal,
    onDetails: (b) => {
      if (isCatalogueBooking(b)) {
        const orderId = b?.order_id ?? b?.booking_id ?? b?.id;
        if (orderId != null && orderId !== '') {
          navigate(`/dashboard/booking_details/${orderId}`, { state: { booking: b } });
          return;
        }
      }
      navigate('/dashboard/details', { state: { booking: b } });
    },
    onReschedule: openReschedule,
    onUpdateReferralCode: handleUpdateReferralCode,
    onComposeEmail: openComposeEmail,
    todayStr,
  };

  return (
    <PageWrapper
      title={
        astrologerName
          ? t('booking.bookingsTitleOwned').replace('{name}', astrologerName)
          : t('booking.dashboardTitle')
      }
      subtitle={t('booking.dashboardSubtitle')}
      icon={CalendarDays}
      iconSrc={astrologerImg}
      searchQuery={searchQuery}
      onSearchChange={(v) => setSearchQuery(v)}
      searchPlaceholder={
        isCatalogueView ? t('booking.catalogBookingsSearch') : t('booking.searchPlaceholder')
      }
    >
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="shrink-0 px-4 md:px-5 pt-3 pb-3 bg-[#f8fafc] border-b border-[#e9edef]">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
            {stats.map((s, i) => (
              <StatCard
                key={i}
                icon={s.icon}
                label={s.label}
                value={listLoading ? '—' : s.value}
                accent={s.accent}
              />
            ))}
          </div>
        </div>

        <div className="shrink-0 px-4 md:px-5 py-2.5 bg-white border-b border-[#e9edef]">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex w-full min-w-0 max-w-full lg:w-auto rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-1 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setBookingSource('catalogue');
                  setStatusFilter('all');
                  setReferralFilter('all');
                  setInfluencerFilter('all');
                }}
                className={`flex flex-1 lg:flex-initial items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 text-[10px] sm:text-[11px] font-semibold transition-all min-w-0 ${isCatalogueView
                    ? 'bg-[#1d4ed8] text-white shadow-sm'
                    : 'text-[#667781] hover:bg-white hover:text-[#111b21]'
                  }`}
              >
                <ShoppingBag size={14} className="shrink-0" />
                <span className="truncate">{t('booking.bookingSourceCatalogue')}</span>
                {!catalogLoading && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold tabular-nums ${isCatalogueView ? 'bg-white/20' : 'bg-white text-[#667781]'
                      }`}
                  >
                    {catalogBookings.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingSource('app');
                  setStatusFilter('all');
                  setReferralFilter('all');
                  setInfluencerFilter('all');
                }}
                className={`flex flex-1 lg:flex-initial items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-2 text-[10px] sm:text-[11px] font-semibold transition-all min-w-0 ${!isCatalogueView
                    ? 'bg-violet-700 text-white shadow-sm'
                    : 'text-[#667781] hover:bg-white hover:text-[#111b21]'
                  }`}
              >
                <Smartphone size={14} className="shrink-0" />
                <span className="truncate">{t('booking.bookingSourceApp')}</span>
                {!loading && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold tabular-nums ${!isCatalogueView ? 'bg-white/20' : 'bg-white text-[#667781]'
                      }`}
                  >
                    {webBookings.length}
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/dashboard/manual-booking')}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-stretch rounded-xl bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af] lg:self-auto"
            >
              <PlusCircle size={14} />
              {t('nav.manualBooking')}
            </button>
          </div>
        </div>

        <div className="shrink-0 px-4 md:px-5 py-2 bg-[#f0f2f5] border-b border-[#e9edef] flex flex-wrap items-center justify-between gap-2">
          {viewMode === 'list' ? (
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1 overflow-x-auto custom-scrollbar pb-0.5">
              <div className="flex min-w-0 items-center overflow-x-auto custom-scrollbar bg-white border border-[#e9edef] rounded-xl p-1 gap-0.5 shadow-sm">
                <div className="inline-flex items-center px-2 text-[#8696a0] border-r border-[#e9edef] mr-0.5 pr-2">
                  <Filter size={12} strokeWidth={2.3} />
                </div>
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setStatusFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${statusFilter === opt.id
                        ? 'bg-[#1d4ed8] text-white shadow-sm'
                        : 'text-[#667781] hover:text-[#111b21] hover:bg-[#f0f2f5]'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {isCatalogueView && uniqueReferralCodes.length > 0 && (
                <CatalogFilterSelect
                  icon={Tag}
                  label={t('booking.referralFilterLabel')}
                  accent="violet"
                  value={referralFilter}
                  onChange={(e) => setReferralFilter(e.target.value)}
                  onClear={() => setReferralFilter('all')}
                  allLabel={t('booking.referralAllCodes')}
                  clearTitle={t('booking.clearFilterTitle').replace('{label}', t('booking.referralFilterLabel'))}
                  options={uniqueReferralCodes.map((code) => ({ value: code, label: code }))}
                />
              )}

              {isCatalogueView && uniqueInfluencerNames.length > 0 && (
                <CatalogFilterSelect
                  icon={User}
                  label={t('booking.influencerFilterLabel')}
                  accent="brand"
                  value={influencerFilter}
                  onChange={(e) => setInfluencerFilter(e.target.value)}
                  onClear={() => setInfluencerFilter('all')}
                  allLabel={t('booking.influencerAll')}
                  clearTitle={t('booking.clearFilterTitle').replace('{label}', t('booking.influencerFilterLabel'))}
                  options={uniqueInfluencerNames.map((name) => ({
                    value: name,
                    label: name,
                  }))}
                />
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {!listLoading && (
              <span className="text-[11px] font-semibold text-[#8696a0] bg-white border border-[#e9edef] rounded-lg px-3 py-1.5 shadow-sm tabular-nums">
                {filteredBookings.length}
              </span>
            )}
            <div className="flex items-center bg-white border border-[#e9edef] rounded-xl p-1 gap-0.5 shadow-sm">
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${viewMode === 'list'
                    ? 'bg-[#1d4ed8] text-white shadow-sm'
                    : 'text-[#667781] hover:text-[#111b21] hover:bg-[#f0f2f5]'
                  }`}
              >
                <LayoutList size={13} /> {t('booking.listView')}
              </button>
              <button
                onClick={() => setViewMode('board')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${viewMode === 'board'
                    ? 'bg-[#1d4ed8] text-white shadow-sm'
                    : 'text-[#667781] hover:text-[#111b21] hover:bg-[#f0f2f5]'
                  }`}
              >
                <LayoutGrid size={13} /> {t('booking.boardView')}
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'list' && (
          <div className="flex-1 overflow-y-auto px-4 py-3 md:px-5 custom-scrollbar animate-in fade-in duration-300 bg-[#f0f2f5]">
            {listLoading ? (
              <BookingListSkeleton />
            ) : listError ? (
              <BookingUnavailableState t={t} isCatalogueView={isCatalogueView} />
            ) : filteredBookings.length === 0 ? (
              <EmptyState
                icon={isCatalogueView ? ShoppingBag : CalendarIcon}
                title={
                  isCatalogueView
                    ? t('booking.noCatalogBookingsFound')
                    : t('booking.noBookingsFound')
                }
                description={
                  searchQuery || statusFilter !== 'all'
                    ? t('booking.tryDifferentSearch')
                    : isCatalogueView
                      ? t('booking.noCatalogBookingsDescription')
                      : t('booking.adjustFilters')
                }
              />
            ) : (
              <>
                <div className="hidden md:block min-w-0">
                  <div className="bg-white border border-slate-200 rounded-3xl shadow-[0_18px_46px_-30px_rgba(15,23,42,0.45)] flex flex-col min-w-0 max-w-full">
                    <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white rounded-t-3xl shrink-0">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-black text-slate-900">
                            {isCatalogueView
                              ? t('booking.tableTitleCatalogue')
                              : t('booking.tableTitleApp')}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500 mt-0.5 line-clamp-2 sm:truncate">
                            {isCatalogueView
                              ? t('booking.tableSubtitleCatalogue')
                              : t('booking.tableSubtitleApp')}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-black px-3 py-1.5 rounded-full border tabular-nums w-fit shrink-0 ${isCatalogueView
                              ? 'bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe]'
                              : 'bg-violet-50 text-violet-800 border-violet-200'
                            }`}
                        >
                          {filteredBookings.length} {t('booking.sessions')}
                        </span>
                      </div>
                    </div>

                    <div
                      className="overflow-x-auto overflow-y-visible custom-scrollbar rounded-b-3xl max-w-full"
                      style={{ scrollbarGutter: 'stable' }}
                    >
                      <table className="w-full table-fixed">
                        <thead className="sticky top-0 z-10 bg-white">
                          <tr className="border-b border-slate-100">
                            <th className={`w-[4%] ${BOOKING_TH} text-center`}>#</th>
                            <th className={`w-[20%] xl:w-[18%] ${BOOKING_TH} text-left`}>
                              {t('booking.tableColClient')}
                            </th>
                            <th className={`w-[14%] xl:w-[13%] ${BOOKING_TH} text-left`}>
                              {t('booking.tableColDuration')}
                            </th>
                            <th className={`w-[11%] xl:w-[10%] ${BOOKING_TH} text-left pr-1`}>
                              {t('booking.tableColSchedule')}
                            </th>
                            <th className={`w-[9%] xl:w-[8%] ${BOOKING_TH} text-left pl-1`}>
                              {t('booking.tableColAmount')}
                            </th>
                            <th className={`w-[9%] xl:w-[8%] ${BOOKING_TH} text-left`}>
                              {t('booking.referralCol')}
                            </th>
                            <th
                              className={`w-[8%] ${BOOKING_TH} text-center hidden xl:table-cell`}
                            >
                              {t('booking.tableColChannel')}
                            </th>
                            <th
                              className={`w-[11%] xl:w-[10%] min-w-[5.75rem] ${BOOKING_TH} text-center whitespace-nowrap`}
                            >
                              {t('booking.tableColSessionStatus')}
                            </th>
                            <th className={`w-[22%] xl:w-[21%] ${BOOKING_TH} text-right`}>
                              {t('booking.tableColActions')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredBookings.map((booking, idx) => (
                            <BookingRow
                              key={booking.booking_id ?? booking.s_no ?? booking.pk_id}
                              booking={booking}
                              index={idx}
                              {...cardProps}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="md:hidden space-y-2">
                  {filteredBookings.map((booking) => (
                    <BookingCard
                      key={booking.booking_id ?? booking.s_no ?? booking.pk_id}
                      booking={booking}
                      {...cardProps}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {viewMode === 'board' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden animate-in fade-in duration-300 bg-[#efeae2]">
            {listLoading ? (
              <BookingListSkeleton />
            ) : listError ? (
              <div className="flex-1 flex items-center justify-center">
                <BookingUnavailableState t={t} isCatalogueView={isCatalogueView} />
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-3.5 px-5 py-4">
                  {kanbanColumns.map((col) => (
                    <div
                      key={col.key}
                      className="flex flex-col min-w-0 rounded-2xl overflow-hidden border border-[#d6d9dd] shadow-[0_1px_3px_rgba(11,20,26,0.08)] bg-[#f7f8fa]"
                    >
                      <div className={`h-[3px] w-full shrink-0 ${col.accentBar}`} />

                      <div className="px-4 py-3 bg-[#f0f2f5] border-b border-[#d6d9dd] shrink-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ring-2 ring-white ${col.dotColor}`}
                            />
                            <span className="text-[12px] font-bold text-slate-700 tracking-tight">
                              {col.key === 'incomplete'
                                ? t('booking.statusIncomplete')
                                : t('booking.statusCompleted')}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-black px-2.5 py-0.5 rounded-full tabular-nums ring-1 ${col.ringColor} ${col.countBg}`}
                          >
                            {col.cards.length} {t('booking.sessions')}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 space-y-2 bg-[#f7f8fa]">
                        {col.cards.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-20 gap-3 select-none">
                            <div className="w-14 h-14 rounded-2xl bg-white/80 border border-slate-100 shadow-sm flex items-center justify-center">
                              <CalendarIcon size={24} className={col.emptyIcon} strokeWidth={1} />
                            </div>
                            <div className="text-center">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                {t('booking.noSessions')}
                              </p>
                              <p className="text-[9px] text-slate-300 font-medium mt-0.5">
                                {t('booking.sessionsWillAppear')}
                              </p>
                            </div>
                          </div>
                        ) : (
                          col.cards.map((booking) => (
                            <KanbanCard
                              key={booking.booking_id ?? booking.s_no ?? booking.pk_id}
                              booking={booking}
                              {...cardProps}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <RescheduleModal {...rescheduleModalProps} />

      <ConfirmCompleteModal
        isOpen={confirmOpen}
        booking={confirmBooking}
        isCatalogue={isCatalogueBooking(confirmBooking)}
        onClose={() => {
          setConfirmOpen(false);
          setConfirmBooking(null);
        }}
        onConfirm={handleConfirmComplete}
        isSubmitting={confirmSubmitting}
      />

      <CatalogOrderStatusModal
        isOpen={catalogStatusOpen}
        booking={catalogStatusBooking}
        onClose={() => {
          setCatalogStatusOpen(false);
          setCatalogStatusBooking(null);
        }}
        onSubmit={handleCatalogStatusSubmit}
        isSubmitting={catalogStatusSubmitting}
      />

      <ComposeEmailDrawer
        key={composeBooking?.booking_id ?? 'none'}
        isOpen={composeOpen}
        booking={composeBooking}
        astrologerName={astrologerName}
        onClose={closeComposeEmail}
      />

      {referralModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-[16px] font-bold text-slate-900">
                  {t('booking.updateReferralCodeTitle')}
                </h3>
                <p className="text-[12px] text-slate-500 mt-0.5">
                  {referralBooking?.name || t('booking.clientFallback')}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReferralModal}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  {t('booking.referralCodeLabel')}
                </label>
                <input
                  type="text"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value)}
                  placeholder={t('booking.referralCodePlaceholder')}
                  className="w-full h-11 rounded-xl border border-slate-200 px-3 text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20 focus:border-[#1d4ed8]"
                />
              </div>

              {referralBooking?.influencer_name && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                  <p className="text-[11px] text-slate-500">{t('booking.influencerLabel')}</p>
                  <p className="text-[13px] font-semibold text-slate-800">
                    {referralBooking.influencer_name}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-100 bg-slate-50">
              <button
                type="button"
                onClick={closeReferralModal}
                disabled={referralSubmitting}
                className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleReferralSubmit}
                disabled={referralSubmitting}
                className="h-10 px-4 rounded-xl bg-[#1d4ed8] text-white text-[13px] font-semibold hover:bg-[#1e40af] disabled:opacity-60 inline-flex items-center gap-2"
              >
                {referralSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};

export default BookingDashboard;