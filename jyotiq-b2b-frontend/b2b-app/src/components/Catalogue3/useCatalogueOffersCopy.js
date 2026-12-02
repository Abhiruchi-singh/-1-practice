import { useCallback } from 'react';
import { useLanguage } from '../../i18n';
import { formatCatalogueString } from '../Catalog/catalogueI18n';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

export function useCatalogueOffersCopy() {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';

  const tx = useCallback(
    (key, fallback) => t(`catalogue.offers.${key}`, fallback),
    [t],
  );

  const tf = useCallback(
    (key, vars, fallback) => formatCatalogueString(t(`catalogue.offers.${key}`, fallback), vars),
    [t],
  );

  const tc = useCallback(
    (key, fallback) => t(`catalogue.${key}`, fallback),
    [t],
  );

  return { t, tx, tf, tc, language, dateLocale };
}
