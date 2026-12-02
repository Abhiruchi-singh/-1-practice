import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import { fetchEmailSmtpConfig } from '../../services/emailSmtpService.js';
import { isEmailSmtpConfigured } from '../../utils/emailSmtpAccess.js';

/**
 * Blocks email feature routes until SMTP is configured for the tenant.
 * Redirects to /dashboard/email/setup when configuration is missing.
 */
const EmailSmtpRoute = ({ children }) => {
  const { t } = useLanguage();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await fetchEmailSmtpConfig();
        if (cancelled) return;
        setStatus(isEmailSmtpConfigured(data) ? 'allowed' : 'blocked');
      } catch {
        if (!cancelled) setStatus('blocked');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'checking') {
    return <SpinnerPage label={t('email.smtpSetup.checking', 'Checking email setup…')} />;
  }

  if (status === 'blocked') {
    return <Navigate to="/dashboard/email/setup" replace />;
  }

  return children;
};

export default EmailSmtpRoute;
