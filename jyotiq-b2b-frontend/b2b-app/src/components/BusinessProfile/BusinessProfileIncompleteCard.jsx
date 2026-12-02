import React, { useCallback, useState } from 'react';
import { ArrowRight, Building2 } from 'lucide-react';
import { Button, Card } from '../ui';
import { useLanguage } from '../../i18n';
import BusinessProfileSetupModal from './BusinessProfileSetupModal.jsx';

/**
 * Shared centered card — complete business profile (POST /tenants).
 *
 * @param {string} [subtitle] — page-specific description; falls back to default copy
 * @param {(business: object) => void} [onComplete]
 */
const BusinessProfileIncompleteCard = ({ subtitle, onComplete }) => {
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);

  const pt = useCallback(
    (key, fallback) => {
      const v = t(`businessProfile.${key}`);
      return v && v !== `businessProfile.${key}` ? v : fallback;
    },
    [t],
  );

  const bt = useCallback(
    (key, fallback) => {
      const v = t(`billing.${key}`);
      return v && v !== `billing.${key}` ? v : fallback;
    },
    [t],
  );

  const handleComplete = useCallback(
    (business) => {
      setModalOpen(false);
      onComplete?.(business);
    },
    [onComplete],
  );

  return (
    <>
      <Card padding="lg" className="max-w-lg mx-auto text-center border-[#e9edef] shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#1d4ed8]">
          <Building2 size={28} strokeWidth={2} />
        </div>
        <span className="mb-3 inline-flex items-center rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#92400e]">
          {pt('badge', 'Action required')}
        </span>
        <h2 className="text-[16px] font-bold text-[#111b21] mb-2">
          {pt('cardTitle', 'Complete your business profile')}
        </h2>
        <p className="text-[13px] text-[#667781] leading-relaxed mb-6">
          {subtitle ||
            pt(
              'defaultSubtitle',
              'Add your business details to unlock billing, team workspace, subscriptions, and the full platform experience.',
            )}
        </p>
        <Button variant="primary" size="md" onClick={() => setModalOpen(true)}>
          {pt('cta', 'Complete business profile')}
          <ArrowRight size={16} />
        </Button>
      </Card>

      <BusinessProfileSetupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleComplete}
        bt={bt}
      />
    </>
  );
};

export default BusinessProfileIncompleteCard;
