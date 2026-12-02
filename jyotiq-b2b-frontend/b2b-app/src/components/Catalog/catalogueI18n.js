import { useMemo, useCallback } from 'react';
import { useLanguage } from '../../i18n';
import { CATALOG_CONFIG, getCatalogConfig } from './catalogConfig';

const TYPE_KEYS = ['default', 'astrologer', 'doctor', 'restaurant', 'ecommerce'];

/**
 * Replace `{name}`-style placeholders in catalogue strings.
 */
export function formatCatalogueString(template, vars) {
  if (!template || typeof template !== 'string' || !vars) return template;
  let s = template;
  for (const [k, v] of Object.entries(vars)) {
    s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

export function useCatalogueCopy(providerType) {
  const { t } = useLanguage();
  const cfg = useMemo(() => getCatalogConfig(providerType), [providerType]);
  const typeKey = useMemo(() => {
    if (providerType && CATALOG_CONFIG[providerType]) return providerType;
    return 'default';
  }, [providerType]);

  const tx = useCallback(
    (key, fallback) => t(`catalogue.${key}`, fallback),
    [t],
  );

  const labels = useMemo(() => {
    const next = { ...cfg };
    const stringKeys = [
      'providerLabel',
      'providerAddModalLabel',
      'providersLabel',
      'addProviderText',
      'noProvidersText',
      'noProvidersSubText',
      'deleteProviderTitle',
      'selectProviderHint',
      'itemLabel',
      'itemsLabel',
      'addItemText',
      'noItemsText',
      'itemNamePlaceholder',
      'itemImageLabel',
      'itemCategoryPlaceholder',
      'saveItemText',
      'optionLabel',
      'optionsLabel',
      'addOptionText',
      'noOptionsText',
      'optionLabelPlaceholder',
      'optionPriceLabel',
      'saveOptionText',
      'providerNamePlaceholder',
      'experienceInfoLabel',
      'experienceInfoPlaceholder',
      'specializationsLabel',
      'specializationsPlaceholder',
      'saveProviderText',
    ];
    for (const key of stringKeys) {
      if (typeof cfg[key] === 'string') {
        next[key] = t(`catalogue.types.${typeKey}.${key}`, cfg[key]);
      }
    }
    return next;
  }, [t, typeKey, cfg]);

  const tf = useCallback(
    (key, vars, fallback) => formatCatalogueString(t(`catalogue.${key}`, fallback), vars),
    [t],
  );

  return { t, tx, tf, labels, cfg, typeKey };
}
