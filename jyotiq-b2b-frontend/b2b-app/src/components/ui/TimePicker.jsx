import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from 'lucide-react';
import { useLanguage } from '../../i18n';
import {
  composeTimeFrom12,
  formatTime12,
  normalizeTimeInputValue,
  splitTime12,
} from '../../services/slotManagementService';

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const selectClass =
  'h-9 w-full rounded-lg border border-[#e2e8f0] bg-white px-2 text-[12px] font-semibold text-[#111b21] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12';

function TimePickerPopover({
  anchorRect,
  popoverRef,
  labelledBy,
  hour12,
  minute,
  period,
  onHourChange,
  onMinuteChange,
  onPeriodChange,
  labels,
}) {
  const style = {
    position: 'fixed',
    top: anchorRect.bottom + 6,
    left: anchorRect.left,
    width: Math.max(anchorRect.width, 220),
    zIndex: 1100,
  };

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-labelledby={labelledBy}
      className="rounded-xl border border-[#e9edef] bg-white p-3 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.28)]"
      style={style}
    >
      <div className="flex items-center gap-1.5 mb-2.5 text-[#1d4ed8]">
        <Clock size={14} strokeWidth={2.2} />
        <p id={labelledBy} className="text-[11px] font-bold uppercase tracking-wide">
          {labels.title}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-semibold text-[#8696a0] mb-1">{labels.hour}</label>
          <select
            value={hour12}
            onChange={(e) => onHourChange(Number(e.target.value))}
            className={selectClass}
            aria-label={labels.hour}
          >
            {HOURS_12.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#8696a0] mb-1">{labels.minute}</label>
          <select
            value={minute}
            onChange={(e) => onMinuteChange(Number(e.target.value))}
            className={selectClass}
            aria-label={labels.minute}
          >
            {MINUTES.map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, '0')}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#8696a0] mb-1">{labels.period}</label>
          <div className="grid grid-cols-2 gap-1 h-9">
            {[
              { value: 'AM', label: labels.am || 'AM' },
              { value: 'PM', label: labels.pm || 'PM' },
            ].map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => onPeriodChange(value)}
                className={`rounded-lg text-[11px] font-bold transition-colors ${
                  period === value
                    ? 'bg-[#1d4ed8] text-white shadow-sm'
                    : 'bg-[#f8fafc] text-[#667781] border border-[#e9edef] hover:bg-[#eff6ff] hover:text-[#1e40af]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Branded time picker — shows 12-hour display and opens a clock panel to choose hour, minute, and AM/PM.
 * Value/onChange use 24-hour HH:mm strings.
 */
export default function TimePicker({
  value,
  onChange,
  disabled = false,
  className = '',
  placeholder,
  iconVariant = 'default',
  compact = false,
  'aria-label': ariaLabel,
  id,
}) {
  const { t } = useLanguage();
  const labelId = useId();
  const rootRef = useRef(null);
  const popoverRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [anchorRect, setAnchorRect] = useState(null);

  const placeholderText = placeholder ?? t('booking.selectTime');
  const pickerLabels = {
    title: t('booking.timePickerTitle'),
    hour: t('booking.timePickerHour'),
    minute: t('booking.timePickerMinute'),
    period: t('booking.timePickerPeriod'),
    am: t('booking.timePickerAm'),
    pm: t('booking.timePickerPm'),
  };
  const periodLabels = { AM: pickerLabels.am, PM: pickerLabels.pm };

  const normalized = normalizeTimeInputValue(value);
  const parts = splitTime12(normalized);
  const [hour12, setHour12] = useState(parts.hour12);
  const [minute, setMinute] = useState(parts.minute);
  const [period, setPeriod] = useState(parts.period);

  const syncFromValue = useCallback((nextValue) => {
    const next = splitTime12(nextValue);
    setHour12(next.hour12);
    setMinute(next.minute);
    setPeriod(next.period);
  }, []);

  useEffect(() => {
    syncFromValue(value);
  }, [value, syncFromValue]);

  const emitChange = useCallback(
    (h, m, p) => {
      const next = composeTimeFrom12(h, m, p);
      if (next) onChange?.(next);
    },
    [onChange],
  );

  const updateAnchor = useCallback(() => {
    if (!triggerRef.current) return;
    setAnchorRect(triggerRef.current.getBoundingClientRect());
  }, []);

  const openPicker = useCallback(() => {
    if (disabled) return;
    syncFromValue(value);
    updateAnchor();
    setOpen(true);
  }, [disabled, syncFromValue, updateAnchor, value]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e) => {
      if (rootRef.current?.contains(e.target) || popoverRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onReposition = () => updateAnchor();

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, updateAnchor]);

  const handleHourChange = (h) => {
    setHour12(h);
    emitChange(h, minute, period);
  };

  const handleMinuteChange = (m) => {
    setMinute(m);
    emitChange(hour12, m, period);
  };

  const handlePeriodChange = (p) => {
    setPeriod(p);
    emitChange(hour12, minute, p);
  };

  const displayText = normalized ? formatTime12(normalized, periodLabels) : placeholderText;

  const embeddedIconBox = compact ? 'w-5 h-5' : 'w-6 h-6';
  const iconClass =
    iconVariant === 'embedded'
      ? `shrink-0 flex items-center justify-center rounded-md transition-colors ${embeddedIconBox} ${
          open
            ? 'bg-[#eff6ff] text-[#1d4ed8]'
            : 'bg-[#f8fafc] text-[#94a3b8] group-hover:bg-[#f1f5f9] group-hover:text-[#64748b] group-focus-visible:bg-[#eff6ff] group-focus-visible:text-[#1d4ed8]'
        }`
      : 'w-8 h-8 shrink-0 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center border border-[#bfdbfe]';
  const iconSize = iconVariant === 'embedded' ? (compact ? 12 : 14) : 15;

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={openPicker}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`group flex w-full items-center justify-between gap-2 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-0 ${className}`}
      >
        <span
          className={`min-w-0 flex-1 truncate tabular-nums text-inherit font-inherit leading-none ${
            normalized ? '' : '!text-[#94a3b8] font-medium'
          }`}
        >
          {displayText}
        </span>
        <span className={iconClass} aria-hidden>
          <Clock size={iconSize} strokeWidth={2.2} />
        </span>
      </button>

      {open && anchorRect ? (
        <TimePickerPopover
          anchorRect={anchorRect}
          popoverRef={popoverRef}
          labelledBy={labelId}
          hour12={hour12}
          minute={minute}
          period={period}
          onHourChange={handleHourChange}
          onMinuteChange={handleMinuteChange}
          onPeriodChange={handlePeriodChange}
          labels={pickerLabels}
        />
      ) : null}
    </div>
  );
}
