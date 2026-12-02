export const PLAN_TIER_ORDER = ['Basic', 'Premium', 'Advance'];

export function getPlanTierName(planName) {
  return String(planName || '')
    .replace(/\s*(Monthly|Yearly)\s*/gi, '')
    .trim()
    .split(' ')[0];
}

export function getTierIndex(tierName) {
  const normalized = String(tierName || '').trim().toLowerCase();
  const idx = PLAN_TIER_ORDER.findIndex((tier) => tier.toLowerCase() === normalized);
  return idx >= 0 ? idx : -1;
}

export function getSortedPlanGroups(plansByGroup) {
  return PLAN_TIER_ORDER.map((tierName) => ({
    tierName,
    tierIndex: PLAN_TIER_ORDER.indexOf(tierName),
    group: plansByGroup[tierName] ?? null,
  })).filter(({ group }) => group);
}

/**
 * Resolve a human-readable plan tier label from subscription + catalog/pricing rows.
 * @param {object|null} subscription
 * @param {Array} [apiPlans]
 * @param {Array} [planPricingRows]
 */
export function getSubscriptionPlanLabel(subscription, apiPlans = [], planPricingRows = []) {
  if (!subscription) return '';

  const planId = subscription.plan_id ?? subscription.planId;

  const catalogEntry = Array.isArray(apiPlans)
    ? apiPlans.find((item) => String(item.plan?.id) === String(planId))
    : null;
  if (catalogEntry?.plan?.plan_name) {
    return getPlanTierName(catalogEntry.plan.plan_name);
  }

  const pricingRow = Array.isArray(planPricingRows)
    ? planPricingRows.find((row) => String(row.id) === String(planId))
    : null;
  if (pricingRow) {
    return getPlanTierName(pricingRow.plan_name ?? pricingRow.planName);
  }

  const rawName =
    subscription.plan_name ??
    subscription.planName ??
    subscription.package_name ??
    subscription.packageName ??
    '';
  return rawName ? getPlanTierName(rawName) : '';
}

/**
 * @param {Array} apiPlans
 * @param {object|null} activeSubscription
 * @param {Array} [planPricingRows]
 */
export function resolveSubscriptionContext(
  apiPlans,
  activeSubscription,
  planPricingRows = [],
) {
  if (!activeSubscription) return null;

  const planId = activeSubscription.plan_id ?? activeSubscription.planId;
  const billingCycle = String(
    activeSubscription.billing_cycle ?? activeSubscription.billingCycle ?? 'MONTHLY',
  ).toUpperCase();

  const tierName = getSubscriptionPlanLabel(activeSubscription, apiPlans, planPricingRows);
  const tierIndex = getTierIndex(tierName);

  if (tierIndex < 0) {
    return { planId, billingCycle, tierName, tierIndex: 0 };
  }

  return { planId, billingCycle, tierName, tierIndex };
}

/**
 * Compare plan card state against the tenant's active subscription.
 * "Current plan" requires matching tier AND billing_cycle from
 * GET /subscriptions/tenants/:id/active.
 *
 * @param {object} plan
 * @param {object|null} subscriptionContext
 * @param {string} selectedBillingCycle — UI toggle (MONTHLY | YEARLY)
 */
export function getPlanPresentation(plan, subscriptionContext, selectedBillingCycle) {
  if (!subscriptionContext) {
    return {
      isCurrentPlan: false,
      isLowerTier: false,
      isUpgradeTarget: false,
      isBillingCycleSwitch: false,
      isViewingAlternateCycle: false,
      showRecommended: Boolean(plan.recommended),
    };
  }

  const { tierIndex: activeTierIndex, billingCycle: activeBillingCycle } = subscriptionContext;
  const planTierIndex = plan.tierIndex ?? 0;
  const selectedCycle = String(selectedBillingCycle || 'MONTHLY').toUpperCase();
  const viewingOwnBillingCycle = selectedCycle === activeBillingCycle;
  const isSameTier = planTierIndex === activeTierIndex;

  const isCurrentPlan = isSameTier && viewingOwnBillingCycle;
  const isBillingCycleSwitch = isSameTier && !viewingOwnBillingCycle;
  const isViewingAlternateCycle = isBillingCycleSwitch;
  const isLowerTier = planTierIndex < activeTierIndex;
  const isUpgradeTarget = planTierIndex > activeTierIndex;
  const showRecommended =
    isUpgradeTarget &&
    planTierIndex === activeTierIndex + 1 &&
    activeTierIndex < PLAN_TIER_ORDER.length - 1;

  return {
    isCurrentPlan,
    isLowerTier,
    isUpgradeTarget,
    isBillingCycleSwitch,
    showRecommended,
    isViewingAlternateCycle,
    activeBillingCycle,
  };
}
