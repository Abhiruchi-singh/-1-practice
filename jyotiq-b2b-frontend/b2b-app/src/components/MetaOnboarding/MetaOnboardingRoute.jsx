import React, { useEffect, useState } from 'react';
import { SpinnerPage } from '../ui';
import tenantService from '../../services/tenantService.js';
import {
  isMetaOnboardingComplete,
  syncStoredBusinessFromTenantResponse,
} from '../../utils/metaOnboardingAccess.js';
import MetaOnboardingGate from './MetaOnboardingGate.jsx';
import { useLanguage } from '../../i18n';

/**
 * Blocks WhatsApp feature routes until tenant meta_onboarding is DONE.
 * Refreshes /tenants/my on mount so session stays in sync after onboarding.
 */
const MetaOnboardingRoute = ({ children }) => {
  const { t } = useLanguage();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await tenantService.getBusinessAccount();
        const business = syncStoredBusinessFromTenantResponse(res?.data);
        if (cancelled) return;
        setStatus(isMetaOnboardingComplete(business) ? 'allowed' : 'blocked');
      } catch {
        if (!cancelled) {
          setStatus(isMetaOnboardingComplete() ? 'allowed' : 'blocked');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'checking') {
    return (
      <SpinnerPage
        label={t('metaOnboardingGate.checkingSetup', 'Checking WhatsApp setup…')}
      />
    );
  }

  if (status === 'blocked') {
    return <MetaOnboardingGate />;
  }

  return children;
};

export default MetaOnboardingRoute;
