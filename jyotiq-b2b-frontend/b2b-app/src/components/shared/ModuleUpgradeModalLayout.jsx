import React from 'react';
import { ArrowRight, Check, Loader2, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import ModulePricingBreakdown from './ModulePricingBreakdown.jsx';

const THEMES = {
  catalog: {
    bar: 'from-[#1d4ed8] via-[#3b82f6] to-[#60a5fa]',
    accent: '#1d4ed8',
    accentLight: 'bg-blue-50 text-blue-700 border-blue-100',
    iconWrap: 'bg-blue-50 text-blue-600 ring-blue-100',
    check: 'text-blue-600 bg-blue-50',
    cta: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
    panel: 'bg-slate-50/70',
  },
  email: {
    bar: 'from-[#6d28d9] via-[#8b5cf6] to-[#a78bfa]',
    accent: '#7c3aed',
    accentLight: 'bg-violet-50 text-violet-700 border-violet-100',
    iconWrap: 'bg-violet-50 text-violet-600 ring-violet-100',
    check: 'text-violet-600 bg-violet-50',
    cta: 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/25',
    panel: 'bg-slate-50/70',
  },
  analytics: {
    bar: 'from-[#0f766e] via-[#14b8a6] to-[#2dd4bf]',
    accent: '#0f766e',
    accentLight: 'bg-teal-50 text-teal-700 border-teal-100',
    iconWrap: 'bg-teal-50 text-teal-600 ring-teal-100',
    check: 'text-teal-600 bg-teal-50',
    cta: 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/25',
    panel: 'bg-slate-50/70',
  },
  footer: {
    bar: 'from-[#1d4ed8] via-[#3b82f6] to-[#60a5fa]',
    accent: '#1d4ed8',
    accentLight: 'bg-blue-50 text-blue-700 border-blue-100',
    iconWrap: 'bg-blue-50 text-blue-600 ring-blue-100',
    check: 'text-blue-600 bg-blue-50',
    cta: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
    panel: 'bg-slate-50/70',
  },
  watermark: {
    bar: 'from-[#d97706] via-[#f59e0b] to-[#fbbf24]',
    accent: '#d97706',
    accentLight: 'bg-amber-50 text-amber-800 border-amber-100',
    iconWrap: 'bg-amber-50 text-amber-600 ring-amber-100',
    check: 'text-amber-600 bg-amber-50',
    cta: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25',
    panel: 'bg-slate-50/70',
  },
  language: {
    bar: 'from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]',
    accent: '#1d4ed8',
    accentLight: 'bg-blue-50 text-blue-700 border-blue-100',
    iconWrap: 'bg-blue-50 text-blue-600 ring-blue-100',
    check: 'text-blue-600 bg-blue-50',
    cta: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
    panel: 'bg-slate-50/70',
  },
  sms: {
    bar: 'from-[#1d4ed8] via-[#2563eb] to-[#60a5fa]',
    accent: '#1d4ed8',
    accentLight: 'bg-blue-50 text-blue-700 border-blue-100',
    iconWrap: 'bg-blue-50 text-blue-600 ring-blue-100',
    check: 'text-blue-600 bg-blue-50',
    cta: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
    panel: 'bg-slate-50/70',
  },
};

const ModuleUpgradeModalLayout = ({
  open,
  onClose,
  processing,
  theme = 'catalog',
  titleId,
  closeLabel,
  badge,
  title,
  subtitle,
  unlockTitle,
  benefits = [],
  benefitIcons = [],
  motivation,
  buyNowLabel,
  processingLabel,
  laterLabel,
  pricing,
  pricingLoading,
  pricingError,
  onRetryPricing,
  checkoutError,
  onStartPurchase,
  icon: Icon,
  zIndex = 1000,
}) => {
  const styles = THEMES[theme] ?? THEMES.catalog;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-5"
          style={{ zIndex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            disabled={processing}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative z-10 w-full max-w-[680px] overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-900/20 ring-1 ring-slate-200/80"
            initial={{ scale: 0.97, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            {/* Top accent */}
            <div className={`h-1 bg-gradient-to-r ${styles.bar}`} />

            {/* Header */}
            <div className="relative px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={processing}
                className="absolute top-4 right-4 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                <X size={15} strokeWidth={2.5} />
              </button>

              <div className="flex items-start gap-3.5 pr-8">
                <div
                  className={`w-11 h-11 shrink-0 rounded-xl ring-1 flex items-center justify-center ${styles.iconWrap}`}
                >
                  <Icon size={22} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest ${styles.accentLight}`}
                  >
                    <Sparkles size={9} strokeWidth={2.5} />
                    {badge}
                  </span>
                  <h2
                    id={titleId}
                    className="mt-1.5 text-lg sm:text-xl font-bold text-slate-900 leading-snug tracking-tight"
                  >
                    {title}
                  </h2>
                  <p className="mt-1 text-[13px] text-slate-500 leading-relaxed line-clamp-2">
                    {subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
              {/* Benefits */}
              <div className="px-5 sm:px-6 py-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">
                  {unlockTitle}
                </p>
                <ul className="space-y-2">
                  {benefits.map((text, index) => {
                    const BenefitIcon = benefitIcons[index] || Check;
                    return (
                      <li key={text} className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${styles.check}`}
                        >
                          <BenefitIcon size={10} strokeWidth={2.5} />
                        </span>
                        <span className="text-[12px] text-slate-600 leading-snug">{text}</span>
                      </li>
                    );
                  })}
                </ul>
                {motivation ? (
                  <p className="mt-3.5 pt-3.5 border-t border-slate-100 text-[11px] text-slate-400 leading-relaxed italic">
                    {motivation}
                  </p>
                ) : null}
              </div>

              {/* Pricing + actions */}
              <div className={`px-5 sm:px-6 py-4 flex flex-col ${styles.panel}`}>
                <ModulePricingBreakdown
                  pricing={pricing}
                  loading={pricingLoading}
                  error={pricingError}
                  onRetry={onRetryPricing}
                  theme={theme}
                  embedded
                />

                {checkoutError ? (
                  <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-600 leading-relaxed">
                    {checkoutError}
                  </p>
                ) : null}

                <div className="mt-auto space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={onStartPurchase}
                    className={`group w-full h-10 rounded-xl text-[13px] font-semibold text-white shadow-lg active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 ${styles.cta}`}
                  >
                    {processing ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        {processingLabel}
                      </>
                    ) : (
                      <>
                        {buyNowLabel}
                        <ArrowRight
                          size={15}
                          strokeWidth={2.5}
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={onClose}
                    className="w-full h-8 rounded-xl text-[12px] font-medium text-slate-400 hover:text-slate-600 hover:bg-white/80 transition-colors disabled:opacity-50"
                  >
                    {laterLabel}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ModuleUpgradeModalLayout;
