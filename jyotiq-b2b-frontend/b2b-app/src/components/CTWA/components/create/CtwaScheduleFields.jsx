import React from 'react';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { formatLocalDateTime, mergeDatetimeLocal, parseDatetimeLocal } from '../../ctwaUtils';

const dateClass =
  'w-full min-w-0 rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10';

const timeClass = dateClass;

const labelClass = 'mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]';

function ScheduleBlock({ title, accent, date, time, onDateChange, onTimeChange, minDate }) {
  return (
    <div className={`rounded-xl border bg-white p-3.5 ${accent}`}>
      <p className="mb-3 text-[11px] font-bold text-[#111b21]">{title}</p>
      <div className="space-y-3">
        <div>
          <label className={labelClass}>Date</label>
          <div className="relative">
            <Calendar
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
            />
            <input
              type="date"
              value={date}
              min={minDate}
              onChange={(e) => onDateChange(e.target.value)}
              className={`${dateClass} pr-10`}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Time</label>
          <div className="relative">
            <Clock
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => onTimeChange(e.target.value)}
              className={`${timeClass} pr-10`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CtwaScheduleFields({ startTime, endTime, onStartChange, onEndChange }) {
  const start = parseDatetimeLocal(startTime);
  const end = parseDatetimeLocal(endTime);
  const today = new Date().toISOString().slice(0, 10);

  const scheduleValid =
    startTime && endTime && new Date(endTime) > new Date(startTime);

  const updateStart = (date, time) => {
    onStartChange(mergeDatetimeLocal(date, time));
  };

  const updateEnd = (date, time) => {
    onEndChange(mergeDatetimeLocal(date, time));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        <ScheduleBlock
          title="Starts"
          accent="border-[#bfdbfe] shadow-sm shadow-[#dbeafe]/40"
          date={start.date}
          time={start.time}
          minDate={today}
          onDateChange={(d) => updateStart(d, start.time)}
          onTimeChange={(t) => updateStart(start.date, t)}
        />

        <div className="hidden items-center justify-center md:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e9edef] bg-[#f8fafc] text-[#8696a0]">
            <ArrowRight size={16} />
          </div>
        </div>

        <ScheduleBlock
          title="Ends"
          accent="border-[#e9edef]"
          date={end.date}
          time={end.time}
          minDate={start.date || today}
          onDateChange={(d) => updateEnd(d, end.time)}
          onTimeChange={(t) => updateEnd(end.date, t)}
        />
      </div>

      {scheduleValid ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#86efac] bg-gradient-to-r from-[#dcfce7] to-[#f0fdf4] px-4 py-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22c55e] text-white">
            <Clock size={14} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#15803d]">Campaign duration</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#166534]">
              <strong>{formatLocalDateTime(startTime)}</strong>
              <span className="mx-1.5 text-[#86efac]">→</span>
              <strong>{formatLocalDateTime(endTime)}</strong>
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#d1d7db] bg-[#fafbfc] px-4 py-3 text-center">
          <p className="text-[11px] text-[#8696a0]">Pick start and end date/time to see duration</p>
        </div>
      )}
    </div>
  );
}
