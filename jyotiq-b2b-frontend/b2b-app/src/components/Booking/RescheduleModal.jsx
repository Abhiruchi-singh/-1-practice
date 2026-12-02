import React from 'react';
import {
  MessageCircle,
  X,
  Check,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../i18n';

function fillI18n(str, vars = {}) {
  return Object.entries(vars).reduce(
    (out, [k, v]) => out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? '')),
    String(str ?? ''),
  );
}

const RescheduleModal = ({
  isOpen,
  onClose,
  booking,
  step,
  selectedSlots,
  onNext,
  onPrev,
  onSlotSelect,
  currentDate,
  viewDate,
  setViewDate,
  renderCalendar,
  availableSlots,
  slotsLoading,
  onSubmit,
  isSubmitting,
  submitMode = 'whatsapp',
}) => {
  const { t, language } = useLanguage();
  const dateLocale = language === 'pt' ? 'pt-BR' : language === 'hi' ? 'hi-IN' : language === 'es' ? 'es-ES' : 'en-US';
  const isCatalogSubmit = submitMode === 'catalog';
  if (!isOpen) return null;

  const clientName = booking?.name || t('booking.clientFallback');
  const STEPS = [
    { id: 1, label: fillI18n(t('booking.rescheduleStepSlot'), { n: 1 }) },
    { id: 2, label: fillI18n(t('booking.rescheduleStepSlot'), { n: 2 }) },
    { id: 3, label: fillI18n(t('booking.rescheduleStepSlot'), { n: 3 }) },
    { id: 'review', label: t('booking.rescheduleStepReview') },
  ];
  const isDone = (s) =>
    (typeof step === 'number' && typeof s.id === 'number' && s.id < step) ||
    (step === 'review' && s.id !== 'review');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-300">

        <div className="bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#dbeafe] border border-[#bfdbfe] flex items-center justify-center shrink-0">
              <MessageCircle size={15} className="text-[#1e40af]" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900 leading-none tracking-tight">{t('booking.rescheduleModalTitle')}</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isCatalogSubmit
                  ? fillI18n(t('booking.rescheduleModalSubtitleCatalog'), { name: clientName })
                  : fillI18n(t('booking.rescheduleModalSubtitleWhatsapp'), { name: clientName })}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('booking.closeAria')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-200 rounded-full transition-colors">
            <X size={15} className="text-slate-500" />
          </button>
        </div>

        <div className="bg-white border-b border-slate-100 px-6 py-3 shrink-0">
          <div className="flex items-center justify-center">
            {STEPS.map((s, idx) => (
              <React.Fragment key={s.id}>
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold border-2 transition-all ${
                    step === s.id ? 'bg-[#1e40af] border-[#1e40af] text-white ring-4 ring-[#dbeafe]'
                      : isDone(s) ? 'bg-[#dbeafe] border-[#1e40af] text-[#1e40af]'
                      : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}>
                    {isDone(s) ? <Check size={12} /> : s.id === 'review' ? 'R' : s.id}
                  </div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${
                    step === s.id ? 'text-[#1e40af]' : isDone(s) ? 'text-slate-500' : 'text-slate-300'
                  }`}>{s.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`h-px flex-1 mx-3 mb-4 ${isDone(s) ? 'bg-[#1e40af]' : 'bg-slate-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30 min-h-[400px]">
          {step !== 'review' ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">{fillI18n(t('booking.rescheduleStepSelectTitle'), { step })}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">{t('booking.rescheduleStepSelectHint')}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-5">
                    <button type="button" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1))} className="w-8 h-8 flex items-center justify-center hover:bg-[#dbeafe] rounded-lg text-slate-400 hover:text-[#1e40af] transition-colors">
                      <ChevronLeftIcon size={15} />
                    </button>
                    <div className="text-center">
                      <p className="text-[13px] font-semibold text-slate-900 leading-none">{viewDate.toLocaleDateString(dateLocale, { month: 'long' })}</p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">{viewDate.getFullYear()}</p>
                    </div>
                    <button type="button" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1))} className="w-8 h-8 flex items-center justify-center hover:bg-[#dbeafe] rounded-lg text-slate-400 hover:text-[#1e40af] transition-colors">
                      <ChevronRight size={15} />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-y-1 text-center mb-2">
                    {[t('booking.daySu'), t('booking.dayMo'), t('booking.dayTu'), t('booking.dayWe'), t('booking.dayTh'), t('booking.dayFr'), t('booking.daySa')].map((d) => (
                      <span key={d} className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-y-1 text-center">{renderCalendar()}</div>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center gap-5">
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#1e40af]" /><span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('booking.rescheduleSelected')}</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-slate-200" /><span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('booking.rescheduleUnavailable')}</span></div>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col">
                  {!currentDate ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                      <div className="w-12 h-12 bg-[#dbeafe] rounded-2xl flex items-center justify-center"><CalendarIcon size={20} className="text-[#1e40af]" /></div>
                      <div>
                        <p className="text-[13px] font-semibold text-slate-800">{t('booking.rescheduleSelectDateFirst')}</p>
                        <p className="text-[11px] text-slate-400 mt-1 max-w-[180px] mx-auto">{t('booking.rescheduleSelectDateHint')}</p>
                      </div>
                    </div>
                  ) : slotsLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-2">
                      <Loader2 size={24} className="animate-spin text-[#1e40af]" />
                      <p className="text-[11px] text-slate-400">{t('booking.rescheduleFetchingSlots')}</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-4"><Clock size={13} className="text-[#1e40af]" /><h4 className="text-[12px] font-semibold text-slate-800">{t('booking.rescheduleAvailableSlots')}</h4></div>
                      <div className="space-y-4 flex-1 overflow-y-auto custom-scrollbar">
                        {['morning', 'afternoon', 'evening'].map((period) => {
                          const slots = availableSlots[`${period}_slots`] || [];
                          if (!slots.length) return null;
                          return (
                            <div key={period}>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">{t(`booking.${period}`)}</p>
                              <div className="grid grid-cols-2 gap-2">
                                {slots.map((slot, idx) => {
                                  const isSel = selectedSlots[step - 1]?.id === slot.id;
                                  return (
                                    <button type="button" key={idx} onClick={() => onSlotSelect(slot)} className={`py-2.5 px-3 rounded-xl text-[11px] font-semibold transition-all border ${isSel ? 'bg-[#1e40af] border-[#1e40af] text-white shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#1e40af] hover:bg-[#dbeafe] hover:text-[#1e40af]'}`}>
                                      {slot.formatted_start_time}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                        {Object.values(availableSlots).every((s) => !s.length) && (
                          <p className="text-[11px] text-slate-400 text-center py-8">{t('booking.rescheduleNoSlots')}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">{t('booking.rescheduleConfirmTitle')}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isCatalogSubmit
                    ? t('booking.rescheduleConfirmHintCatalog')
                    : t('booking.rescheduleConfirmHintWhatsapp')}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {selectedSlots.map((slot, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-[#1e40af]/30 transition-all">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-full bg-[#1e40af] flex items-center justify-center shrink-0"><span className="text-[9px] font-black text-white">{idx + 1}</span></div>
                      <p className="text-[10px] font-bold text-[#1e40af] uppercase tracking-wider">{fillI18n(t('booking.rescheduleOption'), { n: idx + 1 })}</p>
                    </div>
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 bg-slate-50 rounded-lg flex items-center justify-center shrink-0 mt-0.5"><CalendarIcon size={12} className="text-slate-400" /></div>
                        <div>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{t('booking.rescheduleDate')}</p>
                          <p className="text-[12px] font-semibold text-slate-900">{new Date(slot.date).toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 bg-slate-50 rounded-lg flex items-center justify-center shrink-0 mt-0.5"><Clock size={12} className="text-slate-400" /></div>
                        <div>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{t('booking.rescheduleTime')}</p>
                          <p className="text-[12px] font-semibold text-slate-900">{slot.formatted_start_time} – {slot.formatted_end_time}</p>
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => onPrev(idx + 1)} className="mt-4 w-full py-2 rounded-xl text-[10px] font-semibold border border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300 transition-all">
                      {t('booking.rescheduleEditSlot')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] flex justify-between items-center shrink-0">
          <button type="button" disabled={step === 1 || isSubmitting} onClick={() => onPrev()} className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[12px] font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 transition-all disabled:opacity-30 shadow-sm">
            <ChevronLeftIcon size={14} /> {t('booking.reschedulePrevious')}
          </button>
          {step !== 'review' ? (
            <button type="button" disabled={!selectedSlots[step - 1]} onClick={onNext} className={`flex items-center gap-1.5 px-7 py-2.5 rounded-xl text-[12px] font-bold text-white transition-all ${!selectedSlots[step - 1] ? 'bg-slate-300 cursor-not-allowed' : 'bg-[#1e40af] hover:bg-[#1e3a8a] shadow-sm'}`}>
              {t('booking.rescheduleNext')} <ChevronRight size={14} />
            </button>
          ) : (
            <button type="button" onClick={onSubmit} disabled={isSubmitting} className="flex items-center gap-1.5 px-8 py-2.5 rounded-xl text-[12px] font-bold text-white bg-[#1e40af] hover:bg-[#1e3a8a] transition-all shadow-sm">
              {isSubmitting ? (
                <><Loader2 size={13} className="animate-spin" /> {t('booking.rescheduleSubmitting')}</>
              ) : isCatalogSubmit ? (
                <><CalendarIcon size={13} /> {t('booking.rescheduleSubmit')}</>
              ) : (
                <><MessageCircle size={13} /> {t('booking.rescheduleSendWhatsapp')}</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RescheduleModal;
