import { useCallback, useEffect, useRef, useState } from 'react';
import { getFeaturePricingDetails } from '../services/pricingService.js';
import { getPaymentCheckoutContext } from '../services/paymentCollectionService.js';

/**
 * Loads feature add-on pricing when a locked-feature purchase modal opens.
 */
export function useFeaturePricingDetails({ featureId, enabled = false } = {}) {
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  const fetchPricing = useCallback(async () => {
    if (!featureId) {
      setPricing(null);
      setError('Feature pricing is unavailable.');
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const { activeSub } = await getPaymentCheckoutContext();
      const details = await getFeaturePricingDetails({
        featureId,
        subscriptionId: activeSub.id,
      });

      if (requestId !== requestIdRef.current) return;
      setPricing(details);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setPricing(null);
      setError(err?.message || 'Failed to load pricing. Please try again.');
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [featureId]);

  useEffect(() => {
    if (!enabled) {
      requestIdRef.current += 1;
      setPricing(null);
      setError(null);
      setLoading(false);
      return;
    }

    fetchPricing();
  }, [enabled, fetchPricing]);

  return {
    pricing,
    loading,
    error,
    refetch: fetchPricing,
  };
}
