import React, { useMemo, useState } from 'react';
import { CheckCircle2, X, Loader2, Activity, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../i18n';

const BookingStatusModal = ({ isOpen, onClose, booking, onSubmit, isSubmitting }) => {
  const { t } = useLanguage();
  const [status, setStatus] = useState('done');

  const name = booking?.name || booking?.booking_user_email || 'Client';

  const options = useMemo(
    () => [
      { value: 'pending', label: t('booking.statusActive') || 'Active', icon: Activity },
      { value: 'done', label: t('booking.statusCompleted') || 'Completed', icon: CheckCircle2 },
    ],
    [t],
  );

  React.useEffect(() => {
    if (!isOpen) return;
    // Default selection based on current booking state
    if (booking?.is_completed === 'completed') setStatus('done');
    else setStatus('pending');
  }, [isOpen, booking?.is_completed]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#dbeafe] border border-[#bfdbfe] flex items-center justify-center shrink-0">
              <ShieldAlert size={16} className="text-[#1e40af]" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-black text-slate-900 tracking-tight truncate">
                {t('booking.sessionDetailsTitle') || 'Booking Status'}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                {t('booking.customerTitle') ? `${t('booking.customerTitle')}: ${name}` : `Client: ${name}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-2xl flex items-center justify-center hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Close"
          >
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 bg-white">
          <div className="mb-4">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              {t('common.status') || 'Status'}
            </p>
            <p className="text-[12px] font-semibold text-slate-600 mt-1">
              Select the new status for this booking.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {options.map((opt) => {
              const Icon = opt.icon;
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all text-left ${
                    active
                      ? 'bg-[#eff6ff] border-[#bfdbfe] shadow-[0_12px_28px_-18px_rgba(37,99,235,0.55)]'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[12px] font-black truncate ${active ? 'text-[#1e40af]' : 'text-slate-900'}`}>
                      {opt.label}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                      {opt.value === 'done'
                        ? 'Marks the session as completed.'
                        : 'Keeps the session active/scheduled.'}
                    </p>
                  </div>
                  {active && (
                    <span className="w-6 h-6 rounded-full bg-[#1e40af] flex items-center justify-center shrink-0">
                      <CheckCircle2 size={14} className="text-white" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-gradient-to-b from-white to-[#f8fafc] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-10 px-5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all text-[12px] font-bold disabled:opacity-50"
          >
            {t('common.cancel') || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onSubmit(status)}
            disabled={isSubmitting}
            className="h-10 px-6 rounded-2xl bg-[#1e40af] text-white hover:bg-[#1e3a8a] transition-all text-[12px] font-black shadow-[0_16px_34px_-20px_rgba(30,64,175,0.65)] disabled:opacity-50 inline-flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
            {t('common.save') || 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingStatusModal;

