import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { deriveUserSeatBilling } from '../../utils/userSeatBilling.js';
import { formatServiceMoney } from '../../utils/serviceAccessDisplay.js';

/**
 * Compact billing note inside the Add User modal — price shown here only, not on submit.
 */
const UserAddBillingStrip = ({
  userQuota,
  loading = false,
  error = '',
  onRetry,
  className = '',
}) => {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  const tx = (key, vars = {}) => {
    let text = t(`users.${key}`);
    if (text === `users.${key}`) return key;
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, String(value));
    });
    return text;
  };

  const billing = useMemo(() => deriveUserSeatBilling(userQuota), [userQuota]);

  const rootClass = className || 'mb-4';

  if (loading) {
    return (
      <div className={`${rootClass} flex items-center gap-2 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3.5 py-2.5`}>
        <Loader2 size={14} className="animate-spin text-[#1d4ed8] shrink-0" />
        <span className="text-[11px] font-medium text-[#667781]">{tx('billingLoading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${rootClass} rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5`}>
        <p className="text-[11px] text-[#b91c1c]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 text-[10px] font-semibold text-[#1d4ed8] hover:underline"
          >
            {t('billing.tryAgain', 'Try again')}
          </button>
        )}
      </div>
    );
  }

  if (!billing) return null;

  const isOverage = billing.willIncurOverage;

  return (
    <div
      className={`${rootClass} rounded-xl border overflow-hidden ${
        isOverage
          ? 'border-[#bfdbfe] bg-[#eff6ff]/40'
          : 'border-[#bbf7d0] bg-[#f0fdf4]/50'
      }`}
    >
      <div className="px-3.5 py-3 flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isOverage ? 'bg-[#1d4ed8] text-white' : 'bg-[#15803d] text-white'
          }`}
        >
          {isOverage ? <TrendingUp size={16} /> : <CheckCircle2 size={16} />}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-[#111b21] leading-snug">
            {isOverage
              ? tx('billingModalMotivateTitle', { cost: billing.formattedOverage })
              : tx('billingModalFreeTitle')}
          </p>
          <p className="text-[11px] text-[#667781] mt-0.5 leading-snug">
            {isOverage
              ? tx('billingModalMotivateDesc')
              : tx('billingModalFreeDesc', { remaining: billing.freeRemaining })}
          </p>

          {isOverage && billing.breakdown.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-[#1d4ed8] hover:underline"
            >
              <ChevronDown
                size={12}
                className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
              {expanded ? tx('billingHideBreakdown') : tx('billingShowBreakdown')}
            </button>
          )}

          {expanded && isOverage && (
            <div className="mt-2 rounded-lg border border-[#dbeafe] bg-white px-2.5 py-1.5 space-y-1">
              {billing.breakdown.map((tier, index) => (
                <div
                  key={`${tier.tier_from}-${tier.tier_to}-${index}`}
                  className="flex items-center justify-between gap-2 text-[10px]"
                >
                  <span className="text-[#667781]">
                    {tier.tier_label ||
                      tx('billingTierUnits', { from: tier.tier_from, to: tier.tier_to })}
                  </span>
                  <span className="font-bold text-[#111b21]">
                    {formatServiceMoney(tier.cost, billing.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {isOverage ? (
          <div className="shrink-0 text-right pl-1">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#1d4ed8]">
              {tx('billingJustPrice')}
            </p>
            <p className="text-[20px] font-black text-[#1d4ed8] leading-none tabular-nums">
              {billing.formattedOverage}
            </p>
          </div>
        ) : (
          <div className="shrink-0 rounded-lg bg-[#dcfce7] border border-[#bbf7d0] px-2.5 py-1.5 text-center">
            <p className="text-[10px] font-black text-[#15803d]">{billing.formattedZero}</p>
            <p className="text-[8px] font-bold uppercase text-[#15803d]/80 mt-0.5">
              {tx('billingModalIncludedBadge')}
            </p>
          </div>
        )}
      </div>

      <div
        className={`px-3.5 py-2 flex items-center gap-1.5 border-t ${
          isOverage ? 'border-[#dbeafe] bg-white/60' : 'border-[#bbf7d0]/60 bg-white/60'
        }`}
      >
        <Sparkles size={10} className={isOverage ? 'text-[#1d4ed8]' : 'text-[#15803d]'} />
        <p className="text-[10px] text-[#667781] leading-snug">
          {isOverage ? tx('billingModalMotivateHint') : tx('billingModalIncludedHint')}
        </p>
      </div>
    </div>
  );
};

export default UserAddBillingStrip;
