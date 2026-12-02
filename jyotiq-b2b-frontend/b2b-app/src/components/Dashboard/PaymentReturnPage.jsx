import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  readAddonPaymentReturnContext,
  detectPaymentOutcomeFromSearch,
} from '../../services/paymentCollectionService.js';
import { useLanguage } from '../../i18n';

/**
 * Landing page after external payment gateway callback.
 * Forwards user to the page they started checkout from with outcome in query.
 */
const PaymentReturnPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    const ctx = readAddonPaymentReturnContext();
    const outcome = detectPaymentOutcomeFromSearch(location.search) ?? 'unknown';
    const target = ctx?.returnPath || '/dashboard/profile';
    const feature = ctx?.featureKey ? `&addon_feature=${encodeURIComponent(ctx.featureKey)}` : '';
    const q = `?addon_payment=${encodeURIComponent(outcome)}${feature}`;

    navigate(`${target}${q}`, { replace: true });
  }, [navigate, location.search]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1d4ed8] border-t-transparent" />
      <p className="text-sm font-medium text-[#667781]">
        {t('billing.paymentCompleting', 'Completing your payment…')}
      </p>
      <p className="text-[10px] text-[#8696a0]">
        {t('billing.paymentPleaseWait', 'Please wait while we redirect you.')}
      </p>
    </div>
  );
};

export default PaymentReturnPage;
