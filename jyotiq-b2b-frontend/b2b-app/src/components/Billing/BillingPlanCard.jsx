import React from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  ArrowUpCircle,
  Sparkles,
  Crown,
} from 'lucide-react';
import { Button } from '../ui';
import BillingTaxPricingPanel from './BillingTaxPricingPanel.jsx';
import { upgradeTheme } from './billingUpgradeTheme.js';

const BillingPlanCard = ({
  plan,
  planFeatures = [],
  hasLowerTier = false,
  previousPlanName,
  billingCycle,
  processing,
  disabled,
  onSelect,
  actionLabel,
  currentPlanLabel,
  bestValueLabel,
  featuresLabel,
  planPriceLabel,
  yearlySaveLabel,
  alternateCycleLabel,
  variant = 'standard',
}) => {
  const isFeatured = variant === 'featured';
  const isCurrent = variant === 'current';
  const isMuted = variant === 'muted';
  const isCycleSwitch = variant === 'cycleSwitch';
  const maxFeatures = isFeatured ? 5 : isCurrent ? 3 : isMuted ? 0 : isCycleSwitch ? 4 : 3;
  const visibleFeatures = planFeatures.slice(0, maxFeatures);

  if (isMuted) {
    return (
      <article className={upgradeTheme.mutedCard}>
        <p className="text-[13px] font-semibold text-[#8696a0]">{plan.name}</p>
        <p className="mt-1 text-[18px] font-bold tabular-nums text-[#c5cdd3]">
          {plan.displayTotal ?? plan.price}
        </p>
        <p className="mt-auto pt-3 text-center text-[10px] font-medium text-[#8696a0]">
          {actionLabel}
        </p>
      </article>
    );
  }

  if (isFeatured) {
    return (
      <article className={upgradeTheme.featuredCard}>
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2">
          <span className="inline-flex items-center gap-1 rounded-b-lg bg-[#1d4ed8] px-3 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
            <Crown size={10} />
            {bestValueLabel}
          </span>
        </div>

        <div className="relative flex flex-1 flex-col p-4 pt-6 sm:p-5">
          <h3 className="text-[17px] font-bold text-[#111b21]">{plan.name}</h3>
          <p className="mt-1 text-[12px] leading-relaxed text-[#667781]">{plan.description}</p>

          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[28px] font-black tabular-nums tracking-tight text-[#1d4ed8]">
              {plan.displayTotal ?? plan.price}
            </span>
            <span className="text-[12px] font-semibold text-[#8696a0]">{plan.period}</span>
          </div>

          {billingCycle === 'YEARLY' ? (
            <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <Sparkles size={11} />
              {yearlySaveLabel} applied
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-[#8696a0]">GST included</p>
          )}

          {plan.taxPricing ? (
            <BillingTaxPricingPanel
              pricing={plan.taxPricing}
              originalPriceLabel={planPriceLabel}
              className="mt-3"
              collapsible
              tone="brand"
            />
          ) : null}

          {visibleFeatures.length > 0 ? (
            <ul className="mt-3 flex-1 space-y-2">
              {hasLowerTier ? (
                <li className="text-[10px] font-bold uppercase tracking-wide text-[#1e40af]">
                  Everything in {previousPlanName}, plus
                </li>
              ) : null}
              {visibleFeatures.map((feature, i) => (
                <li key={i} className="flex items-start gap-2 text-[12px] text-[#3b4a54]">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
                    <Check size={10} strokeWidth={3} />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          ) : null}

          <Button
            variant="primary"
            size="md"
            className="mt-4 w-full shadow-sm"
            disabled={disabled || processing}
            onClick={() => onSelect(plan)}
          >
            {processing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <>
                <ArrowUpCircle size={14} />
                {actionLabel}
              </>
            )}
          </Button>
        </div>
      </article>
    );
  }

  const shellClass = isCurrent
    ? upgradeTheme.currentCard
    : isCycleSwitch
      ? upgradeTheme.cycleSwitchCard
      : upgradeTheme.standardCard;

  return (
    <article className={shellClass}>
      {isCurrent ? (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
          <CheckCircle2 size={10} />
          {currentPlanLabel}
        </span>
      ) : isCycleSwitch ? (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#1e40af]">
          {alternateCycleLabel}
        </span>
      ) : null}

      <h3
        className={`pr-14 text-[15px] font-bold ${
          isCurrent ? 'text-emerald-900' : 'text-[#111b21]'
        }`}
      >
        {plan.name}
      </h3>

      <div className="mt-2 flex items-baseline gap-1">
        <span
          className={`text-[24px] font-bold tabular-nums ${
            isCurrent ? 'text-emerald-700' : 'text-[#111b21]'
          }`}
        >
          {plan.displayTotal ?? plan.price}
        </span>
        <span className="text-[11px] font-medium text-[#8696a0]">{plan.period}</span>
      </div>

      {!isCycleSwitch ? (
        <p className="mt-0.5 text-[10px] text-[#8696a0]">GST included</p>
      ) : (
        <p className="mt-1 text-[10px] font-medium text-[#1d4ed8]">
          Same plan · {billingCycle === 'YEARLY' ? 'annual' : 'monthly'} billing
        </p>
      )}

      {plan.taxPricing ? (
        <BillingTaxPricingPanel
          pricing={plan.taxPricing}
          originalPriceLabel={planPriceLabel}
          className="mt-3"
          collapsible
        />
      ) : null}

      {visibleFeatures.length > 0 ? (
        <ul className="mt-3 flex-1 space-y-1.5">
          {hasLowerTier ? (
            <li className="text-[10px] font-bold uppercase tracking-wide text-[#1e40af]">
              {featuresLabel} {previousPlanName}, +
            </li>
          ) : null}
          {visibleFeatures.map((feature, i) => (
            <li key={i} className="flex items-start gap-2 text-[11px] text-[#3b4a54]">
              <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[#1e40af]">
                <Check size={9} strokeWidth={3} />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      ) : null}

      <Button
        variant={isCurrent ? 'secondary' : 'primary'}
        size="sm"
        className="mt-4 w-full"
        disabled={disabled || processing}
        onClick={() => onSelect(plan)}
      >
        {processing ? (
          <Loader2 size={14} className="animate-spin" />
        ) : isCurrent ? (
          <>
            <CheckCircle2 size={14} />
            {actionLabel}
          </>
        ) : (
          <>
            <ArrowUpCircle size={14} />
            {actionLabel}
          </>
        )}
      </Button>
    </article>
  );
};

export default BillingPlanCard;
