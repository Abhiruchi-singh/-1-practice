import React from 'react';
import { Headphones, Zap, CheckCircle2 } from 'lucide-react';
import { Badge } from '../ui';
import FacebookIcon from './FacebookIcon.jsx';

const MANUAL_STEPS = ['manualStep1', 'manualStep2', 'manualStep3'];
const AUTO_STEPS = ['autoStep1', 'autoStep2', 'autoStep3'];

const MANUAL_DEFAULTS = [
  'Fill in your business details below',
  'Submit to our executive team',
  'We connect Facebook & WhatsApp for you',
];

const AUTO_DEFAULTS = [
  'Click Start Meta Signup below',
  'Log in with your Facebook account',
  'Meta verifies and connects WhatsApp',
];

/**
 * Compact hero header for Manual / Automated onboarding tabs.
 */
const OnboardingTabHero = ({ variant, mt, children }) => {
  const isManual = variant === 'manual';
  const stepKeys = isManual ? MANUAL_STEPS : AUTO_STEPS;
  const stepDefaults = isManual ? MANUAL_DEFAULTS : AUTO_DEFAULTS;

  return (
    <div className="space-y-3">
      <div
        className={`rounded-xl border overflow-hidden ${
          isManual
            ? 'border-[#ddd6fe] bg-gradient-to-br from-[#faf5ff] via-white to-white'
            : 'border-[#bfdbfe] bg-gradient-to-br from-[#eff6ff] via-white to-white'
        }`}
      >
        <div className="px-4 py-3 flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              isManual ? 'bg-[#7c3aed] text-white' : 'bg-white border border-[#e9edef]'
            }`}
          >
            {isManual ? <Headphones size={20} /> : <FacebookIcon size={26} className="text-[#1d4ed8]" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-[14px] font-semibold text-[#111b21]">
                {isManual
                  ? mt('manualTabTitle', 'Manual Onboarding')
                  : mt('automatedTabTitle', 'Automated Onboarding')}
              </h2>
              {isManual ? (
                <Badge variant="violet" size="sm">
                  {mt('recommended', 'Recommended')}
                </Badge>
              ) : (
                <Badge variant="brand" size="sm">
                  {mt('autoBadge', 'Meta Official')}
                </Badge>
              )}
            </div>
            <p className={`text-[11px] font-semibold mt-0.5 ${isManual ? 'text-[#7c3aed]' : 'text-[#1877F2]'}`}>
              {isManual
                ? mt('assistedSubtitle', 'Through Executive Team')
                : mt('selfSubtitle', 'Through Meta Official Embedded Signup')}
            </p>
            <p className="text-[11px] text-[#667781] mt-1 leading-relaxed">
              {isManual
                ? mt('manualTabDescShort', 'No tech skills needed — share basic details and our team handles the rest.')
                : mt('automatedTabDescShort', 'Connect WhatsApp yourself using Meta’s secure official signup page.')}
            </p>
          </div>
          {!isManual && (
            <Zap size={16} className="text-[#1877F2] shrink-0 mt-0.5 opacity-60 hidden sm:block" aria-hidden />
          )}
        </div>

        <div className="px-4 pb-3 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          {stepKeys.map((key, i) => (
            <div
              key={key}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[10px] font-medium leading-snug ${
                isManual ? 'bg-[#f5f3ff]/80 text-[#5b21b6]' : 'bg-[#eff6ff]/80 text-[#1e40af]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold ${
                  isManual ? 'bg-[#7c3aed] text-white' : 'bg-[#1877F2] text-white'
                }`}
              >
                {i + 1}
              </span>
              {mt(key, stepDefaults[i])}
            </div>
          ))}
        </div>
      </div>

      {children}

      <p className="flex items-center justify-center gap-1.5 text-[10px] text-[#8696a0]">
        <CheckCircle2 size={11} className="shrink-0" />
        {isManual
          ? mt('manualFooterHint', 'Your data is saved securely and reviewed by our executive team.')
          : mt('autoFooterHint', 'Powered by Meta — your login stays on Facebook’s official page.')}
      </p>
    </div>
  );
};

export default OnboardingTabHero;
