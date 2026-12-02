import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../i18n';

/** Same meta as AppTopNav — keep in sync for consistent language UI. */
const LANGUAGE_META = {
  en: { flagCode: 'us', label: 'English', nativeName: 'English' },
  hi: { flagCode: 'in', label: 'Hindi', nativeName: 'हिन्दी' },
  pt: { flagCode: 'br', label: 'Portuguese', nativeName: 'Português' },
  es: { flagCode: 'es', label: 'Spanish', nativeName: 'Español' },
};

const getFlagSrc = (flagCode) => `https://flagcdn.com/w40/${flagCode}.png`;

/**
 * Language dropdown for the influencer portal.
 * Mirrors AppTopNav language UI; influencer routes are outside EntitlementsProvider,
 * so premium language gating is intentionally omitted — all locales are selectable.
 */
const InfluencerLanguageSwitcher = () => {
  const { t, language, setLanguage, languages } = useLanguage();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const currentLangMeta = LANGUAGE_META[language] || LANGUAGE_META.en;

  useEffect(() => {
    const handleClick = () => setIsLangOpen(false);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const handleLangClick = (lang) => {
    setLanguage(lang);
    setIsLangOpen(false);
  };

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setIsLangOpen((v) => !v)}
        className={`flex h-9 items-center gap-1.5 rounded-lg pl-1.5 pr-2 transition-colors ${
          isLangOpen
            ? 'bg-slate-100 text-slate-900'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
        title={t('topNav.language')}
        aria-expanded={isLangOpen}
        aria-haspopup="listbox"
      >
        <img
          src={getFlagSrc(currentLangMeta.flagCode)}
          alt={currentLangMeta.label}
          className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
        />
        <span className="hidden text-[12px] font-medium leading-none sm:block">
          {currentLangMeta.nativeName}
        </span>
        <span className="text-[12px] font-medium leading-none sm:hidden">
          {currentLangMeta.label}
        </span>
        <ChevronDown
          size={13}
          strokeWidth={2}
          className={`text-slate-400 transition-transform ${isLangOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isLangOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_-12px_rgba(15,23,42,0.2)]"
            role="listbox"
            aria-label={t('topNav.selectLanguage')}
          >
            <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5">
              <Globe size={14} className="text-slate-400" />
              <p className="text-[13px] font-semibold text-slate-800">
                {t('topNav.selectLanguage')}
              </p>
            </div>
            <div className="space-y-0.5 p-1.5">
              {languages.map((lang) => {
                const meta = LANGUAGE_META[lang];
                const isActive = lang === language;

                return (
                  <button
                    key={lang}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => handleLangClick(lang)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? 'bg-slate-50 text-[#1d4ed8]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={getFlagSrc(meta.flagCode)}
                      alt=""
                      className="h-4 w-[22px] shrink-0 rounded-sm object-cover ring-1 ring-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold leading-tight">
                        {meta.label}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {meta.nativeName}
                      </p>
                    </div>
                    {isActive && (
                      <Check size={14} className="shrink-0 text-[#1d4ed8]" strokeWidth={2.5} />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InfluencerLanguageSwitcher;
