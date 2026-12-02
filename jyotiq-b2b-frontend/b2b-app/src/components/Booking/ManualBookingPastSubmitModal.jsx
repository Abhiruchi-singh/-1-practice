import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Banknote,
  QrCode,
  CreditCard,
  Wifi,
  CheckCircle2,
  Loader2,
  Calendar,
  User,
  Package,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import bookingService from '../../services/bookingService';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import { formatBookingPrice } from './bookingLocale';

function getCurrencySymbol(currencyCode, lang) {
  const formatted = formatBookingPrice(0, currencyCode, lang);
  return formatted.replace(/[\d.,\s\u00a0]/g, '').trim() || (currencyCode || 'INR').toUpperCase();
}

const PAYMENT_MODE_DEFS = [
  { id: 'Cash', labelKey: 'booking.paymentTabCash', icon: Banknote },
  { id: 'UPI', labelKey: 'booking.paymentTabQr', labelKeyBr: 'booking.paymentTabPix', icon: QrCode,
    referenceLabelKey: 'booking.paymentReferenceQr', referencePlaceholder: '4239857239823765' },
  { id: 'Online', labelKey: 'booking.paymentTabOnline', icon: Wifi,
    referenceLabelKey: 'booking.paymentReferenceOnline', referencePlaceholderKey: 'booking.paymentReferenceOnlinePlaceholder', bankNameField: true },
  { id: 'Card', labelKey: 'booking.paymentTabCard', icon: CreditCard,
    referenceLabelKey: 'booking.paymentReferenceCard', referencePlaceholderKey: 'booking.paymentReferenceCardPlaceholder' },
];

const inputClass =
  'w-full h-11 px-3.5 rounded-xl border border-[#e2e8f0] bg-white text-[13px] text-[#111827] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/15 transition-all';

