import { useCallback, useState } from 'react';
import { ANALYTICS_MODULE_ADDON } from '../constants/analyticsModuleAddon.js';
import {
  collectAddonModulePaymentForConfig,
  openAddonRazorpayCheckout,
  refreshEntitlementsCache,
} from '../services/paymentCollectionService.js';
import { useAddonPaymentReturn } from './useAddonPaymentReturn.js';
import { useEntitlements } from '../context/EntitlementsContext.jsx';
import { useAddonPaymentSuccessOptional } from '../context/AddonPaymentSuccessContext.jsx';

/**
 * Advanced Analytics module buy-addon-module checkout via Razorpay Checkout.js
 * (order id + key from API), then entitlement refresh.
 */
export function useAnalyticsModulePurchase({ toast, onUnlocked } = {}) {
  const { refresh } = useEntitlements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleUnlocked = useCallback(async () => {
    setProcessing(false);
    setError(null);
    await refresh();
    onUnlocked?.();
  }, [onUnlocked, refresh]);

  const paymentSuccess = useAddonPaymentSuccessOptional();

  useAddonPaymentReturn({
    featureKey: ANALYTICS_MODULE_ADDON.key,
    featureConfig: { accessCode: ANALYTICS_MODULE_ADDON.accessCode },
    onUnlocked: handleUnlocked,
    toast,
    celebrationKey: ANALYTICS_MODULE_ADDON.key,
    showCelebration: paymentSuccess?.showAddonPaymentSuccess,
  });

  const startPurchase = useCallback(async () => {
    setError(null);
    setProcessing(true);
    try {
      const { razorpayCheckout } = await collectAddonModulePaymentForConfig(ANALYTICS_MODULE_ADDON);
      const result = await openAddonRazorpayCheckout(razorpayCheckout, {
        description: ANALYTICS_MODULE_ADDON.label || 'Advanced Analytics module',
      });

      if (result.status === 'success') {
        try {
          await refreshEntitlementsCache();
          await refresh();
          onUnlocked?.();
        } catch (err) {
          console.error('Entitlements refresh after payment:', err);
        }
        if (paymentSuccess?.showAddonPaymentSuccess) {
          paymentSuccess.showAddonPaymentSuccess(ANALYTICS_MODULE_ADDON.key);
        } else {
          toast?.success?.('Payment successful. Module unlocked!');
        }
        return;
      }

      if (result.status === 'cancelled') {
        toast?.info?.('Payment was cancelled.');
        return;
      }

      const message = result.message || 'Payment failed. Please try again.';
      setError(message);
      toast?.error?.(message);
    } catch (err) {
      const message = err?.message || 'Failed to start checkout. Please try again.';
      setError(message);
      toast?.error?.(message);
    } finally {
      setProcessing(false);
    }
  }, [toast, paymentSuccess, refresh, onUnlocked]);

  const clearError = useCallback(() => setError(null), []);

  return {
    startPurchase,
    processing,
    error,
    clearError,
  };
}
