import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import authService from '../../services/authService';
import { getAuthItem } from '../../utils/authSessionStorage.js';

/**
 * Landing page after "Continue with Finance / Pandit Sathi".
 * The backend redirects here with a one-time ticket; we trade it for a normal Grovit session.
 */
const FinanceCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const started = useRef(false); // React StrictMode runs effects twice; the ticket works once

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const ticket = searchParams.get('ticket');
    if (!ticket) {
      navigate('/login?sso_error=expired', { replace: true });
      return;
    }

    authService
      .exchangeFinanceTicket(ticket)
      .then(({ redirectTo }) => {
        // No Grovit business yet (automatic setup failed): same onboarding as a new Grovit user.
        const hasBusiness = !!getAuthItem('business');
        navigate(hasBusiness ? (redirectTo || '/dashboard/dashboard-view-2') : '/onboarding', { replace: true });
      })
      .catch(() => navigate('/login?sso_error=expired', { replace: true }));
  }, [navigate, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="flex items-center gap-3 text-slate-500 font-medium">
        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        Signing you in…
      </div>
    </div>
  );
};

export default FinanceCallback;
