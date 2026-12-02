import React, { useMemo, useState } from 'react';
import { Package, Sparkles, Zap, Loader2, Briefcase } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { Button, Skeleton } from '../ui';
import { formatBillingCycle } from '../../utils/billingDisplay.js';
import BillingAddonModuleCard from './BillingAddonModuleCard.jsx';
import BillingCustomPlanCard, { CUSTOM_PLAN_FEATURE_KEYS } from './BillingCustomPlanCard.jsx';
import BillingPlanCard from './BillingPlanCard.jsx';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import BillingCycleToggle from './BillingCycleToggle.jsx';
import ContactSalesModal from './ContactSalesModal.jsx';
import { upgradeTheme } from './billingUpgradeTheme.js';

const BillingUpgradeSection = ({ catalog }) => {
  const { t } = useLanguage();
  const [contactSalesOpen, setContactSalesOpen] = useState(false);
  const {
    loading,
    error,
    checkoutError,
    billingCycle,
    toggleBillingCycle,
    processedPlans,
    availableModules,
    activeSubscription,
    currentPlanSummary,
    processingPlanId,
    processingModuleId,
    handleBuyPlan,
    handleBuyModule,
  } = catalog;

  const yearlySaveLabel = t('billing.yearlySaveBadge');

  const billingText = (key, fallback, replacements = {}) => {
    let text = t(`billing.${key}`);
    if (!text || text === `billing.${key}`) text = fallback;
    Object.entries(replacements).forEach(([token, value]) => {
      text = text.replace(`{${token}}`, String(value));
    });
    return text;
  };

  const activeSubscriptionCycle = currentPlanSummary?.billingCycle ?? null;
  const viewingSubscriptionCycle =
    activeSubscriptionCycle != null &&
    String(billingCycle).toUpperCase() === activeSubscriptionCycle;

  const recommendedPlan = useMemo(
    () => processedPlans.find((p) => p.showRecommended && p.isUpgradeTarget),
    [processedPlans],
  );

  const visiblePlans = useMemo(
    () => processedPlans.filter((plan) => !plan.isCurrentPlan && !plan.isLowerTier),
    [processedPlans],
  );

  const planGridClass = useMemo(() => {
    const count = visiblePlans.length + 1;
    const base = 'mx-auto grid w-full items-stretch gap-4';
    if (count <= 1) return `${base} max-w-sm grid-cols-1`;
    if (count === 2) return `${base} max-w-2xl grid-cols-1 sm:grid-cols-2`;
    if (count === 3) return `${base} max-w-5xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`;
    return upgradeTheme.planGrid;
  }, [visiblePlans.length]);

  const customPlanProps = {
    title: billingText('customPlanTitle', 'Enterprise'),
    description: billingText(
      'customPlanDesc',
      'For established businesses needing full control',
    ),
    priceLabel: billingText('customPlanPrice', 'Custom'),
    priceHint: billingText('customPlanPriceHint', 'Tailored pricing for your team'),
    badgeLabel: billingText('customPlanBadge', 'Enterprise'),
    features: CUSTOM_PLAN_FEATURE_KEYS.map((key) => billingText(key)),
    ctaLabel: t('pricing.contactSales'),
    onContactClick: () => setContactSalesOpen(true),
  };

  const getPlanVariant = (plan) => {
    if (plan.isCurrentPlan) return 'current';
    if (plan.showRecommended) return 'featured';
    if (plan.isLowerTier) return 'muted';
    if (plan.isBillingCycleSwitch) return 'cycleSwitch';
    return 'standard';
  };

  const getPlanActionLabel = (plan) => {
    if (plan.isCurrentPlan) return t('common.active');
    if (plan.isLowerTier) return billingText('includedInYourPlan', 'Included');
    if (plan.isBillingCycleSwitch) {
      return billingText('switchBillingCycle', 'Switch to {cycle}', {
        cycle: formatBillingCycle(billingCycle),
      });
    }
    if (plan.isUpgradeTarget) {
      return billingText('upgradeToPlan', 'Upgrade to {plan}', { plan: plan.name });
    }
    return t('pricing.selectPlan');
  };

  const hasActiveSubscription = Boolean(activeSubscription || currentPlanSummary);

  const previewCycleHint =
    !loading && activeSubscriptionCycle && !viewingSubscriptionCycle
      ? billingText(
          'previewAlternateCycle',
          'Previewing {cycle} prices',
          { cycle: formatBillingCycle(billingCycle) },
        )
      : null;

  return (
    <div className="w-full space-y-4">
      <div className={upgradeTheme.section}>
        <div className={upgradeTheme.sectionAmbient} />

        <BillingSectionHeader
          icon={Sparkles}
          title={t('billing.upgradeSectionTitle')}
          description={billingText(
            'upgradeCompactDesc',
            'Compare plans and upgrade to unlock more capacity and modules.',
          )}
        >
          <BillingCycleToggle
            billingCycle={billingCycle}
            onToggle={toggleBillingCycle}
            monthlyLabel={t('pricing.monthly')}
            yearlyLabel={t('pricing.yearly')}
            saveBadgeLabel={yearlySaveLabel}
            previewHint={previewCycleHint}
            loading={loading}
            ariaLabel={t('pricing.billingCycle')}
            inline
          />
        </BillingSectionHeader>

        {!loading && recommendedPlan ? (
          <div className={upgradeTheme.toolbarStack}>
            <div className={upgradeTheme.nudgeBar}>
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white shadow-sm">
                  <Zap size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-[#111b21]">
                    {billingText('upgradeSpotlightTitle', 'Step up to {plan}', {
                      plan: recommendedPlan.name,
                    })}
                  </p>
                  <p className="truncate text-[11px] text-[#667781]">
                    {billingText('upgradeSpotlightDesc', 'Best next step for your growth')}
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="shrink-0"
                disabled={processingPlanId === recommendedPlan.id}
                onClick={() => handleBuyPlan(recommendedPlan)}
              >
                {processingPlanId === recommendedPlan.id ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <>
                    {billingText('upgradeSpotlightCta', 'Upgrade now')} ·{' '}
                    {recommendedPlan.displayTotal ?? recommendedPlan.price}
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}

        {(error || (checkoutError && !processingModuleId && !processingPlanId)) && (
          <div className="mx-4 mb-2 rounded-xl border border-[#f9dddb] bg-[#fff5f5] p-3 text-[12px] font-medium text-[#e53935] sm:mx-5">
            {error || checkoutError}
          </div>
        )}

        <BillingSectionHeader
          icon={Briefcase}
          emphasized
          eyebrow={billingText('businessPlansEyebrow', 'Compare & upgrade')}
          title={t('pricing.businessPlans')}
          description={billingText(
            'businessPlansSectionDesc',
            'Side-by-side tiers for your practice · GST included',
          )}
        />

        <div className="relative px-3 py-4 sm:px-5 sm:py-5">
          {loading ? (
            <div className={upgradeTheme.planGrid} aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex min-h-[280px] flex-col rounded-2xl border border-[#e9edef] bg-white p-4"
                >
                  <Skeleton className="mb-3 h-4 w-20" rounded="md" />
                  <Skeleton className="mb-4 h-8 w-28" rounded="lg" />
                  <Skeleton className="mb-2 h-3 w-full" rounded="md" />
                  <Skeleton className="mt-auto h-10 w-full" rounded="lg" />
                </div>
              ))}
            </div>
          ) : (
            <div className={planGridClass}>
              {visiblePlans.map((plan) => {
                const globalIdx = processedPlans.findIndex((p) => p.id === plan.id);
                const inheritedFeatures = processedPlans
                  .slice(0, globalIdx)
                  .flatMap((p) => p.ownFeatures || []);
                const inheritedSet = new Set(inheritedFeatures);
                const planFeatures = (plan.ownFeatures || []).filter((f) => !inheritedSet.has(f));

                return (
                  <BillingPlanCard
                    key={`${plan.id}-${billingCycle}`}
                    plan={plan}
                    planFeatures={planFeatures}
                    hasLowerTier={globalIdx > 0}
                    previousPlanName={processedPlans[globalIdx - 1]?.name}
                    billingCycle={billingCycle}
                    variant={getPlanVariant(plan)}
                    processing={processingPlanId === plan.id}
                    disabled={plan.isCurrentPlan || plan.isLowerTier}
                    onSelect={handleBuyPlan}
                    actionLabel={getPlanActionLabel(plan)}
                    currentPlanLabel={t('pricing.currentPlan')}
                    bestValueLabel={billingText('bestValue', 'Recommended')}
                    featuresLabel={t('pricing.features')}
                    planPriceLabel={billingText('planPrice', 'Plan price')}
                    yearlySaveLabel={yearlySaveLabel}
                    alternateCycleLabel={billingText(
                      'switchCycleBadge',
                      '{cycle} option',
                      { cycle: formatBillingCycle(billingCycle) },
                    )}
                  />
                );
              })}

              <BillingCustomPlanCard {...customPlanProps} />
            </div>
          )}

          <p className="mt-4 text-center text-[10px] text-[#8696a0]">
            {billingText('plansCompareHint', 'All prices include GST · Secure checkout')}
          </p>
        </div>
      </div>

      <div className={upgradeTheme.section}>
        <BillingSectionHeader
          icon={Package}
          title={t('pricing.availableAddons')}
          description={billingText(
            'addonsCompactDesc',
            'Optional modules to extend your plan · billed separately',
          )}
        >
          {!loading && availableModules.length > 0 ? (
            <span className={upgradeTheme.addonCountBadge}>
              {availableModules.length}{' '}
              {billingText('addonsAvailableCount', 'available')}
            </span>
          ) : null}
        </BillingSectionHeader>

        <div className={upgradeTheme.addonBody}>
          {checkoutError && (processingModuleId || processingPlanId) ? (
            <div className="mb-3 rounded-xl border border-[#f9dddb] bg-[#fff5f5] p-3 text-[12px] font-medium text-[#e53935]">
              {checkoutError}
            </div>
          ) : null}

          {loading ? (
            <div className={upgradeTheme.addonGrid} aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#e9edef] bg-white p-3.5 space-y-2.5"
                >
                  <div className="flex gap-2.5">
                    <Skeleton className="h-8 w-8 shrink-0" rounded="lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" rounded="md" />
                      <Skeleton className="h-2.5 w-full" rounded="md" />
                    </div>
                    <Skeleton className="h-4 w-14 shrink-0" rounded="md" />
                  </div>
                  <div className="flex gap-1">
                    <Skeleton className="h-5 w-16" rounded="md" />
                    <Skeleton className="h-5 w-20" rounded="md" />
                  </div>
                  <Skeleton className="h-8 w-full" rounded="lg" />
                </div>
              ))}
            </div>
          ) : availableModules.length > 0 ? (
            <div className={upgradeTheme.addonGrid}>
              {availableModules.map((mod) => (
                <BillingAddonModuleCard
                  key={mod.id}
                  mod={mod}
                  processing={processingModuleId === mod.id}
                  onBuy={handleBuyModule}
                  addModuleLabel={t('pricing.addModule')}
                  addonPriceLabel={billingText('addonPrice', 'Add-on price')}
                  moreFeaturesLabel={t('pricing.moreFeatures')}
                  inclGstLabel={billingText('inclGst', 'incl. GST')}
                  totalLabel={billingText('total', 'Total')}
                  priceBreakdownLabel={billingText('priceBreakdown', 'Price breakdown')}
                />
              ))}
            </div>
          ) : !hasActiveSubscription ? (
            <div className={upgradeTheme.addonEmpty}>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-[#e9edef] bg-white">
                <Briefcase size={18} className="text-[#8696a0]/60" />
              </div>
              <p className="text-[12px] font-semibold text-[#667781]">
                {t('billing.selectPlanForAddons')}
              </p>
              <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-[#8696a0]">
                {billingText(
                  'selectPlanForAddonsHint',
                  'Choose a subscription plan above to view optional modules available for that plan.',
                )}
              </p>
            </div>
          ) : (
            <div className={upgradeTheme.addonEmpty}>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-[#e9edef] bg-white">
                <Sparkles size={18} className="text-[#8696a0]/60" />
              </div>
              <p className="text-[12px] font-semibold text-[#667781]">
                {t('billing.allModulesIncluded')}
              </p>
              <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-[#8696a0]">
                {billingText(
                  'allModulesIncludedHint',
                  'Your plan already includes all available modules.',
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      <ContactSalesModal
        open={contactSalesOpen}
        onClose={() => setContactSalesOpen(false)}
        title={billingText('contactSalesModalTitle', 'Contact Sales')}
        subtitle={billingText(
          'contactSalesModalDesc',
          'Tell us about your needs and our team will tailor an enterprise plan for you.',
        )}
        defaultSubject={billingText('contactSalesDefaultSubject', 'Pricing Information')}
      />
    </div>
  );
};

export default BillingUpgradeSection;
