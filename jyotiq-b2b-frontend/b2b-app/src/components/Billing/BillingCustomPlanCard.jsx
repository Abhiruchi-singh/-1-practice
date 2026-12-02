import React from 'react';
import { ArrowRight, Building2, Check } from 'lucide-react';
import { Button } from '../ui';
import { upgradeTheme } from './billingUpgradeTheme.js';

export const CUSTOM_PLAN_FEATURE_KEYS = [
  'enterpriseFeatAgents',
  'enterpriseFeatFramework',
  'enterpriseFeatMarketing',
  'enterpriseFeatManager',
  'enterpriseFeatWhitelabel',
  'enterpriseFeatApi',
];

/** @deprecated Prefer CUSTOM_PLAN_FEATURE_KEYS + billingText */
export const CUSTOM_PLAN_FEATURES = [
  'Unlimited AI Agents',
  'Complete Framework Library',
  'Full Marketing Suite',
  'Dedicated Account Manager',
  'Whitelabel Options',
  'API Integration',
];

const BillingCustomPlanCard = ({
  title,
  description,
  priceLabel,
  priceHint,
  badgeLabel,
  features,
  ctaLabel,
  onContactClick,
}) => {
  const featureList = features?.length ? features : CUSTOM_PLAN_FEATURES;
  return (
    <article className={upgradeTheme.customPlanCard}>
      <div className={`${upgradeTheme.customPlanAccent} bg-gradient-to-r from-slate-400 to-slate-600`} />

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className={upgradeTheme.customPlanIcon}>
            <Building2 size={16} className="text-slate-600" />
          </div>
          <span className={upgradeTheme.customPlanBadge}>{badgeLabel}</span>
        </div>

        <h3 className="text-[15px] font-bold text-[#111b21]">{title}</h3>
        <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">{description}</p>

        <div className="mt-3">
          <p className="text-[24px] font-bold tracking-tight text-[#111b21]">{priceLabel}</p>
          <p className="mt-0.5 text-[10px] text-[#8696a0]">{priceHint}</p>
        </div>

        <ul className="mt-4 flex-1 space-y-1.5">
          {featureList.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-[11px] text-[#3b4a54]">
              <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#f0f2f5] text-[#667781]">
                <Check size={9} strokeWidth={3} />
              </span>
              {feature}
            </li>
          ))}
        </ul>

        <Button
          variant="secondary"
          size="sm"
          className="mt-4 w-full border-[#e9edef] bg-white hover:border-slate-400 hover:bg-slate-50"
          onClick={onContactClick}
        >
          {ctaLabel}
          <ArrowRight size={14} />
        </Button>
      </div>
    </article>
  );
};

export default BillingCustomPlanCard;
