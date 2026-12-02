import React from 'react';
import { ArrowRight, ArrowUpCircle } from 'lucide-react';
import { Button, Card } from '../ui';

/**
 * Shown when the tenant has no active subscription — prompts user to pick a plan on Upgrade tab.
 */
const BillingChoosePlanCard = ({ bt, onViewPlans }) => (
  <Card padding="lg" className="max-w-lg mx-auto text-center border-[#e9edef] shadow-sm">
    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#1d4ed8]">
      <ArrowUpCircle size={28} strokeWidth={2} />
    </div>
    <span className="mb-3 inline-flex items-center rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1d4ed8]">
      {bt('noSubscriptionBadge', 'Get started')}
    </span>
    <h2 className="text-[16px] font-bold text-[#111b21] mb-2">
      {bt('noSubscriptionTitle', 'Choose a plan to get started')}
    </h2>
    <p className="text-[13px] text-[#667781] leading-relaxed mb-6">
      {bt(
        'noSubscriptionDesc',
        'Your business profile is set up. Select a subscription plan to unlock billing, usage, and platform features.',
      )}
    </p>
    <Button variant="primary" size="md" onClick={onViewPlans}>
      {bt('noSubscriptionCta', 'View plans & subscribe')}
      <ArrowRight size={16} />
    </Button>
  </Card>
);

export default BillingChoosePlanCard;
