import { useCallback, useState } from 'react';
import { CATALOG_MODULE_ADDON } from '../constants/catalogModuleAddon.js';
import {
  collectAddonModulePaymentForConfig,
  openAddonRazorpayCheckout,
  refreshEntitlementsCache,
} from '../services/paymentCollectionService.js';
import { useAddonPaymentReturn } from './useAddonPaymentReturn.js';
import { useEntitlements } from '../context/EntitlementsContext.jsx';
import { useAddonPaymentSuccessOptional } from '../context/AddonPaymentSuccessContext.jsx';

/**
 * Catalogue module buy-addon-module checkout via Razorpay Checkout.js
 * (order id + key from API), then entitlement refresh.
 */
export function useCatalogModulePurchase({ toast, onUnlocked } = {}) {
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
    featureKey: CATALOG_MODULE_ADDON.key,
    featureConfig: { accessCode: CATALOG_MODULE_ADDON.accessCode },
    onUnlocked: handleUnlocked,
    toast,
    celebrationKey: CATALOG_MODULE_ADDON.key,
    showCelebration: paymentSuccess?.showAddonPaymentSuccess,
  });

  const startPurchase = useCallback(async () => {
    setError(null);
    setProcessing(true);
    try {
      const { razorpayCheckout } = await collectAddonModulePaymentForConfig(CATALOG_MODULE_ADDON);
      const result = await openAddonRazorpayCheckout(razorpayCheckout, {
        description: CATALOG_MODULE_ADDON.label || 'Catalogue module',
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
          paymentSuccess.showAddonPaymentSuccess(CATALOG_MODULE_ADDON.key);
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
