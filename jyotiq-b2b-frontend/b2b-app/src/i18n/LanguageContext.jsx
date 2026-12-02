import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import en from './translations/en';
import hi from './translations/hi';
import pt from './translations/pt';
import es from './translations/es';

const TRANSLATIONS = { en, hi, pt, es };
const STORAGE_KEY = 'jq_app_language';
const DEFAULT_LANG = 'en';

// Font stack per language — Hindi gets Hind for proper Devanagari rendering
const FONT_MAP = {
  en: "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  hi: "'Hind', 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  pt: "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  es: "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
};

const LanguageContext = createContext(null);

function getNestedValue(obj, keyPath) {
  return keyPath.split('.').reduce((acc, key) => {
    if (acc == null) return undefined;
    return acc[key];
  }, obj);
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && TRANSLATIONS[saved] ? saved : DEFAULT_LANG;
    } catch {
      return DEFAULT_LANG;
    }
  });

  const applyFont = useCallback((lang) => {
    const font = FONT_MAP[lang] || FONT_MAP[DEFAULT_LANG];
    document.documentElement.style.setProperty('--font-primary', font);
    document.documentElement.setAttribute('data-lang', lang);
  }, []);

  useEffect(() => {
    applyFont(language);
  }, [language, applyFont]);

  const setLanguage = useCallback((lang) => {
    if (!TRANSLATIONS[lang]) return;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage unavailable — still update in-memory state
    }
    setLanguageState(lang);
    applyFont(lang);
  }, [applyFont]);

  const t = useCallback((key, fallback) => {
    // Try current language first
    const currentTranslations = TRANSLATIONS[language] || TRANSLATIONS[DEFAULT_LANG];
    const value = getNestedValue(currentTranslations, key);
    if (typeof value === 'string') return value;

    // Fall back to English
    if (language !== DEFAULT_LANG) {
      const enValue = getNestedValue(TRANSLATIONS[DEFAULT_LANG], key);
      if (typeof enValue === 'string') return enValue;
    }

    return fallback !== undefined ? fallback : key;
  }, [language]);

  const value = {
    language,
    setLanguage,
    t,
    languages: Object.keys(TRANSLATIONS),
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
};

export default LanguageContext;
