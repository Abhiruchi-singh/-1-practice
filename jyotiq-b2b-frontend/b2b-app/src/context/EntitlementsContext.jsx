import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getAuthItem, setAuthItem } from '../utils/authSessionStorage.js';
import tenantService from '../services/tenantService.js';
import { isPremiumFeatureUnlocked } from '../services/entitlementAccessService.js';
import { refreshEntitlementsCache } from '../services/paymentCollectionService.js';

const EntitlementsContext = createContext(null);

function readCachedEntitlementsList() {
  try {
    const raw = getAuthItem('entitlements');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Loads effective entitlements once per dashboard session; exposes unlock checks.
 */
export function EntitlementsProvider({ children }) {
  const [entitlements, setEntitlements] = useState(readCachedEntitlementsList);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadEntitlements = useCallback(async (forceNetwork = false) => {
    try {
      setError(null);
      const businessStr = getAuthItem('business');
      if (!businessStr) {
        setEntitlements([]);
        return [];
      }

      const business = JSON.parse(businessStr);
      if (!business?.id) {
        setEntitlements([]);
        return [];
      }

      if (forceNetwork) {
        const list = await refreshEntitlementsCache();
        setEntitlements(list);
        return list;
      }

      const res = await tenantService.getEffectiveEntitlements(business.id);
      if (res?.notModified) {
        const cached = readCachedEntitlementsList();
        setEntitlements(cached);
        return cached;
      }

      if (res?.responseCode === '00') {
        const list = res.data?.entitlements || [];
        setEntitlements(list);
        setAuthItem('entitlements', JSON.stringify(list));
        return list;
      }

      setEntitlements([]);
      setAuthItem('entitlements', JSON.stringify([]));
      setAuthItem('subscriptionStatus', 'INACTIVE');
      return [];
    } catch (err) {
      console.error('Failed to load entitlements:', err);
      setError(err?.message || 'Failed to load entitlements');
      const cached = readCachedEntitlementsList();
      setEntitlements(cached);
      return cached;
    }
  }, []);

  const refresh = useCallback(async () => {
    const list = await loadEntitlements(true);
    setLoading(false);
    return list;
  }, [loadEntitlements]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadEntitlements(false);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadEntitlements]);

  const isFeatureUnlocked = useCallback(
    (featureConfig) => isPremiumFeatureUnlocked(entitlements, featureConfig),
    [entitlements],
  );

  const value = useMemo(
    () => ({
      entitlements,
      loading,
      error,
      refresh,
      isFeatureUnlocked,
      isEntitlementEnabled: (accessCode) =>
        isPremiumFeatureUnlocked(entitlements, { accessCode }),
    }),
    [entitlements, loading, error, refresh, isFeatureUnlocked],
  );

  return (
    <EntitlementsContext.Provider value={value}>{children}</EntitlementsContext.Provider>
  );
}

export function useEntitlements() {
  const ctx = useContext(EntitlementsContext);
  if (!ctx) {
    throw new Error('useEntitlements must be used within EntitlementsProvider');
  }
  return ctx;
}

/** Safe when provider is optional (e.g. tests). */
export function useEntitlementsOptional() {
  return useContext(EntitlementsContext);
}

export default EntitlementsContext;
