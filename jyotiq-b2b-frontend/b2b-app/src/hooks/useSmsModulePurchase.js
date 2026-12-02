import { useCallback, useState } from 'react';
import { SMS_MODULE_ADDON } from '../constants/smsModuleAddon.js';
import {
  collectAddonModulePaymentForConfig,
  openAddonRazorpayCheckout,
  refreshEntitlementsCache,
} from '../services/paymentCollectionService.js';
import { useAddonPaymentReturn } from './useAddonPaymentReturn.js';
import { useEntitlements } from '../context/EntitlementsContext.jsx';
import { useAddonPaymentSuccessOptional } from '../context/AddonPaymentSuccessContext.jsx';

/**
 * SMS Marketing module buy-addon-module checkout via Razorpay Checkout.js
 * (order id + key from API), then entitlement refresh.
 */
export function useSmsModulePurchase({ toast, onUnlocked } = {}) {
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
    featureKey: SMS_MODULE_ADDON.key,
    featureConfig: {
      accessCode: SMS_MODULE_ADDON.accessCode,
      accessCodeAliases: SMS_MODULE_ADDON.accessCodeAliases,
    },
    onUnlocked: handleUnlocked,
    toast,
    celebrationKey: SMS_MODULE_ADDON.key,
    showCelebration: paymentSuccess?.showAddonPaymentSuccess,
  });

  const startPurchase = useCallback(async () => {
    setError(null);
    setProcessing(true);
    try {
      const { razorpayCheckout } = await collectAddonModulePaymentForConfig(SMS_MODULE_ADDON);
      const result = await openAddonRazorpayCheckout(razorpayCheckout, {
        description: SMS_MODULE_ADDON.label || 'SMS Marketing module',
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
          paymentSuccess.showAddonPaymentSuccess(SMS_MODULE_ADDON.key);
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
