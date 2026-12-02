import React from 'react';
import { CARD_SHELL } from '../charts/chartTheme.js';

/** Polished data table wrapper for analytics lists. */
export default function AnalyticsDataTable({ title, subtitle, toolbar, children }) {
  return (
    <div className={CARD_SHELL}>
      {(title || subtitle || toolbar) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            {title ? <h3 className="text-[14px] font-semibold text-slate-900">{title}</h3> : null}
            {subtitle ? <p className="mt-0.5 text-[12px] text-slate-500">{subtitle}</p> : null}
          </div>
          {toolbar ? <div className="flex items-center gap-2">{toolbar}</div> : null}
        </div>
      )}
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export const TABLE_HEAD =
  'border-b border-slate-100 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500';

export const TABLE_ROW = 'border-b border-slate-50 transition-colors hover:bg-slate-50/60';

export const TABLE_CELL = 'px-4 py-3.5 text-[12px] text-slate-600';

export const TABLE_CELL_NUM = `${TABLE_CELL} text-right tabular-nums font-medium text-slate-800`;
