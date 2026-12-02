import { useCallback, useState } from 'react';
import { useEntitlements } from '../context/EntitlementsContext.jsx';
import {
  collectAddonFeaturePaymentForConfig,
  openAddonRazorpayCheckout,
  refreshEntitlementsCache,
  hasAddonFeatureEntitlement,
} from '../services/paymentCollectionService.js';
import { useAddonPaymentReturn } from './useAddonPaymentReturn.js';
import { useAddonPaymentSuccessOptional } from '../context/AddonPaymentSuccessContext.jsx';

/**
 * Gates a premium add-on feature using effective entitlements (`isEnabled` + `accessCode`).
 * When unlocked: no payment modal; caller enables the feature.
 * When locked: `startPayment()` opens Razorpay Checkout with order fields from the API.
 *
 * @param {import('../constants/addonFeatures.js').FOOTER_ADDON_FEATURE} featureConfig
 * @param {{ onUnlocked?: () => void, toast?: object }} [options]
 */
export function usePremiumFeature(featureConfig, options = {}) {
  const { onUnlocked, toast } = options;
  const { entitlements, loading, isFeatureUnlocked, refresh } = useEntitlements();

  const isUnlocked = isFeatureUnlocked(featureConfig);
  const isLocked = !isUnlocked;

  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  const handleUnlocked = useCallback(async () => {
    setPaymentProcessing(false);
    setPaymentError(null);
    await refresh();
    onUnlocked?.();
  }, [onUnlocked, refresh]);

  const paymentSuccess = useAddonPaymentSuccessOptional();

  useAddonPaymentReturn({
    featureKey: featureConfig.key,
    featureConfig,
    onUnlocked: handleUnlocked,
    toast,
    celebrationKey: featureConfig.key,
    showCelebration: paymentSuccess?.showAddonPaymentSuccess,
  });

  const startPayment = useCallback(async () => {
    setPaymentError(null);
    setPaymentProcessing(true);
    try {
      const { razorpayCheckout } = await collectAddonFeaturePaymentForConfig(featureConfig);
      const result = await openAddonRazorpayCheckout(razorpayCheckout, {
        description: featureConfig.label || featureConfig.key || 'Feature add-on',
      });

      if (result.status === 'success') {
        try {
          const ents = await refreshEntitlementsCache();
          await refresh();
          if (hasAddonFeatureEntitlement(ents, featureConfig)) {
            onUnlocked?.();
          }
        } catch (err) {
          console.error('Entitlements refresh after payment:', err);
        }
        if (paymentSuccess?.showAddonPaymentSuccess) {
          paymentSuccess.showAddonPaymentSuccess(featureConfig.key);
        } else {
          toast?.success?.('Payment successful. Feature unlocked!');
        }
        return;
      }

      if (result.status === 'cancelled') {
        toast?.info?.('Payment was cancelled.');
        return;
      }

      const message = result.message || 'Payment failed. Please try again.';
      setPaymentError(message);
      toast?.error?.(message);
    } catch (err) {
      const message = err?.message || 'Failed to initialize payment. Please try again.';
      setPaymentError(message);
      toast?.error?.(message);
    } finally {
      setPaymentProcessing(false);
    }
  }, [featureConfig, toast, paymentSuccess, refresh, onUnlocked]);

  const clearPaymentError = useCallback(() => setPaymentError(null), []);

  return {
    entitlements,
    loading,
    isUnlocked,
    isLocked,
    paymentProcessing,
    paymentError,
    startPayment,
    clearPaymentError,
    refreshEntitlements: refresh,
  };
}
