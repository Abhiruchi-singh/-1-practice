import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, CalendarClock, Loader2, X } from 'lucide-react';
import OfferDatePicker, { parseISODate } from '../../Catalogue3/OfferDatePicker';
import { useLanguage } from '../../../i18n';
import { getNextExtendEndDate, QR_END_OF_DAY_TIME, qrDateWithTime } from '../../../services/qrCodeService';
import { formatQrDateShort, getQrTypeConfig } from './qrCodeUi';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

function useModalLock(open, onClose, locked) {
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !locked) onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, locked]);
}

const QrCodeExtendValidityModal = ({
  open,
  qrCode,
  extending = false,
  onClose,
  onConfirm,
}) => {
  const { t, language } = useLanguage();
  const [endDate, setEndDate] = useState('');

  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const typeCfg = getQrTypeConfig(qrCode?.qrType);
  const TypeIcon = typeCfg.icon;

  const defaultEndDate = useMemo(
    () => getNextExtendEndDate(qrCode?.endDateTime),
    [qrCode?.endDateTime],
  );

  const minEndDate = defaultEndDate || undefined;

  const selectedDateLabel = useMemo(() => {
    const selected = parseISODate(endDate);
    if (!selected) return t('whatsappQrCodes.chooseDate');
    return selected.toLocaleDateString(dateLocale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [endDate, dateLocale, t]);

  useModalLock(open, onClose, extending);

  useEffect(() => {
    if (!open) return;
    setEndDate(defaultEndDate);
  }, [open, defaultEndDate, qrCode?.id]);

  const handleConfirm = () => {
    if (!qrCode || !endDate || extending) return;
    onConfirm?.(qrCode, qrDateWithTime(endDate, QR_END_OF_DAY_TIME));
  };

  return (
    <AnimatePresence>
      {open && qrCode ? (
        <motion.div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label={t('common.close')}
            disabled={extending}
            className="absolute inset-0 bg-[#0f172a]/50 backdrop-blur-[3px] disabled:cursor-not-allowed"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-extend-validity-title"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
            className="relative z-[131] w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#dbeafe] bg-white shadow-[0_28px_64px_-20px_rgba(30,64,175,0.28)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] via-white to-[#eff6ff] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#dbeafe] text-[#1d4ed8] shadow-sm">
                  <CalendarClock size={16} />
                </div>
                <div className="min-w-0">
                  <h2 id="qr-extend-validity-title" className="text-[14px] font-semibold text-[#111b21]">
                    {t('whatsappQrCodes.extendValidityTitle')}
                  </h2>
                  <p className="truncate text-[11px] text-[#667781]">
                    {t('whatsappQrCodes.extendValidityDesc')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={extending}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#54656f] transition-colors hover:bg-[#f0f2f5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid min-h-[320px] grid-cols-1 sm:grid-cols-[172px_minmax(0,1fr)]">
              <aside className="flex flex-col justify-center gap-3 border-b border-[#e9edef] bg-[#f8fafc] px-3.5 py-4 sm:border-b-0 sm:border-r">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeCfg.badge}`}>
                      <TypeIcon size={10} />
                      {typeCfg.labelKey ? t(typeCfg.labelKey) : qrCode.qrType}
                    </span>
                    <span className="text-[10px] font-semibold text-[#64748b]">
                      #{qrCode.id}
                    </span>
                  </div>
                </div>

                {qrCode.endDateTime ? (
                  <div className="rounded-lg border border-[#e9edef] bg-white px-2.5 py-2.5">
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-[#8696a0]">
                      {t('whatsappQrCodes.currentValidUntil')}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#111b21]">
                      {formatQrDateShort(qrCode.endDateTime, dateLocale)}
                    </p>
                  </div>
                ) : null}

                <div className="flex justify-center text-[#cbd5e1]">
                  <ArrowDown size={14} aria-hidden />
                </div>

                <div className="rounded-lg border border-[#bfdbfe] bg-gradient-to-br from-[#eff6ff] to-white px-2.5 py-2.5 shadow-sm">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-[#1d4ed8]">
                    {t('whatsappQrCodes.fieldNewEndDateTime')}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#1e3a8a]">
                    {selectedDateLabel}
                  </p>
                  <p className="mt-1 text-[9px] leading-tight text-[#64748b]">
                    {t('whatsappQrCodes.fieldEndDateHint')}
                  </p>
                </div>
              </aside>

              <div className="flex items-center px-3 py-4 sm:px-4">
                <OfferDatePicker
                  inline
                  hideHeader
                  value={endDate}
                  onChange={setEndDate}
                  minDate={minEndDate}
                  disabled={extending}
                  placeholder={t('whatsappQrCodes.pickEndDate')}
                  ariaLabel={t('whatsappQrCodes.fieldNewEndDateTime')}
                  chooseDateLabel={t('whatsappQrCodes.chooseDate')}
                  prevMonthLabel={t('whatsappQrCodes.prevMonth')}
                  nextMonthLabel={t('whatsappQrCodes.nextMonth')}
                  dateLocale={dateLocale}
                  panelId="qr-extend-validity-date-picker"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3">
              <button
                type="button"
                onClick={onClose}
                disabled={extending}
                className="h-8 rounded-lg px-3 text-[12px] font-semibold text-[#374151] transition-colors hover:bg-[#eef2f7] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={extending || !endDate}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {extending ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={14} />}
                {extending ? t('whatsappQrCodes.extending') : t('whatsappQrCodes.extendValidity')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default QrCodeExtendValidityModal;
