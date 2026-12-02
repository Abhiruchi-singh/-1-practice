import React from 'react';
import { TOOLTIP_STYLE } from './chartTheme.js';

export default function AnalyticsTooltip({
  active,
  payload,
  label,
  valueFormatter = (v) => v?.toLocaleString?.() ?? v,
  labelFormatter,
}) {
  if (!active || !payload?.length) return null;

  const displayLabel = labelFormatter ? labelFormatter(label) : label;

  return (
    <div style={TOOLTIP_STYLE} className="min-w-[140px]">
      {displayLabel ? (
        <p className="mb-2 border-b border-slate-100 pb-2 text-[11px] font-semibold text-slate-800">
          {displayLabel}
        </p>
      ) : null}
      <ul className="space-y-1.5">
        {payload.map((entry) => (
          <li
            key={entry.dataKey ?? entry.name}
            className="flex items-center justify-between gap-4 text-[11px]"
          >
            <span className="flex items-center gap-2 text-slate-500">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color || entry.fill }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {valueFormatter(entry.value, entry)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
