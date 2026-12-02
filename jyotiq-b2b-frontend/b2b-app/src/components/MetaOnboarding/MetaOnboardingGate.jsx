import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  MessageCircle,
  Megaphone,
  Sparkles,
  ShieldCheck,
  Zap,
  Headphones,
} from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { Button, Card } from '../ui';
import FacebookIcon from './FacebookIcon.jsx';
import { useLanguage } from '../../i18n';

const BENEFITS = [
  { icon: MessageCircle, key: 'benefitTemplates', fallback: 'Create WhatsApp message templates' },
  { icon: Megaphone, key: 'benefitCampaigns', fallback: 'Launch campaigns to thousands of customers' },
  { icon: Sparkles, key: 'benefitReach', fallback: 'Reach clients on the app they use every day' },
  { icon: ShieldCheck, key: 'benefitOfficial', fallback: 'Official Meta & WhatsApp Business connection' },
];

const MetaOnboardingGate = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const gt = (key, fallback) => {
    const v = t(`metaOnboardingGate.${key}`);
    return v && v !== `metaOnboardingGate.${key}` ? v : fallback;
  };

  return (
    <PageWrapper
      title={gt('pageTitle', 'Unlock WhatsApp Marketing')}
      subtitle={gt('pageSubtitle', 'Complete Meta onboarding to access templates and campaigns')}
      icon={FacebookIcon}
    >
      <div className="flex-1 overflow-y-auto bg-[#f0f2f5] p-3 sm:p-5">
        <div className="max-w-[720px] mx-auto space-y-4">
          <Card padding="none" className="border-[#e9edef] shadow-sm overflow-hidden">
            <div className="relative px-5 py-6 sm:px-8 sm:py-8 bg-gradient-to-br from-[#1877F2] via-[#1d4ed8] to-[#7c3aed] text-white overflow-hidden">
              <div
                className="absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 20% 20%, white 0%, transparent 45%), radial-gradient(circle at 80% 80%, white 0%, transparent 40%)',
                }}
              />
              <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center shrink-0">
                  <FacebookIcon size={32} colored />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/80 mb-1">
                    {gt('eyebrow', 'One quick setup away')}
                  </p>
                  <h2 className="text-[20px] sm:text-[22px] font-bold leading-tight tracking-tight text-white">
                    {gt('headline', 'Your WhatsApp marketing tools are ready for you')}
                  </h2>
                  <p className="text-[13px] text-white/90 mt-2 leading-relaxed max-w-lg">
                    {gt(
                      'description',
                      'Connect your business with Meta to send professional WhatsApp templates and run marketing campaigns — built for astrology, real estate, and service businesses like yours.',
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-5 sm:px-8 sm:py-6 bg-white">
              <p className="text-[12px] font-semibold text-[#111b21] mb-3">
                {gt('benefitsTitle', 'What you unlock after onboarding')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
                {BENEFITS.map(({ icon: Icon, key, fallback }) => (
                  <div
                    key={key}
                    className="flex items-start gap-2.5 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3 py-2.5"
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center shrink-0">
                      <Icon size={15} className="text-[#1d4ed8]" />
                    </span>
                    <p className="text-[12px] font-medium text-[#111b21] leading-snug pt-1">
                      {gt(key, fallback)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#e9edef] bg-[#fafbfc] px-4 py-3 mb-5">
                <p className="text-[11px] font-semibold text-[#667781] mb-2">
                  {gt('pathsTitle', 'Choose what works best for you')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-[#111b21]">
                    <Headphones size={14} className="text-[#7c3aed] shrink-0" />
                    <span>{gt('pathManual', 'Manual — our executive team helps you')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#111b21]">
                    <Zap size={14} className="text-[#1877F2] shrink-0" />
                    <span>{gt('pathAuto', 'Automated — connect via Meta signup')}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1 sm:flex-none shadow-md"
                  onClick={() => navigate('/dashboard/meta-onboarding')}
                >
                  {gt('ctaPrimary', 'Complete Meta onboarding')}
                  <ArrowRight size={15} className="ml-1" />
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('/dashboard/dashboard-view')}
                >
                  {gt('ctaSecondary', 'Back to dashboard')}
                </Button>
              </div>
            </div>
          </Card>

          <p className="text-center text-[11px] text-[#8696a0] px-4">
            {gt('footerNote', 'Setup usually takes just a few minutes. Our team is here if you need help.')}
          </p>
        </div>
      </div>
    </PageWrapper>
  );
};

export default MetaOnboardingGate;
