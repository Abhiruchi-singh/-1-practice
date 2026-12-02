import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import subscriptionService from '../services/subscriptionService.js';
import {
  extractRazorpayCheckoutPayload,
  openAddonRazorpayCheckout,
} from '../services/paymentCollectionService.js';
import { getAuthItem } from '../utils/authSessionStorage.js';
import {
  getPlanTierName,
  getSortedPlanGroups,
  resolveSubscriptionContext,
  getPlanPresentation,
  getSubscriptionPlanLabel,
} from '../utils/planTierUtils.js';
import { normalizeTaxPricingRow } from '../utils/pricingTaxDisplay.js';
import { formatMoney } from '../utils/billingDisplay.js';

function groupPlansByTier(apiPlans) {
  return apiPlans
    .filter(
      (item) =>
        item.plan &&
        (item.plan.billing_cycle?.toUpperCase() === 'MONTHLY' ||
          item.plan.billing_cycle?.toUpperCase() === 'YEARLY'),
    )
    .reduce((acc, item) => {
      const name = item.plan.plan_name.split(' ')[0];
      if (!acc[name]) acc[name] = { monthly: null, yearly: null };
      if (item.plan.billing_cycle?.toUpperCase() === 'MONTHLY') acc[name].monthly = item;
      else acc[name].yearly = item;
      return acc;
    }, {});
}

function buildPlanObject(activeItem, idx, billingCycle, overrideCycle) {
  const { plan, modules } = activeItem;
  const cycle = overrideCycle || billingCycle;
  const isMonthly = cycle === 'MONTHLY';

  let displayPrice = parseFloat(plan.base_price);
  if (isMonthly && plan.billing_cycle?.toUpperCase() === 'YEARLY') displayPrice *= 1.2;
  else if (!isMonthly && plan.billing_cycle?.toUpperCase() === 'MONTHLY') displayPrice /= 1.2;

  const ownFeatures = (modules || []).reduce((acc, mod) => {
    return [...acc, ...(mod.features || []).map((f) => f.feature_name)];
  }, []);

  return {
    id: plan.id,
    planId: plan.id,
    name: plan.plan_name.replace('Monthly', '').replace('Yearly', '').trim(),
    title: plan.plan_name.replace('Monthly', '').replace('Yearly', '').trim(),
    description: plan.description,
    price: `₹${Math.round(displayPrice).toLocaleString('en-IN')}`,
    rawPrice: Math.round(displayPrice),
    billingCycle: cycle,
    period: isMonthly ? '/month' : '/year',
    features: ownFeatures.slice(0, 5),
    ownFeatures,
    modules: (modules || []).map((m) => m.module_name),
    tierIndex: idx,
    tierName: getPlanTierName(plan.plan_name),
    recommended: idx === 1,
  };
}

function formatSqlDate(dateStr) {
  if (!dateStr) return new Date().toISOString().slice(0, 19).replace('T', ' ');
  try {
    return new Date(dateStr).toISOString().slice(0, 19).replace('T', ' ');
  } catch {
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
  }
}

function normalizeAddonFeature(feature) {
  if (!feature) return null;

  return {
    id: feature.id,
    featureCode: feature.featureCode ?? feature.feature_code,
    featureName: feature.featureName ?? feature.feature_name ?? '',
    description: feature.description ?? '',
  };
}

function resolveSubscriptionId(subscription) {
  if (!subscription) return null;
  const id = subscription.id ?? subscription.subscription_id ?? subscription.subscriptionId;
  return id != null && id !== '' ? id : null;
}

function normalizeAddonModule(item) {
  if (!item) return null;

  const originalPrice =
    item.originalPrice ??
    item.original_price ??
    item.addonPrice ??
    item.addon_price ??
    item.base_amount ??
    item.baseAmount;
  const taxableAmount = item.taxableAmount ?? item.taxable_amount;
  const totalAmount = item.totalAmount ?? item.total_amount;
  const discountAmount = item.discountAmount ?? item.discount_amount;
  const taxName = item.taxName ?? item.tax_name;
  const taxPercentage = item.taxPercentage ?? item.tax_percentage;
  const taxAmount = item.taxAmount ?? item.tax_amount;
  const currencyCode = item.currencyCode ?? item.currency_code ?? 'INR';
  const moduleName = item.moduleName ?? item.module_name ?? '';

  const taxPricing = normalizeTaxPricingRow({
    addon_name: moduleName,
    currency_code: currencyCode,
    original_price: originalPrice,
    taxable_amount: taxableAmount,
    tax_name: taxName,
    tax_percentage: taxPercentage,
    tax_amount: taxAmount,
    total_amount: totalAmount,
    discount_amount: discountAmount,
  });

  return {
    id: item.id ?? item.module_id ?? item.moduleId,
    productId: item.productId ?? item.product_id ?? 1,
    moduleName,
    description: item.description ?? '',
    addonPrice: originalPrice ?? totalAmount ?? 0,
    originalPrice,
    taxableAmount,
    totalAmount,
    discountAmount,
    taxName,
    taxPercentage,
    taxAmount,
    currencyCode,
    taxPricing,
    features: (item.features || []).map(normalizeAddonFeature).filter(Boolean),
  };
}

