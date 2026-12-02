import React from 'react';

const ACCENTS = {
  brand: { icon: 'bg-blue-50 text-blue-600', ring: 'ring-blue-100' },
  blue: { icon: 'bg-blue-50 text-blue-600', ring: 'ring-blue-100' },
  violet: { icon: 'bg-violet-50 text-violet-600', ring: 'ring-violet-100' },
  sky: { icon: 'bg-sky-50 text-sky-600', ring: 'ring-sky-100' },
  danger: { icon: 'bg-rose-50 text-rose-600', ring: 'ring-rose-100' },
  teal: { icon: 'bg-teal-50 text-teal-600', ring: 'ring-teal-100' },
  amber: { icon: 'bg-amber-50 text-amber-600', ring: 'ring-amber-100' },
};

export default function AnalyticsMetricCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = 'blue',
}) {
  const style = ACCENTS[accent] || ACCENTS.blue;

  const displayValue = React.useMemo(() => {
    if (value == null || value === '') return '—';
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : '—';
    }
    const s = String(value).trim();
    if (
      s === 'NaN' ||
      s === 'NaN%' ||
      s === 'Infinity' ||
      s === '-Infinity' ||
      s === 'Infinity%' ||
      s === '-Infinity%' ||
      s === 'undefined' ||
      s === 'null'
    ) {
      return '—';
    }
    return value;
  }, [value]);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {Icon ? (
          <div className={`rounded-xl p-2 ring-1 ${style.icon} ${style.ring}`}>
            <Icon size={15} strokeWidth={2} aria-hidden />
          </div>
        ) : null}
      </div>
      <p className="mt-3 text-[22px] font-bold leading-none tabular-nums tracking-tight text-slate-900">
        {displayValue}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{hint}</p> : null}
    </div>
  );
}
