import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, Megaphone, Sparkles, X } from 'lucide-react';
import { Button } from '../ui';
import FacebookIcon from './FacebookIcon.jsx';
import tenantService from '../../services/tenantService.js';
import { useLanguage } from '../../i18n';
import {
  isMetaOnboardingComplete,
  syncStoredBusinessFromTenantResponse,
} from '../../utils/metaOnboardingAccess.js';

const DISMISS_KEY = 'metaOnboardingPromoDismissed';

const MetaOnboardingPromoBanner = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const pt = (key, fallback) => {
    const v = t(`metaOnboardingPromo.${key}`);
    return v && v !== `metaOnboardingPromo.${key}` ? v : fallback;
  };

  const [hidden, setHidden] = useState(false);
  const [complete, setComplete] = useState(() => isMetaOnboardingComplete());
  const [checking, setChecking] = useState(!complete);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1' && !isMetaOnboardingComplete()) {
        setHidden(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    tenantService
      .getBusinessAccount()
      .then((res) => {
        const business = syncStoredBusinessFromTenantResponse(res?.data);
        if (cancelled) return;
        const done = isMetaOnboardingComplete(business);
        setComplete(done);
        if (done) {
          setHidden(true);
          try {
            sessionStorage.removeItem(DISMISS_KEY);
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {
        if (!cancelled) setComplete(isMetaOnboardingComplete());
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const dismiss = () => {
    setHidden(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  if (checking || complete || hidden) return null;

  return (
    <div className="shrink-0 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#bfdbfe] shadow-[0_8px_30px_-12px_rgba(29,78,216,0.35)]">
        <div className="absolute inset-0 bg-gradient-to-r from-[#1877F2] via-[#1d4ed8] to-[#6366f1]" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 10% 50%, white 0%, transparent 35%), radial-gradient(circle at 90% 30%, white 0%, transparent 30%)',
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <button
            type="button"
            onClick={dismiss}
            className="absolute top-3 right-3 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={pt('dismiss', 'Dismiss')}
          >
            <X size={16} />
          </button>

          <div className="flex items-start gap-3 pr-8 lg:pr-0 lg:flex-1 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur border border-white/20 flex items-center justify-center shrink-0">
              <FacebookIcon size={28} colored />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wide text-white">
                  <Sparkles size={10} />
                  {pt('badge', 'WhatsApp Marketing')}
                </span>
              </div>
              <h3 className="text-[15px] sm:text-[16px] font-bold text-white leading-snug">
                {pt('title', 'Complete Meta onboarding to unlock WhatsApp marketing')}
              </h3>
              <p className="text-[12px] text-white/85 mt-1 leading-relaxed max-w-xl">
                {pt(
                  'subtitle',
                  'Set up once to create templates, run campaigns, and message customers on WhatsApp — the channel they trust most.',
                )}
              </p>
              <div className="flex flex-wrap gap-3 mt-2.5">
                {[
                  { icon: MessageCircle, text: pt('pillTemplates', 'Templates') },
                  { icon: Megaphone, text: pt('pillCampaigns', 'Campaigns') },
                  { icon: Sparkles, text: pt('pillGrowth', 'More reach') },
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
              size="sm"
              className="w-full lg:w-auto bg-white text-[#1d4ed8] hover:bg-white/95 border-0 font-semibold shadow-md"
              onClick={() => navigate('/dashboard/meta-onboarding')}
            >
              {pt('cta', 'Complete setup')}
              <ArrowRight size={14} className="ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetaOnboardingPromoBanner;
