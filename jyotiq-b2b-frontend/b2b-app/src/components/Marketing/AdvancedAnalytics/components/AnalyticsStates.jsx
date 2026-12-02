import React from 'react';
import { AlertCircle, BarChart3, Inbox, RefreshCw } from 'lucide-react';
import { Button, SpinnerPage } from '../../../ui';
import { CARD_SHELL } from '../charts/chartTheme.js';

export function AnalyticsLoading({ label = 'Loading analytics…' }) {
  return (
    <div className={`${CARD_SHELL} flex min-h-[280px] items-center justify-center p-8`}>
      <SpinnerPage label={label} />
    </div>
  );
}

export function AnalyticsError({
  message,
  onRetry,
  retryLabel = 'Retry',
  title = 'Unable to load analytics',
}) {
  return (
    <div className={`${CARD_SHELL} mx-auto max-w-md p-8 text-center`}>
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
        <AlertCircle size={24} />
      </div>
      <p className="text-[15px] font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{message}</p>
      {onRetry ? (
        <Button variant="primary" size="sm" className="mt-5" onClick={onRetry}>
          <RefreshCw size={14} className="mr-1.5 inline" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function AnalyticsEmpty({ message }) {
  return (
    <div className={`${CARD_SHELL} flex flex-col items-center justify-center p-10 text-center`}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Inbox size={20} />
      </div>
      <p className="max-w-sm text-[13px] leading-relaxed text-slate-500">{message}</p>
    </div>
  );
}

export function AnalyticsChartEmpty({ message }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
      <BarChart3 size={28} className="text-slate-300" />
      <p className="text-[12px] text-slate-400">{message}</p>
    </div>
  );
}
