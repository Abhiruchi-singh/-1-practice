import { useCallback } from 'react';
import { useLanguage } from '../../i18n';

export function useCatalogDesignerT() {
  const { t } = useLanguage();
  return useCallback((key, fallback) => t(`catalogDesigner.${key}`, fallback ?? ''), [t]);
}
