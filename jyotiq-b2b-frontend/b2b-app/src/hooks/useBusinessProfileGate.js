import { useCallback, useEffect, useState } from 'react';
import { getStoredBusiness } from '../utils/authSessionStorage.js';
import { resolveBusinessProfile } from '../utils/businessProfile.js';

/**
 * Shared gate for pages that require a tenant from GET /tenants/my (or session).
 *
 * @returns {{
 *   profileState: 'checking' | 'ready' | 'missing' | 'error',
 *   tenantId: number|string|null,
 *   profileError: string,
 *   handleProfileComplete: (business: object) => void,
 *   refreshProfile: (forceRefresh?: boolean) => Promise<object>,
 *   isChecking: boolean,
 *   isMissing: boolean,
 *   isReady: boolean,
 * }}
 */
export function useBusinessProfileGate() {
  const [profileState, setProfileState] = useState('checking');
  const [tenantId, setTenantId] = useState(() => getStoredBusiness()?.id ?? null);
  const [profileError, setProfileError] = useState('');

  const applyResult = useCallback((result) => {
    if (result.status === 'ready') {
      setTenantId(result.business.id);
      setProfileState('ready');
      setProfileError('');
      return result;
    }

    if (result.status === 'missing') {
      setTenantId(null);
      setProfileState('missing');
      setProfileError('');
      return result;
    }

    setProfileState('error');
    setProfileError(result.message || 'Failed to load business profile.');
    return result;
  }, []);

  const refreshProfile = useCallback(
    async (forceRefresh = false) => {
      const result = await resolveBusinessProfile({ forceRefresh });
      return applyResult(result);
    },
    [applyResult],
  );

  useEffect(() => {
    let cancelled = false;

    resolveBusinessProfile()
      .then((result) => {
        if (!cancelled) applyResult(result);
      })
      .catch(() => {
        if (!cancelled) {
          setProfileState('error');
          setProfileError('Failed to load business profile.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyResult]);

  const handleProfileComplete = useCallback(
    (business) => {
      if (business?.id != null) {
        setTenantId(business.id);
        setProfileState('ready');
        setProfileError('');
      }
    },
    [],
  );

  return {
    profileState,
    tenantId,
    profileError,
    handleProfileComplete,
    refreshProfile,
    isChecking: profileState === 'checking',
    isMissing: profileState === 'missing',
    isReady: profileState === 'ready',
  };
}

export default useBusinessProfileGate;
