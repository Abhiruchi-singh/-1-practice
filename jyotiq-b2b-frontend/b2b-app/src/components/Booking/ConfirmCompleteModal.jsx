import React from 'react';
import { CheckCircle2, X, Loader2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../i18n';

const ConfirmCompleteModal = ({ isOpen, booking, isCatalogue = false, onClose, onConfirm, isSubmitting }) => {
  const { t } = useLanguage();
  if (!isOpen) return null;

  const name = booking?.name || booking?.booking_user_email || t('booking.clientFallback');
  const bookingRef = booking?.booking_id ?? booking?.s_no ?? booking?.pk_id;
  const titleKey = isCatalogue ? 'confirmCatalogCompleteTitle' : 'confirmCompleteTitle';
  const descKey = isCatalogue ? 'confirmCatalogCompleteDesc' : 'confirmCompleteDesc';
  const hintKey = isCatalogue ? 'confirmCatalogCompleteHint' : 'confirmCompleteHint';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
        <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
              <AlertTriangle size={16} className="text-amber-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-black text-slate-900 tracking-tight truncate">
                {t(`booking.${titleKey}`)}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                {bookingRef != null ? `#${bookingRef} · ${name}` : name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-2xl flex items-center justify-center hover:bg-slate-100 transition-colors shrink-0"
            aria-label={t('booking.closeAria')}
            disabled={isSubmitting}
          >
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-[12px] font-semibold text-slate-700 leading-relaxed">
            {t(`booking.${descKey}`)}
          </p>
          <div className="mt-4 rounded-2xl border border-[#dbeafe] bg-[#eff6ff] px-4 py-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#1e40af]" />
              <p className="text-[11px] font-black text-[#1e40af]">
                {t('booking.statusCompleted')}
              </p>
            </div>
            <p className="text-[10px] font-semibold text-slate-600 mt-1">
              {t(`booking.${hintKey}`)}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-gradient-to-b from-white to-[#f8fafc] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-10 px-5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all text-[12px] font-bold disabled:opacity-50"
          >
            {t('common.no')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="h-10 px-6 rounded-2xl bg-[#1e40af] text-white hover:bg-[#1e3a8a] transition-all text-[12px] font-black shadow-[0_16px_34px_-20px_rgba(30,64,175,0.65)] disabled:opacity-50 inline-flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
            {t('common.yes')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmCompleteModal;

