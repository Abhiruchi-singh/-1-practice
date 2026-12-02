import React from 'react';
import { ResponsiveContainer } from 'recharts';
import { ACCENT_STYLES, CARD_SHELL, CHART_HEIGHT } from './chartTheme.js';
import { formatAsOfTimestamp } from '../utils/analyticsNormalize.js';

/**
 * Premium chart container — accent stripe, clear hierarchy, soft plot area.
 */
export default function ChartCard({
  title,
  subtitle,
  asOf,
  language = 'en',
  accent = 'blue',
  height = CHART_HEIGHT,
  className = '',
  children,
}) {
  const gradient = ACCENT_STYLES[accent] || ACCENT_STYLES.blue;

  return (
    <div className={`${CARD_SHELL} ${className}`.trim()}>
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div
            className={`mt-1 h-9 w-1 shrink-0 rounded-full bg-gradient-to-b ${gradient}`}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-semibold leading-snug text-slate-900">{title}</h3>
            {subtitle ? (
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {asOf ? (
          <span className="shrink-0 rounded-md bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500 border border-slate-200/60 self-start mt-0.5">
            {formatAsOfTimestamp(asOf, language)}
          </span>
        ) : null}
      </div>
      <div
        className="relative px-2 pb-5 pt-3"
        style={{ height: height + 20 }}
      >
        <div
          className="pointer-events-none absolute inset-x-4 bottom-5 top-3 rounded-xl bg-gradient-to-b from-slate-50/80 to-transparent"
          aria-hidden
        />
        <ResponsiveContainer width="100%" height={height}>
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
