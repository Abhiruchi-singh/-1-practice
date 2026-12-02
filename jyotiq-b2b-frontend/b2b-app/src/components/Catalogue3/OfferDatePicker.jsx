import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const PANEL_W = 280;
const PANEL_W_BIRTH = 300;
const PANEL_EST_HEIGHT = 360;
const PANEL_EST_HEIGHT_BIRTH = 400;
const VIEWPORT_PAD = 12;
const PANEL_GAP = 8;

export function parseISODate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISODateLocal(date) {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

function startOfDay(date) {
  const next = new Date(date);
  next.setHours(12, 0, 0, 0);
  return next;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
  );
}

function isDisabledDay(dayNum, viewYear, viewMonth, minDate, maxDate) {
  const cell = startOfDay(new Date(viewYear, viewMonth, dayNum));
  if (minDate && cell.getTime() < startOfDay(minDate).getTime()) return true;
  if (maxDate && cell.getTime() > startOfDay(maxDate).getTime()) return true;
  return false;
}

export default function OfferDatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  disabled = false,
  ariaLabel,
  chooseDateLabel = 'Choose a date',
  prevMonthLabel = 'Previous month',
  nextMonthLabel = 'Next month',
  dateLocale,
  panelId = 'offer-date-picker-panel',
  /** Enables year/month dropdowns and defaults the view ~25 years back — ideal for date of birth */
  birthDateMode = false,
  /** Opens the calendar panel when the picker mounts or when this becomes true */
  defaultOpen = false,
  /** Renders the calendar inline (no trigger button or floating panel) — ideal for modals */
  inline = false,
  /** Tighter spacing for inline calendars inside dialogs */
  compact = false,
  /** Hides the selected-date header strip (use when the parent shows selection) */
  hideHeader = false,
}) {
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => parseISODate(value), [value]);
  const min = useMemo(() => parseISODate(minDate), [minDate]);
  const max = useMemo(() => parseISODate(maxDate), [maxDate]);

  const defaultBirthView = useMemo(() => {
    const anchor = new Date();
    anchor.setFullYear(anchor.getFullYear() - 25);
    if (max && anchor.getTime() > max.getTime()) return max;
    if (min && anchor.getTime() < min.getTime()) return min;
    return anchor;
  }, [min, max]);

  const initialView = selectedDate || (birthDateMode ? defaultBirthView : null) || min || new Date();
  const [viewYear, setViewYear] = useState(() => initialView.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialView.getMonth());
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0 });
  const panelWidth = birthDateMode ? PANEL_W_BIRTH : PANEL_W;
  const panelEstHeight = birthDateMode ? PANEL_EST_HEIGHT_BIRTH : PANEL_EST_HEIGHT;

  useEffect(() => {
    if (inline) {
      const view = selectedDate || (birthDateMode ? defaultBirthView : null) || min || new Date();
      setViewYear(view.getFullYear());
      setViewMonth(view.getMonth());
      return;
    }
    if (defaultOpen && !disabled) {
      setOpen(true);
    }
  }, [inline, defaultOpen, disabled, selectedDate, min, birthDateMode, defaultBirthView]);

  useEffect(() => {
    if (inline || !open) return;
    const view = selectedDate || (birthDateMode ? defaultBirthView : null) || min || new Date();
    setViewYear(view.getFullYear());
    setViewMonth(view.getMonth());
  }, [open, selectedDate, min, birthDateMode, defaultBirthView]);

  const updatePanelPosition = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const panelHeight = panelRef.current?.offsetHeight || panelEstHeight;
    const left = Math.min(
      Math.max(VIEWPORT_PAD, rect.left),
      window.innerWidth - panelWidth - VIEWPORT_PAD,
    );

    const spaceBelow = window.innerHeight - VIEWPORT_PAD - rect.bottom - PANEL_GAP;
    const spaceAbove = rect.top - VIEWPORT_PAD - PANEL_GAP;
    const openBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove;

    let top = openBelow
      ? rect.bottom + PANEL_GAP
      : rect.top - PANEL_GAP - panelHeight;

    top = Math.max(VIEWPORT_PAD, top);
    top = Math.min(top, window.innerHeight - VIEWPORT_PAD - panelHeight);

    setPanelPos({ left, top });
  }, [panelEstHeight, panelWidth]);

  const yearOptions = useMemo(() => {
    const endYear = max?.getFullYear() ?? new Date().getFullYear();
    const startYear = min?.getFullYear() ?? endYear - 120;
    const years = [];
    for (let year = endYear; year >= startYear; year -= 1) years.push(year);
    return years;
  }, [min, max]);

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => ({
        value: index,
        label: new Date(2000, index, 1).toLocaleDateString(dateLocale, { month: 'long' }),
      })),
    [dateLocale],
  );

  const pickerSelectClass =
    'flex-1 min-w-0 h-8 rounded-lg border border-[#e9edef] bg-white px-2 text-[12px] font-medium text-[#111b21] outline-none focus:border-[#93c5fd] focus:ring-2 focus:ring-[#1d4ed8]/15 cursor-pointer';

  const assignPanelRef = useCallback((node) => {
    panelRef.current = node;
    if (node) updatePanelPosition();
  }, [updatePanelPosition]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    const frame = window.requestAnimationFrame(updatePanelPosition);
    window.addEventListener('scroll', updatePanelPosition, true);
    window.addEventListener('resize', updatePanelPosition);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updatePanelPosition, true);
      window.removeEventListener('resize', updatePanelPosition);
    };
  }, [open, updatePanelPosition, viewMonth, viewYear]);

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return undefined;
    const observer = new ResizeObserver(updatePanelPosition);
    observer.observe(panelRef.current);
    updatePanelPosition();
    return () => observer.disconnect();
  }, [open, updatePanelPosition]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      const el = rootRef.current;
      if (!el || el.contains(event.target)) return;
      const panel = document.getElementById(panelId);
      if (panel && panel.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [open, panelId]);

  const weekdayNarrow = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const day = new Date(2024, 0, 1 + index);
        return day.toLocaleDateString(dateLocale, { weekday: 'narrow' });
      }),
    [dateLocale],
  );

  const firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const today = new Date();

  const cells = useMemo(() => {
    const out = [];
    for (let index = 0; index < firstDay; index += 1) out.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) out.push(day);
    return out;
  }, [firstDay, daysInMonth]);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  });

  const displayLabel = selectedDate
    ? selectedDate.toLocaleDateString(dateLocale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    : placeholder;

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((year) => year - 1);
      setViewMonth(11);
    } else {
      setViewMonth((month) => month - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((year) => year + 1);
      setViewMonth(0);
    } else {
      setViewMonth((month) => month + 1);
    }
  };

  const handlePickDay = (dayNum) => {
    const picked = new Date(viewYear, viewMonth, dayNum);
    if (isDisabledDay(dayNum, viewYear, viewMonth, min, max)) return;
    onChange?.(toISODateLocal(picked));
    if (!inline) setOpen(false);
  };

  const headerPadding = compact ? 'px-3 py-2' : 'px-4 py-3';
  const bodyPadding = compact ? 'p-2.5' : 'p-4';
  const monthMargin = compact ? 'mb-2' : 'mb-3';
  const daySize = compact ? 'h-8 w-8 text-[11px]' : 'h-9 w-9 text-[12px]';

  const calendarPanel = (
    <>
      {!hideHeader ? (
        <div className={`border-b border-[#e9edef] ${headerPadding}`}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#667781]">
            {ariaLabel || placeholder}
          </p>
          <p className={`mt-0.5 font-semibold text-[#111b21] tabular-nums ${compact ? 'text-[12px]' : 'text-[13px]'}`}>
            {selectedDate
              ? selectedDate.toLocaleDateString(dateLocale, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })
              : chooseDateLabel}
          </p>
        </div>
      ) : null}

      <div className={bodyPadding}>
        {birthDateMode ? (
          <div className="mb-3 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
              Jump to year & month
            </p>
            <div className="flex gap-2">
              <select
                value={viewMonth}
                onChange={(event) => setViewMonth(Number(event.target.value))}
                className={pickerSelectClass}
                aria-label="Select month"
              >
                {monthOptions.map(({ value: monthValue, label }) => (
                  <option key={monthValue} value={monthValue}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(event) => setViewYear(Number(event.target.value))}
                className={pickerSelectClass}
                aria-label="Select year"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className={`${monthMargin} flex items-center justify-between`}>
            <span className={`font-semibold capitalize text-[#111b21] ${compact ? 'text-[11px]' : 'text-[12px]'}`}>{monthLabel}</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={prevMonth}
                disabled={disabled}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={prevMonthLabel}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                disabled={disabled}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={nextMonthLabel}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {birthDateMode ? (
          <div className="mb-3 flex items-center justify-between rounded-lg bg-[#f8fafc] px-2.5 py-2">
            <span className="text-[12px] font-semibold capitalize text-[#111b21]">{monthLabel}</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={prevMonth}
                disabled={disabled}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={prevMonthLabel}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                disabled={disabled}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={nextMonthLabel}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-1 grid grid-cols-7 text-center">
          {weekdayNarrow.map((label, index) => (
            <span
              key={index}
              className="text-[9px] font-black uppercase tracking-wide text-[#8696a0]"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {cells.map((dayNum, index) => {
            if (!dayNum) return <div key={`empty-${index}`} />;
            const cellDate = new Date(viewYear, viewMonth, dayNum);
            const isSelected = selectedDate ? isSameDay(cellDate, selectedDate) : false;
            const isToday = isSameDay(cellDate, today);
            const isDayDisabled = disabled || isDisabledDay(dayNum, viewYear, viewMonth, min, max);

            let dayClass =
              `flex ${daySize} items-center justify-center rounded-full font-medium transition-all `;
            if (isDayDisabled) {
              dayClass += 'cursor-not-allowed text-[#c5cdd3] ';
            } else if (isSelected) {
              dayClass += 'bg-[#1e40af] text-white shadow-sm ';
            } else if (isToday) {
              dayClass += 'bg-[#dbeafe] font-bold text-[#1e40af] hover:bg-[#bfdbfe] ';
            } else {
              dayClass += 'text-[#3b4a54] hover:bg-[#f0f2f5] ';
            }

            return (
              <div key={`day-${dayNum}`} className="flex flex-col items-center py-0.5">
                <button
                  type="button"
                  disabled={isDayDisabled}
                  onClick={() => handlePickDay(dayNum)}
                  className={dayClass}
                >
                  {dayNum}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  if (inline) {
    return (
      <div
        ref={rootRef}
        id={panelId}
        role="group"
        aria-label={ariaLabel || placeholder}
        className={`w-full overflow-hidden bg-white ${hideHeader ? '' : 'rounded-xl border border-[#e9edef]'}`}
      >
        {calendarPanel}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel || placeholder}
        className={[
          'flex h-10 w-full items-center justify-between rounded-xl border bg-white px-3.5 text-left text-[13px] transition-[border,box-shadow]',
          disabled ? 'cursor-not-allowed border-slate-200 text-slate-400' : 'border-slate-200 text-slate-900 hover:border-[#93c5fd]',
          selectedDate ? 'font-medium' : 'text-slate-400',
          open ? 'border-[#93c5fd] ring-2 ring-[#1d4ed8]/20' : '',
        ].join(' ')}
      >
        <span className="min-w-0 truncate tabular-nums">{displayLabel}</span>
        <Calendar size={15} className="shrink-0 text-[#1d4ed8]" aria-hidden />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={assignPanelRef}
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel || placeholder}
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                style={{
                  position: 'fixed',
                  left: panelPos.left,
                  top: panelPos.top,
                  width: panelWidth,
                  maxHeight: `calc(100vh - ${VIEWPORT_PAD * 2}px)`,
                }}
                className="z-[1500] overflow-y-auto rounded-xl border border-[#e9edef] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
              >
                {calendarPanel}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
