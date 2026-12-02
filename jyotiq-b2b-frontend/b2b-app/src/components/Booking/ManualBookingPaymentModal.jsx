import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  QrCode,
  Wifi,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Calendar,
  User,
  Package,
  Copy,
  ExternalLink,
  Check,
} from 'lucide-react';
import bookingService from '../../services/bookingService';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import { formatBookingPrice } from './bookingLocale';
import {
  buildPreviewOrderSummaryPayload,
  fetchPreviewOrderSummary,
  getManualBookingTenantId,
  resolveOrderSummaryPaymentAmount,
  resolveSummaryExtraPurchaseAmount,
} from './manualBookingCatalog';
import {
  CREDIT_CARD_FEE_RATE,
  formatCreditCardFeeLabel,
  MANUAL_BOOKING_PAYMENT_MODE_OPTIONS,
  PAYMENT_MODE,
  resolveCreditCardFeeBreakdown,
  resolveCreditCardFeePercent,
} from './manualBookingPaymentModes';

function getCurrencySymbol(currencyCode, lang) {
  const formatted = formatBookingPrice(0, currencyCode, lang);
  return formatted.replace(/[\d.,\s\u00a0]/g, '').trim() || (currencyCode || 'INR').toUpperCase();
}

const PAYMENT_TAB_UI = {
  [PAYMENT_MODE.CASH]: {
    descKey: 'booking.paymentCashDesc',
    hintKey: 'booking.paymentCashHint',
    color: '#059669',
    lightBg: '#ecfdf5',
    lightBorder: '#6ee7b7',
    activeTabBg: 'bg-emerald-50',
    activeTabText: 'text-emerald-700',
    activeTabBorder: 'border-emerald-500',
    confirmGradient: 'from-emerald-600 to-emerald-500',
    confirmShadow: 'shadow-emerald-500/30',
    confirmHover: 'hover:from-emerald-700 hover:to-emerald-600',
    confirmCash: true,
  },
  [PAYMENT_MODE.QR]: {
    descKey: 'booking.paymentQrDesc',
    hintKey: 'booking.paymentQrHint',
    color: '#7c3aed',
    lightBg: '#f5f3ff',
    lightBorder: '#c4b5fd',
    activeTabBg: 'bg-violet-50',
    activeTabText: 'text-violet-700',
    activeTabBorder: 'border-violet-500',
    confirmGradient: 'from-violet-600 to-violet-500',
    confirmShadow: 'shadow-violet-500/30',
    confirmHover: 'hover:from-violet-700 hover:to-violet-600',
    referenceLabelKey: 'booking.paymentReferenceQr',
    referencePlaceholder: '4239857239823765',
  },
  [PAYMENT_MODE.PAYMENT_GATEWAY]: {
    descKey: 'booking.paymentOnlineDesc',
    hintKey: 'booking.paymentOnlineHint',
    color: '#0284c7',
    lightBg: '#f0f9ff',
    lightBorder: '#7dd3fc',
    activeTabBg: 'bg-sky-50',
    activeTabText: 'text-sky-700',
    activeTabBorder: 'border-sky-500',
    confirmGradient: 'from-sky-600 to-sky-500',
    confirmShadow: 'shadow-sky-500/30',
    confirmHover: 'hover:from-sky-700 hover:to-sky-600',
    referenceLabelKey: 'booking.paymentReferenceOnline',
    referencePlaceholderKey: 'booking.paymentReferenceOnlinePlaceholder',
    bankNameField: true,
  },
  [PAYMENT_MODE.CREDIT_CARD]: {
    descKey: 'booking.paymentCardDesc',
    hintKey: 'booking.paymentCardHint',
    color: '#2563eb',
    lightBg: '#eff6ff',
    lightBorder: '#93c5fd',
    activeTabBg: 'bg-blue-50',
    activeTabText: 'text-blue-700',
    activeTabBorder: 'border-blue-500',
    confirmGradient: 'from-blue-600 to-blue-500',
    confirmShadow: 'shadow-blue-500/30',
    confirmHover: 'hover:from-blue-700 hover:to-blue-600',
    referenceLabelKey: 'booking.paymentReferenceCard',
    referencePlaceholderKey: 'booking.paymentReferenceCardPlaceholder',
  },
};

