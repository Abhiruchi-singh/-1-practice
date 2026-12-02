import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, CreditCard, Shield, Users } from 'lucide-react';
import { Button } from '../ui';
import { useLanguage } from '../../i18n';
import { resolveBusinessProfile } from '../../utils/businessProfile.js';
import BusinessProfileSetupModal from './BusinessProfileSetupModal.jsx';

/**
 * Full-width dashboard banner when business profile is incomplete.
 * For gated pages use {@link BusinessProfileIncompleteCard} + {@link useBusinessProfileGate}.
 *
 * @param {boolean} [skipCheck=false] — parent verified missing profile; always show
 * @param {(business: object) => void} [onComplete]
 */
const BusinessProfileIncompleteBanner = ({ skipCheck = false, onComplete }) => {
  const { t } = useLanguage();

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

  const [checking, setChecking] = useState(!skipCheck);
  const [complete, setComplete] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (skipCheck) return undefined;

    let cancelled = false;

    resolveBusinessProfile()
      .then((result) => {
        if (cancelled) return;
        setComplete(result.status === 'ready');
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [skipCheck]);

  const handleComplete = useCallback(
    (business) => {
      setComplete(true);
      setModalOpen(false);
      onComplete?.(business);
    },
    [onComplete],
  );

  if (!skipCheck && (checking || complete)) return null;

  const title = pt('cardTitle', 'Complete your business profile');
  const description = pt(
    'defaultSubtitle',
    'Add your business details to unlock billing, team workspace, subscriptions, and the full platform experience.',
  );
  const ctaLabel = pt('cta', 'Complete business profile');

  return (
    <>
      <div className="shrink-0 px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#fde68a] shadow-[0_8px_30px_-12px_rgba(245,158,11,0.35)]">
          <div className="absolute inset-0 bg-gradient-to-r from-[#b45309] via-[#d97706] to-[#f59e0b]" />
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 12% 50%, white 0%, transparent 38%), radial-gradient(circle at 88% 28%, white 0%, transparent 32%)',
            }}
          />

          <div className="relative flex flex-col gap-4 px-4 py-4 sm:px-5 sm:py-5 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/15 backdrop-blur">
                <Building2 size={24} className="text-white" strokeWidth={2.25} />
              </div>
              <div className="min-w-0">
                <span className="mb-1.5 inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  {pt('badge', 'Action required')}
                </span>
                <h3 className="text-[15px] font-bold leading-snug text-white sm:text-[16px]">{title}</h3>
                <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-white/90">{description}</p>
                <div className="mt-2.5 flex flex-wrap gap-3">
                  {[
                    { icon: CreditCard, text: pt('pillBilling', 'Billing & plans') },
                    { icon: Users, text: pt('pillWorkspace', 'Team workspace') },
                    { icon: Shield, text: pt('pillAccess', 'Full access') },
                  ].map(({ icon: Icon, text }) => (
                    <span
                      key={text}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/90"
                    >
                      <Icon size={11} />
                      {text}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="shrink-0 lg:pl-2">
              <Button
                variant="secondary"
                size="md"
                className="!bg-white !text-[#92400e] hover:!bg-white/95 !border-white/30 shadow-sm w-full sm:w-auto"
                onClick={() => setModalOpen(true)}
              >
                {ctaLabel}
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <BusinessProfileSetupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleComplete}
        bt={bt}
      />
    </>
  );
};

export default BusinessProfileIncompleteBanner;
