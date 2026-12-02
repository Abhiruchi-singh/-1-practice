import React from 'react';
import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { formatMoney } from '../../utils/billingDisplay.js';

const THEME_STYLES = {
  catalog: {
    totalBg: 'bg-blue-50 border-blue-100',
    totalText: 'text-blue-700',
    shimmer: 'bg-blue-50',
  },
  email: {
    totalBg: 'bg-violet-50 border-violet-100',
    totalText: 'text-violet-700',
    shimmer: 'bg-violet-50',
  },
  analytics: {
    totalBg: 'bg-teal-50 border-teal-100',
    totalText: 'text-teal-700',
    shimmer: 'bg-teal-50',
  },
  footer: {
    totalBg: 'bg-blue-50 border-blue-100',
    totalText: 'text-blue-700',
    shimmer: 'bg-blue-50',
  },
  watermark: {
    totalBg: 'bg-amber-50 border-amber-100',
    totalText: 'text-amber-800',
    shimmer: 'bg-amber-50',
  },
  language: {
    totalBg: 'bg-blue-50 border-blue-100',
    totalText: 'text-blue-700',
    shimmer: 'bg-blue-50',
  },
  sms: {
    totalBg: 'bg-blue-50 border-blue-100',
    totalText: 'text-blue-700',
    shimmer: 'bg-blue-50',
  },
};

const LineRow = ({ label, value, bold = false }) => (
  <div className="flex items-center justify-between gap-3 text-[12px]">
    <span className={bold ? 'font-semibold text-slate-700' : 'text-slate-500'}>{label}</span>
    <span className={`tabular-nums shrink-0 ${bold ? 'font-bold text-slate-800' : 'font-medium text-slate-600'}`}>
      {value}
    </span>
  </div>
);

const ModulePricingBreakdown = ({
  pricing,
  loading,
  error,
  onRetry,
  theme = 'catalog',
  embedded = false,
}) => {
  const { t } = useLanguage();
  const styles = THEME_STYLES[theme] ?? THEME_STYLES.catalog;
  const pt = (key, fallback) => t(`layout.modulePricing.${key}`, fallback);

  return (
    <div className={embedded ? 'mb-4' : 'mx-6 mb-5'}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">
        {pt('title', 'Purchase summary')}
      </p>

      <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
        {loading ? (
          <div className="px-4 py-5 space-y-2.5 animate-pulse">
            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 mb-1">
              <Loader2 size={13} className="animate-spin" />
              {pt('loading', 'Loading pricing…')}
            </div>
            <div className={`h-3.5 rounded-md ${styles.shimmer}`} />
            <div className={`h-3.5 w-3/4 rounded-md ${styles.shimmer}`} />
            <div className={`h-10 rounded-lg mt-1 ${styles.shimmer}`} />
          </div>
        ) : error ? (
          <div className="px-4 py-4 text-center">
            <p className="text-[11px] text-red-600 leading-relaxed">{error}</p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700"
              >
                <RefreshCw size={11} />
                {pt('retry', 'Try again')}
              </button>
            ) : null}
          </div>
        ) : pricing ? (
          <>
            <div className="px-4 py-3 space-y-2 border-b border-slate-100">
              <LineRow
                label={pricing.featureName ?? pricing.moduleName}
                value={formatMoney(pricing.baseAmount, pricing.currencyCode)}
                bold
              />
              <LineRow
                label={`${pricing.taxName || pt('taxLabel', 'Tax')}${
                  pricing.taxPercentage
                    ? ` (${Number.parseFloat(pricing.taxPercentage)}%)`
                    : ''
                }`}
                value={formatMoney(pricing.taxAmount, pricing.currencyCode)}
              />
            </div>

            <div
              className={`flex items-center justify-between gap-3 px-4 py-3 border-t ${styles.totalBg}`}
            >
              <span className={`text-[11px] font-bold uppercase tracking-wide ${styles.totalText}`}>
                {pt('total', 'Total payable')}
              </span>
              <span className={`text-lg font-bold tabular-nums ${styles.totalText}`}>
                {formatMoney(pricing.totalAmount, pricing.currencyCode)}
              </span>
            </div>
          </>
        ) : null}
      </div>

      {!loading && !error && pricing ? (
        <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-slate-400">
          <ShieldCheck size={10} strokeWidth={2.2} />
          {pt('oneTime', 'One-time add-on · Instant access after payment')}
        </p>
      ) : null}
    </div>
  );
};

export default ModulePricingBreakdown;
