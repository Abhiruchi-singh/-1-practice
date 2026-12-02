import { useCallback } from 'react';
import { useLanguage } from '../../i18n';

export function useDesignStudioT() {
  const { t } = useLanguage();
  return useCallback((key, fallback) => t(`designStudio.${key}`, fallback ?? ''), [t]);
}