const PAYMENT_TAB_DEFS = MANUAL_BOOKING_PAYMENT_MODE_OPTIONS.map((option) => ({
  ...option,
  ...(PAYMENT_TAB_UI[option.id] || {}),
}));
const inputClass =
  'w-full h-11 px-3.5 rounded-xl border border-[#e2e8f0] bg-white text-[13px] text-[#111827] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/15 transition-all';

const QrDisplay = ({ qrUrl, t }) => {
  if (qrUrl) {
    return (
      <div className="flex flex-col items-center gap-2 py-1">
        <div className="relative p-2.5 bg-white rounded-2xl border-2 border-violet-200 shadow-md shadow-violet-100">
          <img
            src={qrUrl}
            alt={t('booking.paymentQrAlt')}
            className="w-[148px] h-[148px] rounded-lg object-contain block"
            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
          />
          <div className="w-[148px] h-[148px] rounded-lg hidden flex-col items-center justify-center gap-2 bg-violet-50">
            <QrCode size={44} className="text-violet-300" />
            <p className="text-[10px] text-violet-400 font-medium">{t('booking.paymentQrUnavailable')}</p>
          </div>
        </div>
        <p className="text-[11px] text-[#6b7280] font-medium">{t('booking.paymentQrShowCustomer')}</p>
      </div>
    );
  }
  return (
    <div className="flex justify-center py-1">
      <div className="relative w-[120px] h-[120px] rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50 flex flex-col items-center justify-center gap-2 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg,#7c3aed 0,#7c3aed 4px,transparent 4px,transparent 10px), repeating-linear-gradient(90deg,#7c3aed 0,#7c3aed 4px,transparent 4px,transparent 10px)',
          }}
        />
        <QrCode size={44} className="text-violet-400 relative z-10" />
        <p className="text-[9px] font-semibold text-violet-500 text-center leading-snug px-3 relative z-10">
          {t('booking.paymentQrPlaceholderLine1')}
          <br />
          {t('booking.paymentQrPlaceholderLine2')}
        </p>
      </div>
    </div>
  );
};

