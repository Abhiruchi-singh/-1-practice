import { useMemo, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from 'lucide-react';

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// 12-hour options (9 AM – 9 PM) stored as 24h value + display label.
const HOUR_OPTIONS = [
  { h: 9, label: '9 AM' },
  { h: 10, label: '10 AM' },
  { h: 11, label: '11 AM' },
  { h: 12, label: '12 PM' },
  { h: 13, label: '1 PM' },
  { h: 14, label: '2 PM' },
  { h: 15, label: '3 PM' },
  { h: 16, label: '4 PM' },
  { h: 17, label: '5 PM' },
  { h: 18, label: '6 PM' },
  { h: 19, label: '7 PM' },
  { h: 20, label: '8 PM' },
  { h: 21, label: '9 PM' },
];

const MINUTE_OPTIONS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function pad(n) {
  return String(n).padStart(2, '0');
}

function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  // Leading blanks from previous month for alignment.
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  return cells;
}

function formatPreview(dateStr, hour, minute) {
  if (!dateStr || hour == null) return '';
  const d = new Date(`${dateStr}T${pad(hour)}:${pad(minute ?? 0)}`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ChevronSelect({ value, onChange, children, ariaLabel }) {
  return (
    <div className="relative">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        className="h-11 w-full cursor-pointer appearance-none rounded-xl border-2 border-[#e2e8f0] bg-white pl-3.5 pr-9 text-[14px] font-semibold text-[#0f172a] outline-none transition-all duration-200 shadow-sm focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md"
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b]"
      />
    </div>
  );
}

/**
 * Custom calendar + time picker for scheduling AI calls.
 *
 * @param {{
 *   date: string,            // "YYYY-MM-DD"
 *   time: string,            // "HH:mm"
 *   onChange: (patch: { scheduleDate?: string, scheduleTime?: string }) => void,
 * }} props
 */
export default function ScheduleDateTimePicker({ date, time, onChange }) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const initial = date ? new Date(`${date}T00:00`) : today;
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const selectedDate = date ? new Date(`${date}T00:00`) : null;
  const selectedHour = time ? Number(time.split(':')[0]) : null;
  const selectedMinute = time ? Number(time.split(':')[1]) : 0;

  const cells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const canGoPrev = (() => {
    // Don't allow navigating to months before the current month.
    const firstOfView = new Date(viewYear, viewMonth, 1);
    return firstOfView > today;
  })();

  const handlePickDay = (d) => {
    if (!d) return;
    if (startOfDay(d) < today) return;
    onChange({ scheduleDate: toISODate(d) });
  };

  const handleHourChange = (e) => {
    const h = Number(e.target.value);
    onChange({ scheduleTime: `${pad(h)}:${pad(selectedMinute ?? 0)}` });
  };

  const handleMinuteChange = (e) => {
    const m = Number(e.target.value);
    const hour = selectedHour != null ? pad(selectedHour) : '09';
    onChange({ scheduleTime: `${hour}:${pad(m)}` });
  };

  const clearSelection = () => {
    onChange({ scheduleDate: '', scheduleTime: '' });
  };

  const preview = formatPreview(date, selectedHour, selectedMinute);

  return (
    <div className="mt-4 overflow-hidden rounded-xl border-2 border-[#e2e8f0] bg-white shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto]">
        {/* Calendar */}
        <div className="border-b border-[#e2e8f0] p-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              disabled={!canGoPrev}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] transition-colors hover:bg-[#f8fafc] hover:text-[#0f172a] disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <p className="text-[13px] font-bold text-[#0f172a]">
              {MONTH_LABELS[viewMonth]} {viewYear}
            </p>
            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] transition-colors hover:bg-[#f8fafc] hover:text-[#0f172a]"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAY_LABELS.map((w) => (
              <div
                key={w}
                className="py-1 text-center text-[10px] font-bold uppercase tracking-wide text-[#94a3b8]"
              >
                {w}
              </div>
            ))}
            {cells.map((d, idx) => {
              if (!d) {
                return <div key={`blank-${idx}`} />;
              }
              const isPast = startOfDay(d) < today;
              const isToday = isSameDay(d, today);
              const isSelected = selectedDate && isSameDay(d, selectedDate);
              return (
                <button
                  key={toISODate(d)}
                  type="button"
                  onClick={() => handlePickDay(d)}
                  disabled={isPast}
                  className={`relative flex h-9 items-center justify-center rounded-lg text-[13px] font-semibold transition-all ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#6366f1] to-[#0076c0] text-white shadow-md shadow-[#6366f1]/20'
                      : isPast
                        ? 'cursor-not-allowed text-[#cbd5e1]'
                        : isToday
                          ? 'border-2 border-[#6366f1] text-[#6366f1] hover:bg-[#eff6ff]'
                          : 'text-[#0f172a] hover:bg-[#f1f5f9]'
                  }`}
                  aria-label={d.toDateString()}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time picker — clean dropdowns, no slot grid */}
        <div className="p-4 lg:w-[220px]">
          <div className="mb-3 flex items-center gap-2">
            <Clock size={14} className="text-[#6366f1]" />
            <p className="text-[13px] font-bold text-[#0f172a]">Time</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Hour
              </label>
              <ChevronSelect
                ariaLabel="Select hour"
                value={selectedHour ?? ''}
                onChange={handleHourChange}
              >
                <option value="" disabled>
                  Select hour
                </option>
                {HOUR_OPTIONS.map((opt) => (
                  <option key={opt.h} value={opt.h}>
                    {opt.label}
                  </option>
                ))}
              </ChevronSelect>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Minutes
              </label>
              <ChevronSelect
                ariaLabel="Select minutes"
                value={selectedMinute ?? 0}
                onChange={handleMinuteChange}
              >
                {MINUTE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {pad(m)}
                  </option>
                ))}
              </ChevronSelect>
            </div>
          </div>
        </div>
      </div>

      {/* Summary footer */}
      <div className="flex items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarClock size={15} className="shrink-0 text-[#6366f1]" />
          {preview ? (
            <p className="truncate text-[12px] font-semibold text-[#1d4ed8]">
              Dialing at {preview}
            </p>
          ) : (
            <p className="text-[12px] text-[#94a3b8]">
              Pick a date and time
            </p>
          )}
        </div>
        {(date || time) ? (
          <button
            type="button"
            onClick={clearSelection}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#64748b] transition-colors hover:bg-white hover:text-[#0f172a]"
          >
            <X size={12} />
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
