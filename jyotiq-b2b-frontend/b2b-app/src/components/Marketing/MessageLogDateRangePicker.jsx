import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function parseISODate(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date();
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toISODateLocal(d) {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

const PANEL_W = 280;

/**
 * Visual grid aligned with {@link BookingCalendar}'s mini calendar (month nav + day cells).
 * Uses a popover instead of native `type="date"` so picking is always calendar-based.
 */
export default function MessageLogDateRangePicker({
  from,
  to,
  onRangeChange,
  dateLocale,
  ariaLabel,
  labelTabFrom,
  labelTabTo,
  labelPrevMonth,
  labelNextMonth,
  /** 'soft' — lighter typography for dashboard header; default unchanged for message logs */
  variant = 'default',
}) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState('from');
  const [viewYear, setViewYear] = useState(() => parseISODate(from).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parseISODate(from).getMonth());
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0 });
  const rootRef = useRef(null);

  const fromDate = useMemo(() => parseISODate(from), [from]);
  const toDate = useMemo(() => parseISODate(to), [to]);

  useEffect(() => {
    const d = activeField === 'from' ? fromDate : toDate;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }, [activeField, fromDate, toDate, open]);

  const updatePanelPosition = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(12, r.right - PANEL_W), window.innerWidth - PANEL_W - 12);
    const top = Math.min(r.bottom + 8, window.innerHeight - 8 - 300);
    setPanelPos({ left, top: Math.max(12, top) });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    window.addEventListener('scroll', updatePanelPosition, true);
    window.addEventListener('resize', updatePanelPosition);
    return () => {
      window.removeEventListener('scroll', updatePanelPosition, true);
      window.removeEventListener('resize', updatePanelPosition);
    };
  }, [open, updatePanelPosition]);

  const rangeButtonLabel = useMemo(() => {
    if (fromDate.getTime() === toDate.getTime()) {
      return fromDate.toLocaleDateString(dateLocale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    const sameYear = fromDate.getFullYear() === toDate.getFullYear();
    const left = fromDate.toLocaleDateString(dateLocale, {
      month: 'short',
      day: 'numeric',
      ...(sameYear ? {} : { year: 'numeric' }),
    });
    const right = toDate.toLocaleDateString(dateLocale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${left} – ${right}`;
  }, [fromDate, toDate, dateLocale]);

  const weekdayNarrow = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(2024, 0, 1 + i);
        return d.toLocaleDateString(dateLocale, { weekday: 'narrow' });
      }),
    [dateLocale]
  );

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      const el = rootRef.current;
      if (!el || el.contains(e.target)) return;
      const panel = document.getElementById('message-log-date-range-panel');
      if (panel && panel.contains(e.target)) return;
      close();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [open, close]);

  const firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const today = new Date();

  const cells = useMemo(() => {
    const out = [];
    for (let i = 0; i < firstDay; i += 1) out.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) out.push(d);
    return out;
  }, [firstDay, daysInMonth]);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  });

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  const cellInRange = (dayNum) => {
    const cell = new Date(viewYear, viewMonth, dayNum);
    cell.setHours(12, 0, 0, 0);
    const a = new Date(fromDate);
    a.setHours(12, 0, 0, 0);
    const b = new Date(toDate);
    b.setHours(12, 0, 0, 0);
    const lo = Math.min(a.getTime(), b.getTime());
    const hi = Math.max(a.getTime(), b.getTime());
    const t = cell.getTime();
    return t >= lo && t <= hi;
  };

  const handlePickDay = (dayNum) => {
    const picked = new Date(viewYear, viewMonth, dayNum);
    const iso = toISODateLocal(picked);
    if (activeField === 'from') {
      let nextTo = to;
      if (iso > to) nextTo = iso;
      onRangeChange({ from: iso, to: nextTo });
      setActiveField('to');
    } else {
      let nextFrom = from;
      if (iso < from) nextFrom = iso;
      onRangeChange({ from: nextFrom, to: iso });
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setActiveField('from');
        }}
        className={
          variant === 'soft'
            ? 'inline-flex h-8 max-w-[min(100vw-8rem,20rem)] items-center gap-2 rounded-full border border-[#e9edef]/80 bg-white/60 px-3 text-left text-[12px] font-normal text-[#54656f] transition-colors hover:bg-white hover:text-[#3b4a54] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe]'
            : 'inline-flex h-9 max-w-[min(100vw-8rem,20rem)] items-center gap-2 rounded-full border border-[#e9edef] bg-[rgba(11,20,26,0.06)] px-3 text-left text-[12px] font-semibold text-[#3b4a54] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition-colors hover:bg-[rgba(11,20,26,0.09)] focus:outline-none focus-visible:shadow-[0_0_0_2px_#1d4ed8]'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        title={ariaLabel}
      >
        <span
          className={
            variant === 'soft'
              ? 'flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[#64748b]'
              : 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[#1e40af]'
          }
        >
          <Calendar size={variant === 'soft' ? 12 : 13} strokeWidth={2} aria-hidden />
        </span>
        <span className="min-w-0 truncate tabular-nums">{rangeButtonLabel}</span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                id="message-log-date-range-panel"
                key="message-log-date-range-panel"
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel}
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                style={{
                  position: 'fixed',
                  left: panelPos.left,
                  top: panelPos.top,
                  width: PANEL_W,
                }}
                className="z-[1200] rounded-xl border border-[#e9edef] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
              >
                <div className="border-b border-[#e9edef] p-3">
                  <div className="flex gap-1 rounded-lg bg-[#f0f2f5] p-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveField('from')}
                      className={`flex-1 rounded-md py-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors ${
                        activeField === 'from'
                          ? 'bg-white text-[#1e40af] shadow-sm'
                          : 'text-[#667781] hover:text-[#111b21]'
                      }`}
                    >
                      {labelTabFrom}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveField('to')}
                      className={`flex-1 rounded-md py-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors ${
                        activeField === 'to'
                          ? 'bg-white text-[#1e40af] shadow-sm'
                          : 'text-[#667781] hover:text-[#111b21]'
                      }`}
                    >
                      {labelTabTo}
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[12px] font-semibold capitalize text-[#111b21]">
                      {monthLabel}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={prevMonth}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af]"
                        title={labelPrevMonth}
                        aria-label={labelPrevMonth}
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={nextMonth}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#8696a0] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af]"
                        title={labelNextMonth}
                        aria-label={labelNextMonth}
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="mb-1 grid grid-cols-7 text-center">
                    {weekdayNarrow.map((d, i) => (
                      <span
                        key={i}
                        className="text-[9px] font-black uppercase tracking-wide text-[#8696a0]"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-y-0.5">
                    {cells.map((date, i) => {
                      if (!date) return <div key={`e-${i}`} />;
                      const isFromSel =
                        date === fromDate.getDate() &&
                        viewMonth === fromDate.getMonth() &&
                        viewYear === fromDate.getFullYear();
                      const isToSel =
                        date === toDate.getDate() &&
                        viewMonth === toDate.getMonth() &&
                        viewYear === toDate.getFullYear();
                      const isToday =
                        date === today.getDate() &&
                        viewMonth === today.getMonth() &&
                        viewYear === today.getFullYear();
                      const inRange = cellInRange(date);
                      const isEnd = isFromSel || isToSel;
                      const isFocus =
                        activeField === 'from'
                          ? isFromSel
                          : activeField === 'to'
                            ? isToSel
                            : false;

                      let dayClass =
                        'flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-medium transition-all ';
                      if (isFocus) {
                        dayClass += 'bg-[#1e40af] text-white shadow-sm ';
                      } else if (isEnd) {
                        dayClass += 'bg-[#bfdbfe] text-[#1e3a8a] ring-1 ring-[#93c5fd] ';
                      } else if (inRange) {
                        dayClass += 'bg-[#eff6ff] text-[#1e40af] ';
                      } else if (isToday) {
                        dayClass += 'bg-[#dbeafe] font-bold text-[#1e40af] ';
                      } else {
                        dayClass += 'text-[#3b4a54] hover:bg-[#f0f2f5] ';
                      }

                      return (
                        <div key={i} className="flex flex-col items-center py-0.5">
                          <button type="button" onClick={() => handlePickDay(date)} className={dayClass}>
                            {date}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