const PaymentLinkBox = ({ paymentLinkUrl, t }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paymentLinkUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  if (!paymentLinkUrl) return null;

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 overflow-hidden">
      <div className="px-3 py-2 border-b border-sky-100 flex items-center gap-1.5">
        <Wifi size={12} className="text-sky-600 shrink-0" />
        <p className="text-[11px] font-semibold text-sky-700">{t('booking.paymentLinkTitle')}</p>
      </div>
      <div className="px-3 py-2.5 flex items-center gap-2">
        <p className="flex-1 text-[11px] text-[#374151] truncate font-mono select-all">
          {paymentLinkUrl}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
            copied
              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
              : 'bg-white text-sky-700 border border-sky-200 hover:bg-sky-100'
          }`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? t('booking.paymentCopied') : t('booking.paymentCopy')}
        </button>
        <a
          href={paymentLinkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white text-sky-700 border border-sky-200 hover:bg-sky-100 transition-all"
        >
          <ExternalLink size={12} />
          {t('booking.paymentOpen')}
        </a>
      </div>
    </div>
  );
};

const ManualBookingPaymentModal = ({
  isOpen,
  onClose,
  orderId,
  paymentOption,
  pricing,
  qrUrl,
  paymentLinkUrl,
  bookingSummary,
  summaryRequest = null,
  onSuccess,
  countryCode,
}) => {
  const { t, language } = useLanguage();
  const toast = useToast();
  const overlayRef = useRef(null);
  const cardSummaryRequestIdRef = useRef(0);

  const [activeTab, setActiveTab] = useState(PAYMENT_MODE.CASH);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [bankName, setBankName] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [cardSummaryLoading, setCardSummaryLoading] = useState(false);
  const [cardOrderSummary, setCardOrderSummary] = useState(null);

  const paymentTabs = useMemo(
    () => PAYMENT_TAB_DEFS.map((tab) => ({
      ...tab,
      label: t(countryCode === 'BR' && tab.labelKeyBr ? tab.labelKeyBr : tab.labelKey),
      description: t(tab.descKey),
      hint: t(tab.hintKey),
      referenceLabel: tab.referenceLabelKey ? t(tab.referenceLabelKey) : '',
      referencePlaceholder: tab.referencePlaceholderKey
        ? t(tab.referencePlaceholderKey)
        : tab.referencePlaceholder || '',
    })),
    [t, countryCode],
  );

  const tabDef = paymentTabs.find((tab) => tab.id === activeTab) || paymentTabs[0];

  const formatPrice = useCallback(
    (price, currencyCode) => formatBookingPrice(price, currencyCode, language),
    [language],
  );

  const setAmountFromPayable = useCallback((value) => {
    if (value != null && Number.isFinite(Number(value))) {
      setAmount(String(Number(value)));
      return;
    }
    setAmount('');
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setActiveTab(PAYMENT_MODE.CASH);
      setCardSummaryLoading(false);
      setCardOrderSummary(null);
      cardSummaryRequestIdRef.current += 1;
      return;
    }
    setActiveTab(PAYMENT_MODE.CASH);
    setAmountFromPayable(pricing?.payableAmount);
    setReference('');
    setBankName('');
    setConfirmed(false);
    setCardSummaryLoading(false);
    setCardOrderSummary(null);
    cardSummaryRequestIdRef.current += 1;
  }, [isOpen, pricing?.payableAmount, setAmountFromPayable]);

  useEffect(() => {
    setReference('');
    setBankName('');
  }, [activeTab]);

  // Card tab: re-run previewOrderSummary with CREDIT_CARD and fill the amount input.
  useEffect(() => {
    if (!isOpen || activeTab !== PAYMENT_MODE.CREDIT_CARD) {
      if (isOpen && activeTab !== PAYMENT_MODE.CREDIT_CARD) {
        setCardSummaryLoading(false);
        setCardOrderSummary(null);
        setAmountFromPayable(pricing?.payableAmount);
      }
      return undefined;
    }

    if (!summaryRequest?.serviceId || !summaryRequest?.variantId) {
      setAmountFromPayable(pricing?.payableAmount);
      return undefined;
    }

    const requestId = ++cardSummaryRequestIdRef.current;
    setCardSummaryLoading(true);
    setCardOrderSummary(null);

    (async () => {
      try {
        const payload = buildPreviewOrderSummaryPayload({
          tenantId: getManualBookingTenantId(),
          serviceId: summaryRequest.serviceId,
          variantId: summaryRequest.variantId,
          quantity: summaryRequest.quantity,
          paymentOption,
          paymentMethod: PAYMENT_MODE.CREDIT_CARD,
          clientName: summaryRequest.clientName,
          clientMobile: summaryRequest.clientMobile,
          clientEmail: summaryRequest.clientEmail,
          notes: summaryRequest.notes,
          referralCode: summaryRequest.referralCode,
          items: summaryRequest.items,
          hasExtraPurchase: summaryRequest.hasExtraPurchase,
          extraBuyNotes: summaryRequest.extraBuyNotes,
          extraBuyPricing: summaryRequest.extraBuyPricing,
        });
        const data = await fetchPreviewOrderSummary(payload);
        if (requestId !== cardSummaryRequestIdRef.current) return;
        setCardOrderSummary(data);
        const nextAmount = resolveOrderSummaryPaymentAmount(data, paymentOption);
        const localExtra = Number(summaryRequest.extraBuyPricing) || 0;
        const apiExtra = resolveSummaryExtraPurchaseAmount(data);
        const topUp = apiExtra > 0 ? 0 : localExtra;
        const resolved = nextAmount != null
          ? Number(nextAmount) + topUp
          : Number(pricing?.payableAmount) || 0;
        setAmountFromPayable(resolved);
      } catch (err) {
        if (requestId !== cardSummaryRequestIdRef.current) return;
        setCardOrderSummary(null);
        toast.error(err?.message || t('booking.manualSummaryFailed'));
        setAmountFromPayable(pricing?.payableAmount);
      } finally {
        if (requestId === cardSummaryRequestIdRef.current) {
          setCardSummaryLoading(false);
        }
      }
    })();

    return () => {
      cardSummaryRequestIdRef.current += 1;
    };
  }, [
    isOpen,
    activeTab,
    summaryRequest,
    paymentOption,
    pricing?.payableAmount,
    setAmountFromPayable,
    toast,
    t,
  ]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape' && !confirming && !cardSummaryLoading) onClose();
    },
    [confirming, cardSummaryLoading, onClose],
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  const handleConfirmPayment = async () => {
    const amtVal = Number(amount);
    if (!amtVal || amtVal <= 0) {
      toast.error(t('booking.manualAmountRequired'));
      return;
    }

    setConfirming(true);
    try {
      const paymentRef = reference.trim() || `MANUAL-${orderId}-${Date.now()}`;
      const isCreditCard = activeTab === PAYMENT_MODE.CREDIT_CARD;
      const apiExtra = resolveSummaryExtraPurchaseAmount(cardOrderSummary);
      const localExtra = Number(summaryRequest?.extraBuyPricing) || 0;
      const extraPurchaseAmount = apiExtra > 0 ? apiExtra : localExtra;
      await bookingService.updateCatalogOrderStatus(orderId, {
        orderStatus: paymentOption === 'FULL' ? 'COMPLETED' : 'CONFIRMED',
        paymentStatus: 'PAID',
        razorpayOrderId: String(orderId),
        razorpayPaymentId: paymentRef,
        amountPaid: amtVal.toFixed(2),
        // Backend enum: CASH | ONLINE | QR | CREDIT_CARD | PAYMENT_GATEWAY
        mode: activeTab,
        ...(isCreditCard
          ? {
              paymentMethod: PAYMENT_MODE.CREDIT_CARD,
              extraPurchaseAmount,
            }
          : {}),
      });
      setConfirmed(true);
      setTimeout(() => {
        onSuccess();
      }, 900);
    } catch (e) {
      toast.error(e.message || t('booking.paymentFailed'));
      setConfirming(false);
    }
  };

  if (!isOpen) return null;

  const amtVal = Number(amount);
  const canConfirm = !confirming && !confirmed && !cardSummaryLoading && amtVal > 0;
  const footerStatus = paymentOption === 'FULL'
    ? t('booking.paymentStatusCompleted')
    : t('booking.paymentStatusConfirmed');
  const headerAmount = Number.isFinite(amtVal) && amtVal > 0
    ? amtVal
    : pricing?.payableAmount;
  const cardFeePercent = resolveCreditCardFeePercent(cardOrderSummary?.paymentFeeConfig);
  const cardFeeRate = (cardFeePercent != null ? cardFeePercent : CREDIT_CARD_FEE_RATE * 100) / 100;
  const cardFeeBreakdown = activeTab === PAYMENT_MODE.CREDIT_CARD
    ? (() => {
      const localExtra = Number(summaryRequest?.extraBuyPricing) || 0;
      const apiExtra = resolveSummaryExtraPurchaseAmount(cardOrderSummary);
      const extrasMissingFromApi = localExtra > 0 && !(apiExtra > 0);
      const totalWithFee = amtVal > 0 ? amtVal : pricing?.payableAmount;
      const apiFee = Number(cardOrderSummary?.paymentMethodFee);
      const feeBaseRaw = Number(
        cardOrderSummary?.summaryMeta?.feeBaseAmount ?? pricing?.payableAmount ?? 0,
      );
      const feeBase = extrasMissingFromApi ? feeBaseRaw + localExtra : feeBaseRaw;
      const breakdown = resolveCreditCardFeeBreakdown(feeBase, totalWithFee, cardFeeRate);
      if (Number.isFinite(apiFee) && apiFee > 0 && !extrasMissingFromApi) {
        return { ...breakdown, fee: apiFee };
      }
      return breakdown;
    })()
    : null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => {
        if (e.target === overlayRef.current && !confirming && !confirmed && !cardSummaryLoading) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-[460px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ maxHeight: '92vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative px-5 py-3.5 shrink-0"
          style={{
            background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 55%, #3b82f6 100%)',
          }}
        >
          <div className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0%, transparent 40%)',
            }}
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck size={14} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200 leading-none mb-0.5">
                  {t('booking.paymentModalTitle')}
                </p>
                <p className="text-[22px] font-extrabold text-white leading-none tabular-nums">
                  {formatPrice(headerAmount, pricing?.currencyCode)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={confirming || confirmed || cardSummaryLoading}
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-all disabled:opacity-30 shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div className="relative flex flex-wrap gap-1.5 mt-2.5">
            {bookingSummary?.clientName && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-white text-[11px] font-medium">
                <User size={10} className="opacity-80" />
                <span className="truncate max-w-[120px]">{bookingSummary.clientName}</span>
              </div>
            )}
            {bookingSummary?.serviceName && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-white text-[11px] font-medium">
                <Package size={10} className="opacity-80" />
                <span className="truncate max-w-[140px]">{bookingSummary.serviceName}</span>
              </div>
            )}
            {bookingSummary?.slot && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-white text-[11px] font-medium">
                <Calendar size={10} className="opacity-80" />
                <span>{bookingSummary.slot}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 bg-white border-b border-[#f0f2f5]">
          {paymentTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !confirming && !confirmed && !cardSummaryLoading && setActiveTab(tab.id)}
                disabled={confirming || confirmed || cardSummaryLoading}
                className={`flex-1 flex flex-col items-center gap-1 py-3.5 text-[10px] font-bold tracking-wide uppercase border-b-2 transition-all disabled:opacity-50 ${
                  isActive
                    ? `${tab.activeTabBg} ${tab.activeTabText} ${tab.activeTabBorder}`
                    : 'text-[#9ca3af] border-transparent hover:text-[#374151] hover:bg-[#f9fafb]'
                }`}
              >
                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.7} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {activeTab === PAYMENT_MODE.CREDIT_CARD ? (
            <div
              className="rounded-xl border px-3.5 py-3 space-y-2"
              style={{ background: tabDef.lightBg, borderColor: tabDef.lightBorder }}
            >
              {cardSummaryLoading ? (
                <div className="flex items-center gap-2 py-1 text-[12px] font-medium text-[#1d4ed8]">
                  <Loader2 size={14} className="animate-spin shrink-0" />
                  {t('booking.manualSummaryLoading')}
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-[12px] text-[#64748b]">{t('booking.manualSubtotal')}</span>
                    <span className="text-[12px] font-medium text-[#111827] tabular-nums">
                      {formatPrice(cardFeeBreakdown.base, pricing?.currencyCode)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-[12px] text-[#64748b]">
                      {formatCreditCardFeeLabel(
                        t('booking.creditCardFeeLabel'),
                        cardOrderSummary?.paymentFeeConfig,
                      )}
                    </span>
                    <span className="text-[12px] font-medium text-[#1d4ed8] tabular-nums">
                      {formatPrice(cardFeeBreakdown.fee, pricing?.currencyCode)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#bfdbfe] flex justify-between items-center gap-3">
                    <span className="text-[12px] font-semibold text-[#111827]">{t('booking.manualTotal')}</span>
                    <span className="text-[13px] font-bold text-[#1d4ed8] tabular-nums">
                      {formatPrice(cardFeeBreakdown.total, pricing?.currencyCode)}
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className="flex items-center gap-3 px-3.5 py-3 rounded-xl border"
              style={{ background: tabDef.lightBg, borderColor: tabDef.lightBorder }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: tabDef.color + '18', color: tabDef.color }}
              >
                {React.createElement(tabDef.icon, { size: 16, strokeWidth: 2.2 })}
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold" style={{ color: tabDef.color }}>
                  {tabDef.description}
                </p>
                <p className="text-[11px] text-[#6b7280] mt-0.5 leading-snug">{tabDef.hint}</p>
              </div>
            </div>
          )}

          {activeTab === PAYMENT_MODE.QR && <QrDisplay qrUrl={qrUrl} t={t} />}

          {activeTab === PAYMENT_MODE.PAYMENT_GATEWAY && (
            <PaymentLinkBox paymentLinkUrl={paymentLinkUrl} t={t} />
          )}

          <div>
            <label className="block text-[11px] font-bold text-[#374151] mb-1.5 uppercase tracking-wide">
              {t('booking.paymentAmountLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] font-bold text-[#94a3b8] select-none pointer-events-none">
                {getCurrencySymbol(pricing?.currencyCode, language)}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={true || confirming || confirmed || cardSummaryLoading}
                className={`${inputClass} pl-9 text-[15px] font-bold disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder="0.00"
                autoFocus
              />
            </div>
            {activeTab !== PAYMENT_MODE.CREDIT_CARD
              && pricing?.payableAmount
              && Number(amount) !== Number(pricing.payableAmount)
              && Number(amount) > 0 ? (
              <p className="text-[11px] text-amber-600 mt-1 font-medium">
                {t('booking.paymentExpectedAmount').replace(
                  '{{amount}}',
                  formatPrice(pricing.payableAmount, pricing?.currencyCode),
                )}
              </p>
            ) : null}
          </div>

          {activeTab !== PAYMENT_MODE.CASH && (
            <div>
              <label className="block text-[11px] font-bold text-[#374151] mb-1.5 uppercase tracking-wide">
                {tabDef.referenceLabel}
                <span className="text-[#9ca3af] font-normal normal-case tracking-normal ml-1">
                  ({t('booking.manualOptional')})
                </span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                disabled={confirming || confirmed}
                className={`${inputClass} disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder={tabDef.referencePlaceholder}
              />
            </div>
          )}

          {tabDef.bankNameField && (
            <div>
              <label className="block text-[11px] font-bold text-[#374151] mb-1.5 uppercase tracking-wide">
                {t('booking.paymentBankLabel')}
                <span className="text-[#9ca3af] font-normal normal-case tracking-normal ml-1">
                  ({t('booking.manualOptional')})
                </span>
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                disabled={confirming || confirmed}
                className={`${inputClass} disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder={t('booking.paymentBankPlaceholder')}
              />
            </div>
          )}
        </div>

        <div className="px-5 pb-6 pt-4 border-t border-[#f0f2f5] shrink-0 space-y-3 bg-white">
          <button
            type="button"
            onClick={handleConfirmPayment}
            disabled={!canConfirm}
            className={`w-full h-[52px] rounded-2xl text-white text-[14px] font-bold transition-all flex items-center justify-center gap-2.5 shadow-lg ${
              canConfirm
                ? `bg-gradient-to-r ${tabDef.confirmGradient} ${tabDef.confirmShadow} ${tabDef.confirmHover} active:scale-[0.98]`
                : 'bg-[#e5e7eb] text-[#9ca3af] cursor-not-allowed shadow-none'
            }`}
          >
            {confirmed ? (
              <>
                <CheckCircle2 size={18} strokeWidth={2.5} />
                {t('booking.paymentRecordedExclaim')}
              </>
            ) : confirming ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                {t('booking.paymentProcessing')}
              </>
            ) : (
              <>
                <Sparkles size={17} strokeWidth={2.5} />
                {tabDef.confirmCash ? t('booking.paymentConfirmCash') : t('booking.paymentConfirm')}
                {amtVal > 0 && (
                  <span className="opacity-80 font-semibold">
                    · {formatPrice(amtVal, pricing?.currencyCode)}
                  </span>
                )}
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-[#9ca3af] leading-snug">
            {t('booking.paymentFooterHint').replace('{{status}}', footerStatus)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ManualBookingPaymentModal;