const ManualBookingPastSubmitModal = ({
  isOpen,
  onClose,
  orderId,
  paymentOption,
  pricing,
  bookingSummary,
  onSuccess,
  countryCode,
}) => {
  const { t, language } = useLanguage();
  const toast = useToast();
  const overlayRef = useRef(null);

  const [activeMode, setActiveMode] = useState('Cash');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [bankName, setBankName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const paymentModes = useMemo(
    () => PAYMENT_MODE_DEFS.map((mode) => ({
      ...mode,
      label: t(countryCode === 'BR' && mode.labelKeyBr ? mode.labelKeyBr : mode.labelKey),
      referenceLabel: mode.referenceLabelKey ? t(mode.referenceLabelKey) : '',
      referencePlaceholder: mode.referencePlaceholderKey
        ? t(mode.referencePlaceholderKey)
        : mode.referencePlaceholder || '',
    })),
    [t, countryCode],
  );

  const modeDef = paymentModes.find((mode) => mode.id === activeMode) || paymentModes[0];

  const formatPrice = useCallback(
    (price, currencyCode) => formatBookingPrice(price, currencyCode, language),
    [language],
  );

  useEffect(() => {
    if (isOpen) {
      setActiveMode('Cash');
      setAmount(
        pricing?.payableAmount != null && Number.isFinite(Number(pricing.payableAmount))
          ? String(Number(pricing.payableAmount))
          : '',
      );
      setReference('');
      setBankName('');
      setSubmitted(false);
      setSubmitting(false);
    }
  }, [isOpen, pricing?.payableAmount]);

  useEffect(() => {
    setReference('');
    setBankName('');
  }, [activeMode]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    },
    [submitting, onClose],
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

  const handleSubmitBooking = async () => {
    const amtVal = Number(amount);
    if (!amtVal || amtVal <= 0) {
      toast.error(t('booking.manualAmountRequired'));
      return;
    }

    const modeMap = {
      Cash: 'Cash',
      UPI: countryCode === 'BR' ? 'Pix' : 'UPI',
      Online: 'Bank',
      Card: 'Card',
    };

    setSubmitting(true);
    try {
      const paymentRef = reference.trim() || `PAST-${orderId}-${Date.now()}`;
      await bookingService.updateCatalogOrderStatus(orderId, {
        orderStatus: paymentOption === 'FULL' ? 'COMPLETED' : 'CONFIRMED',
        paymentStatus: 'PAID',
        razorpayOrderId: String(orderId),
        razorpayPaymentId: paymentRef,
        amountPaid: amtVal.toFixed(2),
        mode: modeMap[activeMode] || activeMode,
      });
      setSubmitted(true);
      setTimeout(() => {
        onSuccess();
      }, 900);
    } catch (e) {
      toast.error(e.message || t('booking.pastBookingSubmitFailed'));
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const amtVal = Number(amount);
  const canSubmit = !submitting && !submitted && amtVal > 0;
  const footerStatus = paymentOption === 'FULL'
    ? t('booking.paymentStatusCompleted')
    : t('booking.paymentStatusConfirmed');

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => {
        if (e.target === overlayRef.current && !submitting && !submitted) onClose();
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
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.2) 0%, transparent 40%)',
            }}
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck size={14} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200 leading-none mb-0.5">
                  {t('booking.pastBookingModalTitle')}
                </p>
                <p className="text-[15px] font-bold text-white leading-snug">
                  {t('booking.manualSubmitBooking')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || submitted}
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

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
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
                disabled={submitting || submitted}
                className={`${inputClass} pl-9 text-[15px] font-bold disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder="0.00"
                autoFocus
              />
            </div>
            {pricing?.payableAmount && Number(amount) !== Number(pricing.payableAmount) && amtVal > 0 && (
              <p className="text-[11px] text-amber-600 mt-1 font-medium">
                {t('booking.paymentExpectedAmount').replace(
                  '{{amount}}',
                  formatPrice(pricing.payableAmount, pricing?.currencyCode),
                )}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#374151] mb-2 uppercase tracking-wide">
              {t('booking.pastPaymentModeLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {paymentModes.map((mode) => {
                const Icon = mode.icon;
                const isSelected = activeMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => !submitting && !submitted && setActiveMode(mode.id)}
                    disabled={submitting || submitted}
                    className={[
                      'flex items-center gap-2.5 px-3 py-3 rounded-xl border text-left transition-all disabled:opacity-50',
                      isSelected
                        ? 'border-[#1d4ed8] bg-[#eff6ff] ring-1 ring-[#93c5fd] shadow-sm'
                        : 'border-[#e2e8f0] bg-white hover:border-[#93c5fd] hover:bg-[#f8fbff]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                        isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#f1f5f9] text-[#64748b]',
                      ].join(' ')}
                    >
                      <Icon size={16} strokeWidth={isSelected ? 2.2 : 1.8} />
                    </span>
                    <span
                      className={[
                        'text-[12px] font-semibold leading-tight',
                        isSelected ? 'text-[#1e40af]' : 'text-[#374151]',
                      ].join(' ')}
                    >
                      {mode.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeMode !== 'Cash' && (
            <div>
              <label className="block text-[11px] font-bold text-[#374151] mb-1.5 uppercase tracking-wide">
                {modeDef.referenceLabel}
                <span className="text-[#9ca3af] font-normal normal-case tracking-normal ml-1">
                  ({t('booking.manualOptional')})
                </span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                disabled={submitting || submitted}
                className={`${inputClass} disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder={modeDef.referencePlaceholder}
              />
            </div>
          )}

          {modeDef.bankNameField && (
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
                disabled={submitting || submitted}
                className={`${inputClass} disabled:bg-[#f9fafb] disabled:text-[#6b7280]`}
                placeholder={t('booking.paymentBankPlaceholder')}
              />
            </div>
          )}
        </div>

        <div className="px-5 pb-6 pt-4 border-t border-[#f0f2f5] shrink-0 space-y-3 bg-white">
          <button
            type="button"
            onClick={handleSubmitBooking}
            disabled={!canSubmit}
            className={`w-full h-[52px] rounded-2xl text-white text-[14px] font-bold transition-all flex items-center justify-center gap-2.5 shadow-lg ${
              canSubmit
                ? 'bg-gradient-to-r from-[#1d4ed8] to-[#3b82f6] shadow-[#1d4ed8]/30 hover:from-[#1e40af] hover:to-[#2563eb] active:scale-[0.98]'
                : 'bg-[#e5e7eb] text-[#9ca3af] cursor-not-allowed shadow-none'
            }`}
          >
            {submitted ? (
              <>
                <CheckCircle2 size={18} strokeWidth={2.5} />
                {t('booking.pastBookingSubmitted')}
              </>
            ) : submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                {t('booking.pastBookingSubmitting')}
              </>
            ) : (
              <>
                <ClipboardCheck size={17} strokeWidth={2.5} />
                {t('booking.manualSubmitBooking')}
                {amtVal > 0 && (
                  <span className="opacity-80 font-semibold">
                    · {formatPrice(amtVal, pricing?.currencyCode)}
                  </span>
                )}
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-[#9ca3af] leading-snug">
            {t('booking.pastBookingFooterHint').replace('{{status}}', footerStatus)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ManualBookingPastSubmitModal;
