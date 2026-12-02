import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { SCHEDULE_OVERRIDE_TYPES } from '../../services/slotManagementService';

const OVERRIDE_TYPE_OPTIONS = [
  { value: SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED, labelKey: 'booking.scheduleOverrideFullDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED, labelKey: 'booking.scheduleOverrideHalfDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS, labelKey: 'booking.scheduleOverrideCustomHours' },
];

const inputClass =
  'h-8 min-w-0 rounded-md border border-[#e9edef] bg-white px-2 text-[11px] font-medium text-[#111b21] placeholder:text-[#94a3b8] focus:border-[#1d4ed8] focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/20 disabled:opacity-50';

function FloatingField({ id, label, children, className = '' }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <label htmlFor={id} className="text-[9px] font-semibold text-[#667781] leading-none">
        {label}
      </label>
      {children}
    </div>
  );
}

function formatDatesSummary(selectedDates, formatDateLabel) {
  if (selectedDates.length === 0) return '';
  if (selectedDates.length === 1) return formatDateLabel(selectedDates[0]);
  return selectedDates.map(formatDateLabel).join(' · ');
}

export default function HolidaysSelectionFloatingBar({
  visible,
  selectedDates,
  formatDateLabel,
  overrideType,
  onOverrideTypeChange,
  label,
  onLabelChange,
  reason,
  onReasonChange,
  startTime,
  onStartTimeChange,
  endTime,
  onEndTimeChange,
  needsTimes,
  saving,
  onSubmit,
  onClearSelection,
}) {
  const { t } = useLanguage();
  const count = selectedDates.length;

  const datesSummary = useMemo(
    () => formatDatesSummary(selectedDates, formatDateLabel),
    [selectedDates, formatDateLabel],
  );

  const datesTitle = useMemo(
    () => selectedDates.map(formatDateLabel).join('\n'),
    [selectedDates, formatDateLabel],
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {visible && count > 0 ? (
        <motion.div
          key="holidays-selection-bar"
          initial={{ y: 48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 48, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          className="pointer-events-none fixed bottom-3 left-1/2 z-[80] w-[min(calc(100%-1rem),56rem)] -translate-x-1/2"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          role="region"
          aria-label={t('booking.holidaysSelectedCount').replace('{count}', String(count))}
        >
          <form
            onSubmit={onSubmit}
            className="pointer-events-auto overflow-hidden rounded-xl border border-[#dbeafe] bg-white/95 shadow-[0_4px_24px_rgba(29,78,216,0.14)] backdrop-blur-sm"
          >
            <div className="flex flex-wrap items-end gap-x-2 gap-y-2 px-2.5 py-2.5 sm:flex-nowrap sm:gap-2">
              <div className="flex min-w-0 items-center gap-2 sm:max-w-[11rem] sm:shrink-0 lg:max-w-[13rem]">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#1d4ed8] text-[11px] font-bold text-white"
                  aria-hidden
                >
                  {count}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold leading-tight text-[#111b21]" title={datesTitle}>
                    {datesSummary}
                  </p>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    disabled={saving}
                    className="text-[10px] font-semibold text-[#1d4ed8] hover:underline disabled:opacity-50"
                  >
                    {t('booking.holidaysClearSelection')}
                  </button>
                </div>
              </div>

              <div className="hidden h-6 w-px shrink-0 bg-[#dbeafe] sm:block self-center" aria-hidden />

              <FloatingField
                id="holidays-override-type"
                label={t('booking.scheduleOverrideType')}
                className="w-full shrink-0 sm:w-[8.75rem]"
              >
                <select
                  id="holidays-override-type"
                  value={overrideType}
                  onChange={(e) => onOverrideTypeChange(e.target.value)}
                  className={`${inputClass} w-full`}
                  disabled={saving}
                >
                  {OVERRIDE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {t(opt.labelKey)}
                    </option>
                  ))}
                </select>
              </FloatingField>

              <FloatingField
                id="holidays-override-label"
                label={t('booking.scheduleOverrideLabel')}
                className="min-w-[7rem] flex-1"
              >
                <input
                  id="holidays-override-label"
                  type="text"
                  value={label}
                  onChange={(e) => onLabelChange(e.target.value)}
                  placeholder={t('booking.scheduleOverrideLabelPlaceholder')}
                  className={`${inputClass} w-full`}
                  disabled={saving}
                  autoFocus
                />
              </FloatingField>

              <FloatingField
                id="holidays-override-reason"
                label={t('booking.scheduleOverrideReason')}
                className="hidden min-w-[7rem] flex-1 md:flex"
              >
                <input
                  id="holidays-override-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => onReasonChange(e.target.value)}
                  placeholder={t('booking.scheduleOverrideReasonPlaceholder')}
                  className={`${inputClass} w-full`}
                  disabled={saving}
                />
              </FloatingField>

              {needsTimes ? (
                <div className="flex w-full shrink-0 items-end gap-1.5 sm:w-auto">
                  <FloatingField id="holidays-override-start" label={t('booking.startTime')}>
                    <input
                      id="holidays-override-start"
                      type="time"
                      value={startTime}
                      onChange={(e) => onStartTimeChange(e.target.value)}
                      className={`${inputClass} w-[5.5rem]`}
                      disabled={saving}
                    />
                  </FloatingField>
                  <span className="pb-2 text-[10px] text-[#94a3b8]">–</span>
                  <FloatingField id="holidays-override-end" label={t('booking.endTime')}>
                    <input
                      id="holidays-override-end"
                      type="time"
                      value={endTime}
                      onChange={(e) => onEndTimeChange(e.target.value)}
                      className={`${inputClass} w-[5.5rem]`}
                      disabled={saving}
                    />
                  </FloatingField>
                </div>
              ) : null}

              <div className="ml-auto flex shrink-0 items-center gap-1 self-end sm:ml-0">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[#1d4ed8] px-3 text-[11px] font-bold text-white hover:bg-[#1e40af] disabled:opacity-45"
                >
                  {saving ? <Loader2 size={13} className="animate-spin" /> : null}
                  <span className="hidden sm:inline">
                    {saving ? t('booking.savingConfig') : t('booking.holidaysApplyToSelected')}
                  </span>
                  <span className="sm:hidden">{saving ? '…' : t('common.apply')}</span>
                </button>
                <button
                  type="button"
                  onClick={onClearSelection}
                  disabled={saving}
                  aria-label={t('booking.holidaysClearSelection')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#667781] hover:bg-[#f1f5f9] hover:text-[#111b21] disabled:opacity-50"
                >
                  <X size={15} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
