import { useCallback, useMemo } from 'react';
import { useLanguage } from '../i18n';
import {
  PORTUGUESE_LANGUAGE_ADDON,
  SPANISH_LANGUAGE_ADDON,
  PREMIUM_LANGUAGE_CODES,
  getPremiumLanguageAddon,
} from '../constants/addonFeatures.js';
import {
  savePendingPremiumLanguage,
  readPendingPremiumLanguage,
  clearPendingPremiumLanguage,
  hasPremiumLanguageEntitlement,
  readCachedEntitlements,
} from '../services/paymentCollectionService.js';
import { usePremiumFeature } from './usePremiumFeature.js';

/**
 * Portuguese / Spanish — uses global entitlements + payment collection.
 */
export function usePremiumLanguageAddon(toast) {
  const { setLanguage } = useLanguage();

  const portuguese = usePremiumFeature(PORTUGUESE_LANGUAGE_ADDON, {
    toast,
    onUnlocked: () => {
      const pending = readPendingPremiumLanguage();
      if (pending === 'pt') {
        setLanguage('pt');
        clearPendingPremiumLanguage();
      }
    },
  });

  const spanish = usePremiumFeature(SPANISH_LANGUAGE_ADDON, {
    toast,
    onUnlocked: () => {
      const pending = readPendingPremiumLanguage();
      if (pending === 'es') {
        setLanguage('es');
        clearPendingPremiumLanguage();
      }
    },
  });

  const access = useMemo(
    () => ({
      pt: portuguese.isUnlocked,
      es: spanish.isUnlocked,
    }),
    [portuguese.isUnlocked, spanish.isUnlocked],
  );

  const entitlementsLoading = portuguese.loading || spanish.loading;

  const canUseLanguage = useCallback(
    (langCode) => !PREMIUM_LANGUAGE_CODES.has(langCode) || Boolean(access[langCode]),
    [access],
  );

  const isLanguageUnlocked = useCallback(
    (code) => {
      if (!PREMIUM_LANGUAGE_CODES.has(code)) return true;
      if (access[code]) return true;
      // Avoid false paywall while entitlements hydrate — trust session cache too.
      if (entitlementsLoading) {
        return hasPremiumLanguageEntitlement(readCachedEntitlements(), code);
      }
      return false;
    },
    [access, entitlementsLoading],
  );

  const startPremiumLanguagePayment = useCallback(
    async (langCode) => {
      if (!PREMIUM_LANGUAGE_CODES.has(langCode)) {
        throw new Error('This language does not require purchase.');
      }
      savePendingPremiumLanguage(langCode);
      if (langCode === 'pt') {
        await portuguese.startPayment();
      } else if (langCode === 'es') {
        await spanish.startPayment();
      }
    },
    [portuguese, spanish],
  );

  const paymentProcessing = portuguese.paymentProcessing || spanish.paymentProcessing;
  const paymentError = portuguese.paymentError || spanish.paymentError;

  const clearPaymentError = useCallback(() => {
    portuguese.clearPaymentError();
    spanish.clearPaymentError();
  }, [portuguese, spanish]);

  return {
    access,
    canUseLanguage,
    startPremiumLanguagePayment,
    paymentProcessing,
    paymentError,
    clearPaymentError,
    entitlementsLoading,
    refreshAccess: portuguese.refreshEntitlements,
    isPremiumLanguageCode: (code) => PREMIUM_LANGUAGE_CODES.has(code),
    getLanguageAddon: getPremiumLanguageAddon,
    isLanguageUnlocked,
  };
}

export { PREMIUM_LANGUAGE_CODES };
