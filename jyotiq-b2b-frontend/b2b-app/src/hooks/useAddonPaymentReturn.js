import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  detectPaymentOutcomeFromSearch,
  readAddonPaymentReturnContext,
  clearAddonPaymentReturnContext,
  refreshEntitlementsCache,
  hasAddonFeatureEntitlement,
  getPaymentReturnFingerprint,
  wasPaymentReturnHandled,
  markPaymentReturnHandled,
} from '../services/paymentCollectionService.js';

/** Ignore checkout context older than this (abandoned payment tabs). */
const PAYMENT_RETURN_CONTEXT_MAX_AGE_MS = 2 * 60 * 60 * 1000;

/**
 * Handles return from add-on payment gateway on the origin page.
 * Strips query params and refreshes entitlements on success.
 *
 * @param {object} options
 * @param {string} options.featureKey - ADDON_FEATURE_KEYS value
 * @param {{ featureId: number, accessCode?: string }} options.featureConfig
 * @param {() => void} [options.onUnlocked]
 * @param {{ success?: (msg: string) => void, error?: (msg: string) => void, info?: (msg: string) => void }} [options.toast]
 * @param {string} [options.celebrationKey] - when set, shows module celebration instead of success toast
 * @param {(featureKey: string) => void} [options.showCelebration]
 */
export function useAddonPaymentReturn({
  featureKey,
  featureConfig,
  onUnlocked,
  toast,
  celebrationKey,
  showCelebration,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;

    const params = new URLSearchParams(location.search);
    const addonFeatureParam = params.get('addon_feature');
    const outcome = detectPaymentOutcomeFromSearch(location.search);
    const stored = readAddonPaymentReturnContext();
    const hasPaymentQuery = outcome != null || params.has('addon_payment');

    if (!hasPaymentQuery) return;

    const expectedFeature = addonFeatureParam || stored?.featureKey;
    if (!expectedFeature || expectedFeature !== featureKey) return;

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

    const notifySuccess = () => {
      if (celebrationKey && showCelebration) {
        showCelebration(celebrationKey);
        return;
      }
      toast?.success?.('Payment successful. Feature unlocked!');
    };

    const run = async () => {
      if (outcome === 'failed' || outcome === 'cancelled') {
        if (fingerprint) markPaymentReturnHandled(fingerprint);
        clearAddonPaymentReturnContext();
        stripQuery();
        toast?.error?.(
          outcome === 'cancelled'
            ? 'Payment was cancelled.'
            : 'Payment failed. Please try again.',
        );
        return;
      }

      if (outcome === 'success' || params.has('addon_payment')) {
        try {
          const ents = await refreshEntitlementsCache();
          if (hasAddonFeatureEntitlement(ents, featureConfig)) {
            if (fingerprint) markPaymentReturnHandled(fingerprint);
            onUnlocked?.();
            clearAddonPaymentReturnContext();
            stripQuery();
            if (outcome === 'success' || params.get('addon_payment') === 'success') {
              notifySuccess();
            }
            return;
          }
        } catch (err) {
          console.error('Entitlements refresh after payment:', err);
        }

        if (fingerprint) markPaymentReturnHandled(fingerprint);
        clearAddonPaymentReturnContext();
        stripQuery();
        if (outcome === 'success' || params.get('addon_payment') === 'success') {
          toast?.info?.('Payment received. Access may take a moment to activate.');
        }
        return;
      }

      clearAddonPaymentReturnContext();
      stripQuery();
    };

    run();
  }, [
    location.search,
    location.pathname,
    featureKey,
    featureConfig,
    onUnlocked,
    navigate,
    toast,
    celebrationKey,
    showCelebration,
  ]);
}