function normalizeAddonModules(data) {
  const list = Array.isArray(data) ? data : data?.modules ?? data?.items ?? [];
  return list.map(normalizeAddonModule).filter(Boolean);
}

/**
 * Shared catalog + checkout logic for /dashboard/pricing and billing upgrade section.
 * @param {{ excludeIncludedModules?: boolean, alignWithActiveSubscription?: boolean, subscriptionId?: number|string, includePlanTaxPricing?: boolean, countryCode?: string, billingSubscription?: object|null }} [options]
 */
export function usePricingCatalog(options = {}) {
  const {
    excludeIncludedModules = false,
    alignWithActiveSubscription = false,
    subscriptionId: subscriptionIdOverride,
    includePlanTaxPricing = false,
    countryCode: countryCodeOverride,
    billingSubscription = null,
  } = options;
  const [apiPlans, setApiPlans] = useState([]);
  const [planPricingById, setPlanPricingById] = useState(() => new Map());
  const [planPricingList, setPlanPricingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availableModules, setAvailableModules] = useState([]);
  const [error, setError] = useState(null);
  const [processingModuleId, setProcessingModuleId] = useState(null);
  const [checkoutError, setCheckoutError] = useState(null);
  const [activePlanId, setActivePlanId] = useState(null);
  const [activeSubscription, setActiveSubscription] = useState(null);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const billingCycleInitializedRef = useRef(false);

  const fetchCatalog = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await subscriptionService.getPlans();
      if (res?.data) setApiPlans(res.data);

      let activeSubscription = null;
      let resolvedCountryCode = countryCodeOverride ?? 'IN';
      const businessStr = getAuthItem('business');
      if (businessStr) {
        try {
          const business = JSON.parse(businessStr);
          if (!countryCodeOverride) {
            resolvedCountryCode =
              business.country_code ?? business.countryCode ?? resolvedCountryCode;
          }
          if (business.id) {
            const activeRes = await subscriptionService.getActiveSubscription(business.id);
            if (activeRes?.data) {
              activeSubscription = activeRes.data;
              setActiveSubscription(activeRes.data);
              setActivePlanId(activeRes.data.plan_id || activeRes.data.planId);

              if (alignWithActiveSubscription && !billingCycleInitializedRef.current) {
                const cycle = String(
                  activeRes.data.billing_cycle ?? activeRes.data.billingCycle ?? 'MONTHLY',
                ).toUpperCase();
                setBillingCycle(cycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY');
                billingCycleInitializedRef.current = true;
              }
            }
          }
        } catch (e) {
          console.error('Active plan lookup error:', e);
        }
      }

      const resolvedSubscriptionId =
        subscriptionIdOverride != null && subscriptionIdOverride !== ''
          ? subscriptionIdOverride
          : resolveSubscriptionId(activeSubscription);

      if (includePlanTaxPricing) {
        try {
          const pricingRes = await subscriptionService.getSubscriptionPlans(resolvedCountryCode);
          if (Array.isArray(pricingRes?.data)) {
            const map = new Map();
            pricingRes.data.forEach((row) => {
              const tax = normalizeTaxPricingRow({
                ...row,
                plan_name: row.plan_name ?? row.planName,
              });
              if (tax) map.set(row.id, tax);
            });
            setPlanPricingById(map);
            setPlanPricingList(pricingRes.data);
          } else {
            setPlanPricingById(new Map());
            setPlanPricingList([]);
          }
        } catch (pricingErr) {
          console.warn('Subscription plan tax pricing unavailable:', pricingErr);
          setPlanPricingById(new Map());
          setPlanPricingList([]);
        }
      } else {
        setPlanPricingById(new Map());
        setPlanPricingList([]);
      }

      if (excludeIncludedModules) {
        if (resolvedSubscriptionId) {
          const modulesRes = await subscriptionService.getAddonModulesBySubscription(
            resolvedSubscriptionId,
          );
          if (modulesRes?.responseCode === '00' && Array.isArray(modulesRes?.data)) {
            setAvailableModules(normalizeAddonModules(modulesRes.data));
          } else {
            setAvailableModules([]);
          }
        } else {
          setAvailableModules([]);
        }
      } else {
        const modulesRes = await subscriptionService.getModulesAndFeatures();
        if (modulesRes?.data) {
          setAvailableModules(normalizeAddonModules(modulesRes.data));
        }
      }
    } catch (err) {
      setError('Failed to load plans or modules');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    alignWithActiveSubscription,
    countryCodeOverride,
    excludeIncludedModules,
    includePlanTaxPricing,
    subscriptionIdOverride,
  ]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const plansByGroup = useMemo(() => groupPlansByTier(apiPlans), [apiPlans]);

  const subscriptionForContext = activeSubscription ?? billingSubscription ?? null;

  const subscriptionContext = useMemo(() => {
    if (!alignWithActiveSubscription) return null;
    return resolveSubscriptionContext(apiPlans, subscriptionForContext, planPricingList);
  }, [alignWithActiveSubscription, apiPlans, planPricingList, subscriptionForContext]);

  const processedPlans = useMemo(() => {
    const sortedGroups = getSortedPlanGroups(plansByGroup);
    const rawActivePlans = sortedGroups.map(({ tierName, tierIndex, group }) => {
      const activeItem =
        billingCycle === 'MONTHLY'
          ? group.monthly || group.yearly
          : group.yearly || group.monthly;
      const plan = buildPlanObject(activeItem, tierIndex, billingCycle);
      return { ...plan, tierName, tierIndex };
    });

    return rawActivePlans.map((plan, idx) => {
      const inheritedFeatures = rawActivePlans.slice(0, idx).flatMap((p) => p.ownFeatures);
      const inheritedSet = new Set(inheritedFeatures);
      const newFeatures = plan.ownFeatures.filter((f) => !inheritedSet.has(f));
      const presentation = getPlanPresentation(plan, subscriptionContext, billingCycle);

      const taxPricing = planPricingById.get(plan.id) ?? planPricingById.get(plan.planId) ?? null;
      const displayTotal = taxPricing
        ? formatMoney(taxPricing.totalAmount, taxPricing.currencyCode)
        : plan.price;

      return {
        ...plan,
        features: [...inheritedFeatures, ...newFeatures].slice(0, 5 + idx * 2),
        newFeatures,
        inheritedCount: inheritedFeatures.length,
        recommended: alignWithActiveSubscription
          ? presentation.showRecommended
          : plan.recommended,
        taxPricing,
        displayTotal,
        price: taxPricing ? displayTotal : plan.price,
        ...presentation,
      };
    });
  }, [
    alignWithActiveSubscription,
    billingCycle,
    planPricingById,
    plansByGroup,
    subscriptionContext,
  ]);

  const currentPlanSummary = useMemo(() => {
    if (!alignWithActiveSubscription || !subscriptionForContext) return null;

    const tierName =
      subscriptionContext?.tierName ||
      getSubscriptionPlanLabel(subscriptionForContext, apiPlans, planPricingList);
    const billingCycleLabel = String(
      subscriptionContext?.billingCycle ??
        subscriptionForContext?.billing_cycle ??
        subscriptionForContext?.billingCycle ??
        '',
    ).toUpperCase();

    const subPlanId =
      subscriptionForContext.plan_id ??
      subscriptionForContext.planId ??
      subscriptionContext?.planId;
    const taxPricing =
      subPlanId != null ? planPricingById.get(subPlanId) ?? null : null;

    let displayPrice = null;
    if (taxPricing?.totalAmount != null) {
      displayPrice = formatMoney(taxPricing.totalAmount, taxPricing.currencyCode);
    } else {
      const total = parseFloat(subscriptionForContext.total_amount ?? subscriptionForContext.totalAmount);
      const base = parseFloat(subscriptionForContext.base_amount ?? subscriptionForContext.baseAmount);
      const currency = subscriptionForContext.currency_code ?? subscriptionForContext.currencyCode ?? 'INR';
      if (Number.isFinite(total) && total > 0) {
        displayPrice = formatMoney(total, currency);
      } else if (Number.isFinite(base) && base > 0) {
        displayPrice = formatMoney(base, currency);
      }
    }

    return {
      name: tierName || null,
      billingCycle: billingCycleLabel || null,
      displayPrice,
      planId: subPlanId ?? null,
    };
  }, [
    alignWithActiveSubscription,
    apiPlans,
    planPricingById,
    planPricingList,
    subscriptionContext,
    subscriptionForContext,
  ]);

  const handleBuyModule = useCallback(async (moduleItem) => {
    try {
      setProcessingModuleId(moduleItem.id);
      setCheckoutError(null);

      const token = getAuthItem('accessToken');
      if (!token) throw new Error('Please sign in to purchase add-ons.');

      const businessStr = getAuthItem('business');
      if (!businessStr) throw new Error('Please complete your business profile setup first.');

      const business = JSON.parse(businessStr);
      if (!business.id) throw new Error('Invalid business profile. Please contact support.');

      const subRes = await subscriptionService.getActiveSubscription(business.id);
      const activeSub = subRes?.data;
      const checkoutSubscriptionId = resolveSubscriptionId(activeSub);
      if (!checkoutSubscriptionId) {
        throw new Error('You must have an active primary plan before purchasing add-ons.');
      }

      const payload = {
        tenantId: business.id,
        subscriptionId: checkoutSubscriptionId,
        productId: moduleItem.productId || 1,
        moduleId: moduleItem.id,
        addonName: moduleItem.moduleName,
        extraQty: 0,
        amount:
          parseFloat(
            moduleItem.totalAmount ?? moduleItem.taxableAmount ?? moduleItem.addonPrice,
          ) || 0,
        currencyCode: moduleItem.currencyCode || 'INR',
        startsAt: formatSqlDate(activeSub.starts_at),
        endsAt: formatSqlDate(activeSub.ends_at),
      };

      const buyRes = await subscriptionService.buyAddonModule(checkoutSubscriptionId, payload);
      const isSuccess = buyRes?.responseCode === '00' || buyRes?.responseCode === 0;
      if (!isSuccess) {
        throw new Error(buyRes?.responseMessage || 'Failed to initialize payment.');
      }

      const razorpayCheckout = extractRazorpayCheckoutPayload(buyRes.data);
      if (!razorpayCheckout) {
        throw new Error('Razorpay checkout details were not provided. Please try again or contact support.');
      }

      const result = await openAddonRazorpayCheckout(razorpayCheckout, {
        description: moduleItem.moduleName || 'Module add-on',
      });

      if (result.status === 'cancelled') {
        setCheckoutError('Payment was cancelled.');
        return;
      }
      if (result.status === 'failed') {
        throw new Error(result.message || 'Payment failed. Please try again.');
      }
    } catch (err) {
      console.error('Buy module error:', err);
      setCheckoutError(err.message || 'Failed to initialize add-on purchase.');
    } finally {
      setProcessingModuleId(null);
    }
  }, []);

  const handleBuyPlan = useCallback(
    async (plan) => {
      try {
        setProcessingPlanId(plan.id);
        setCheckoutError(null);

        const token = getAuthItem('accessToken');
        if (!token) throw new Error('Please sign in to purchase a plan.');

        const businessStr = getAuthItem('business');
        if (!businessStr) throw new Error('Please complete your business profile setup first.');

        const business = JSON.parse(businessStr);
        if (!business.id) throw new Error('Invalid business profile. Please contact support.');

        const res = await subscriptionService.buyPlan({
          tenantId: business.id,
          planId: plan.id,
          billingCycle,
        });

        if (res?.data?.paymentUrl) {
          window.location.href = res.data.paymentUrl;
        } else {
          throw new Error(res?.responseMessage || 'Failed to initialize payment.');
        }
      } catch (err) {
        console.error('Buy plan error:', err);
        setCheckoutError(err.message || 'Failed to initialize plan purchase.');
      } finally {
        setProcessingPlanId(null);
      }
    },
    [billingCycle],
  );

  const toggleBillingCycle = useCallback(() => {
    setBillingCycle((c) => (c === 'MONTHLY' ? 'YEARLY' : 'MONTHLY'));
  }, []);

  const refetch = useCallback(async () => {
    if (alignWithActiveSubscription) {
      billingCycleInitializedRef.current = false;
    }
    await fetchCatalog();
  }, [alignWithActiveSubscription, fetchCatalog]);

  return {
    loading,
    error,
    checkoutError,
    setCheckoutError,
    billingCycle,
    toggleBillingCycle,
    processedPlans,
    availableModules,
    activePlanId,
    activeSubscription,
    subscriptionContext,
    currentPlanSummary,
    alignWithActiveSubscription,
    processingPlanId,
    processingModuleId,
    handleBuyPlan,
    handleBuyModule,
    refetch,
  };
}
