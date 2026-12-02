import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  detectPaymentOutcomeFromSearch,
  readAddonPaymentReturnContext,
  clearAddonPaymentReturnContext,
  refreshEntitlementsCache,
  getPaymentReturnFingerprint,
  wasPaymentReturnHandled,
  markPaymentReturnHandled,
} from '../services/paymentCollectionService.js';

const PAYMENT_RETURN_CONTEXT_MAX_AGE_MS = 2 * 60 * 60 * 1000;

function getCapacityFeatureKeys(serviceCode) {
  const code = String(serviceCode || 'USERS');
  return [`quota_${code}`, `capacity_plan_${code}`];
}

/**
 * Handles payment gateway return for capacity upgrade checkout (plan + quota pack).
 * @param {{
 *   serviceCode?: string,
 *   onPaymentSuccess?: (payload: { featureKey: string, flowMeta?: object|null }) => void,
 *   toast?: { success?: (msg: string) => void, error?: (msg: string) => void, info?: (msg: string) => void },
 * }} options
 */
export function useCapacityUpgradePaymentReturn({
  serviceCode = 'USERS',
  onPaymentSuccess,
  toast,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const handledRef = useRef(false);
  const allowedKeys = getCapacityFeatureKeys(serviceCode);

  useEffect(() => {
    if (handledRef.current) return;

    const params = new URLSearchParams(location.search);
    const addonFeatureParam = params.get('addon_feature');
    const outcome = detectPaymentOutcomeFromSearch(location.search);
    const hasPaymentQuery = outcome != null || params.has('addon_payment');

    if (!hasPaymentQuery) return;
    if (!addonFeatureParam || !allowedKeys.includes(addonFeatureParam)) return;

    const stored = readAddonPaymentReturnContext();
    const fingerprint = getPaymentReturnFingerprint(location.search);
    if (fingerprint && wasPaymentReturnHandled(fingerprint)) return;

    const storedIsFresh =
      stored?.startedAt != null &&
      Date.now() - stored.startedAt < PAYMENT_RETURN_CONTEXT_MAX_AGE_MS;

    if (stored && !storedIsFresh) {
      clearAddonPaymentReturnContext();
      return;
    }

    handledRef.current = true;

    const stripQuery = () => navigate(location.pathname, { replace: true });

    const finish = (message, type = 'success') => {
      if (fingerprint) markPaymentReturnHandled(fingerprint);
      clearAddonPaymentReturnContext();
      stripQuery();
      if (type === 'success') toast?.success?.(message);
      else if (type === 'error') toast?.error?.(message);
      else toast?.info?.(message);
    };

    const run = async () => {
      if (outcome === 'failed' || outcome === 'cancelled') {
        finish(
          outcome === 'cancelled'
            ? 'Payment was cancelled.'
            : 'Payment failed. Please try again.',
          'error',
        );
        return;
      }

      if (outcome === 'success' || params.has('addon_payment')) {
        try {
          await refreshEntitlementsCache();
        } catch (err) {
          console.error('Entitlements refresh after capacity payment:', err);
        }

        const isSuccess =
          outcome === 'success' || params.get('addon_payment')?.toLowerCase() === 'success';

        if (isSuccess) {
          finish('Payment successful. You can continue adding team members.');
          onPaymentSuccess?.({
            featureKey: addonFeatureParam,
            flowMeta: stored?.flowMeta ?? null,
          });
          return;
        }

        finish('Payment received. Your account may take a moment to update.', 'info');
        onPaymentSuccess?.({
          featureKey: addonFeatureParam,
          flowMeta: stored?.flowMeta ?? null,
        });
      }
    };

    run();
  }, [allowedKeys, location.pathname, location.search, navigate, onPaymentSuccess, toast]);
}

export default useCapacityUpgradePaymentReturn;
