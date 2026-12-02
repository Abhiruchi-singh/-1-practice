import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CAPACITY_UPGRADE_STEP_ORDER,
  CAPACITY_UPGRADE_STEPS,
} from '../constants/capacityUpgradeSteps.js';
import { usePricingCatalog } from './usePricingCatalog.js';
import { getQuotaPackages } from '../services/quotaPackageService.js';
import {
  collectQuotaPackagePayment,
  collectPlanPayment,
  redirectToAddonPayment,
} from '../services/paymentCollectionService.js';
import subscriptionService from '../services/subscriptionService.js';
import { getStoredBusiness } from '../utils/authSessionStorage.js';
import {
  normalizeQuotaPackages,
  pickRecommendedQuotaPackage,
  filterQuotaPackagesByService,
} from '../utils/quotaPackageDisplay.js';
import { normalizeTaxPricingRow } from '../utils/pricingTaxDisplay.js';
import { formatMoney } from '../utils/billingDisplay.js';

/**
 * Generic 3-step capacity upgrade: plan → quota pack → legacy overage/add flow.
 * @param {{
 *   open: boolean,
 *   serviceCode: string,
 *   onComplete?: () => void,
 * }} options
 */
export function useCapacityUpgradeFlow({ open, serviceCode, onComplete }) {
  const [step, setStep] = useState(CAPACITY_UPGRADE_STEPS.PLAN);
  const [checkoutError, setCheckoutError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [quotaLoading, setQuotaLoading] = useState(false);
  const [quotaError, setQuotaError] = useState('');
  const [quotaPackages, setQuotaPackages] = useState([]);
  const [subscriptionId, setSubscriptionId] = useState(null);
  const [planPricingById, setPlanPricingById] = useState(() => new Map());
  const [planPricingLoading, setPlanPricingLoading] = useState(false);

  const catalog = usePricingCatalog({ alignWithActiveSubscription: true });

  const resetFlow = useCallback(() => {
    setStep(CAPACITY_UPGRADE_STEPS.PLAN);
    setCheckoutError('');
    setProcessing(false);
    setQuotaError('');
    setQuotaPackages([]);
  }, []);

  useEffect(() => {
    if (!open) return;
    resetFlow();
  }, [open, resetFlow]);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    (async () => {
      setPlanPricingLoading(true);
      try {
        const res = await subscriptionService.getSubscriptionPlans('IN');
        if (cancelled || !Array.isArray(res?.data)) return;
        const map = new Map();
        res.data.forEach((row) => {
          const tax = normalizeTaxPricingRow(row);
          if (tax) map.set(row.id, tax);
        });
        setPlanPricingById(map);
      } catch (err) {
        console.warn('Plan tax pricing unavailable:', err);
        if (!cancelled) setPlanPricingById(new Map());
      } finally {
        if (!cancelled) setPlanPricingLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (catalog.checkoutError) {
      setCheckoutError(catalog.checkoutError);
    }
  }, [catalog.checkoutError]);

  const loadQuotaPackages = useCallback(async () => {
    setQuotaLoading(true);
    setQuotaError('');
    try {
      const business = getStoredBusiness();
      if (!business?.id) {
        throw new Error('Business profile not found. Please re-login.');
      }

      const subRes = await subscriptionService.getActiveSubscription(business.id);
      const subId = subRes?.data?.id;
      if (!subId) {
        throw new Error('Active subscription required before purchasing quota packs.');
      }

      setSubscriptionId(subId);
      const res = await getQuotaPackages(subId);
      setQuotaPackages(normalizeQuotaPackages(res.data));
    } catch (err) {
      setQuotaError(err.message || 'Failed to load quota packages.');
      setQuotaPackages([]);
    } finally {
      setQuotaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || step !== CAPACITY_UPGRADE_STEPS.QUOTA) return;
    loadQuotaPackages();
  }, [open, step, loadQuotaPackages]);

  const recommendedPlan = useMemo(() => {
    const plans = catalog.processedPlans ?? [];
    const plan =
      plans.find((p) => p.showRecommended && p.isUpgradeTarget) ??
      plans.find((p) => p.isUpgradeTarget) ??
      null;
    if (!plan) return null;

    const taxPricing = planPricingById.get(plan.id) ?? planPricingById.get(plan.planId) ?? null;
    return {
      ...plan,
      taxPricing,
      displayTotal: taxPricing
        ? formatMoney(taxPricing.totalAmount, taxPricing.currencyCode)
        : plan.price,
    };
  }, [catalog.processedPlans, planPricingById]);

  const servicePackages = useMemo(
    () => filterQuotaPackagesByService(quotaPackages, serviceCode),
    [quotaPackages, serviceCode],
  );

  const recommendedQuotaPackage = useMemo(
    () => pickRecommendedQuotaPackage(quotaPackages, serviceCode),
    [quotaPackages, serviceCode],
  );

  const stepIndex = CAPACITY_UPGRADE_STEP_ORDER.indexOf(step);
  const totalSteps = CAPACITY_UPGRADE_STEP_ORDER.length;

  const skipToNext = useCallback(() => {
    setCheckoutError('');
    if (step === CAPACITY_UPGRADE_STEPS.PLAN) {
      setStep(CAPACITY_UPGRADE_STEPS.QUOTA);
      return;
    }
    if (step === CAPACITY_UPGRADE_STEPS.QUOTA) {
      setStep(CAPACITY_UPGRADE_STEPS.OVERAGE);
      return;
    }
    onComplete?.();
  }, [step, onComplete]);

  const goToPreviousStep = useCallback(() => {
    setCheckoutError('');
    if (step === CAPACITY_UPGRADE_STEPS.QUOTA) {
      setStep(CAPACITY_UPGRADE_STEPS.PLAN);
      return;
    }
    if (step === CAPACITY_UPGRADE_STEPS.OVERAGE) {
      setStep(CAPACITY_UPGRADE_STEPS.QUOTA);
    }
  }, [step]);

  const getCheckoutReturnPath = useCallback(() => {
    if (typeof window === 'undefined') return '/dashboard';
    return window.location.pathname || '/dashboard';
  }, []);

  const handleUpgradePlan = useCallback(async () => {
    if (!recommendedPlan) {
      setCheckoutError('No upgrade plan is available right now.');
      return;
    }

    try {
      setProcessing(true);
      setCheckoutError('');

      const business = getStoredBusiness();
      if (!business?.id) {
        throw new Error('Please complete your business profile setup first.');
      }

      const returnPath = getCheckoutReturnPath();
      const { paymentUrl, returnPath: resolvedReturnPath } = await collectPlanPayment({
        tenantId: business.id,
        planId: recommendedPlan.id,
        billingCycle: catalog.billingCycle,
        returnPath,
      });

      redirectToAddonPayment(paymentUrl, {
        returnPath: resolvedReturnPath,
        featureKey: `capacity_plan_${serviceCode}`,
        flowMeta: { resumeStep: CAPACITY_UPGRADE_STEPS.QUOTA, serviceCode },
      });
    } catch (err) {
      setCheckoutError(err.message || 'Failed to start checkout.');
    } finally {
      setProcessing(false);
    }
  }, [recommendedPlan, catalog.billingCycle, getCheckoutReturnPath, serviceCode]);

  const handleBuyQuotaPackage = useCallback(
    async (pkg) => {
      const pricingId = pkg?.pricingId;
      if (pricingId == null) {
        setCheckoutError('Invalid package. Please try another pack.');
        return;
      }

      try {
        setProcessing(true);
        setCheckoutError('');
        const returnPath = getCheckoutReturnPath();
        const { paymentUrl, returnPath: resolvedReturnPath } = await collectQuotaPackagePayment({
          packageId: pricingId,
          returnPath,
        });
        redirectToAddonPayment(paymentUrl, {
          returnPath: resolvedReturnPath,
          featureKey: `quota_${serviceCode}`,
          flowMeta: { resumeStep: CAPACITY_UPGRADE_STEPS.OVERAGE, serviceCode },
        });
      } catch (err) {
        setCheckoutError(err.message || 'Failed to start checkout.');
      } finally {
        setProcessing(false);
      }
    },
    [getCheckoutReturnPath, serviceCode],
  );

  const completeLegacyFlow = useCallback(() => {
    setCheckoutError('');
    onComplete?.();
  }, [onComplete]);

  return {
    step,
    stepIndex,
    totalSteps,
    skipToNext,
    goToPreviousStep,
    completeLegacyFlow,
    checkoutError: checkoutError || catalog.checkoutError,
    setCheckoutError,
    processing,
    catalog,
    recommendedPlan,
    planPricingLoading,
    quotaLoading,
    quotaError,
    servicePackages,
    recommendedQuotaPackage,
    subscriptionId,
    handleUpgradePlan,
    handleBuyQuotaPackage,
    loadQuotaPackages,
    resetFlow,
  };
}

export default useCapacityUpgradeFlow;
