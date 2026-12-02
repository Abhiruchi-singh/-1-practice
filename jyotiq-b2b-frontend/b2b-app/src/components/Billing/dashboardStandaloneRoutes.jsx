/**
 * Pages under /dashboard/* that are not matched by the inner <Routes> tree
 * (RR7 requires pathname to stay under /dashboard — do not override location).
 */
import BillingPage from './BillingPage.jsx';
import PaymentReturnPage from '../Dashboard/PaymentReturnPage.jsx';
import MetaOnboardingPage from '../MetaOnboarding/MetaOnboardingPage.jsx';

/**
 * @param {string} pathname
 * @returns {import('react').ReactNode|null}
 */
export function renderDashboardStandalonePage(pathname) {
  if (pathname === '/dashboard/billing' || pathname.startsWith('/dashboard/billing/')) {
    return <BillingPage />;
  }
  if (pathname === '/dashboard/meta-onboarding' || pathname.startsWith('/dashboard/meta-onboarding/')) {
    return <MetaOnboardingPage />;
  }
  if (pathname === '/dashboard/payment-return' || pathname.startsWith('/dashboard/payment-return/')) {
    return <PaymentReturnPage />;
  }
  return null;
}
