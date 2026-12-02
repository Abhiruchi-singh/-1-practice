import { useCallback } from 'react';
import { useLanguage } from '../../i18n';

export function formatCatalogue3String(template, vars) {
  if (!template || typeof template !== 'string' || !vars) return template ?? '';
  let s = template;
  for (const [k, v] of Object.entries(vars)) {
    s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** @param {string} key - key under catalogue3.* */
export function useCatalogue3T() {
  const { t } = useLanguage();

  return useCallback(
    (key, fallback, vars) => {
      const raw = t(`catalogue3.${key}`, fallback ?? '');
      return vars ? formatCatalogue3String(raw, vars) : raw;
    },
    [t],
  );
}

/** Count badge unit next to a number (e.g. "3 sub-services"). */
export function catalogue3CountUnit(tx, count, singularKey, pluralKey) {
  const n = Number(count) || 0;
  return n === 1 ? tx(singularKey) : tx(pluralKey);
}
