import { useCallback } from 'react';
import { useLanguage } from '../../i18n';

export function formatCatalogue2String(template, vars) {
  if (!template || typeof template !== 'string' || !vars) return template ?? '';
  let s = template;
  for (const [k, v] of Object.entries(vars)) {
    s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** @param {string} key - key under catalogue2.* */
export function useCatalogue2T() {
  const { t } = useLanguage();

  return useCallback(
    (key, fallback, vars) => {
      const raw = t(`catalogue2.${key}`, fallback ?? '');
      return vars ? formatCatalogue2String(raw, vars) : raw;
    },
    [t],
  );
}

export function formatCatalogue2Duration(mins, tx) {
  const m = Number(mins);
  if (!m || m <= 0) return '—';
  if (m < 60) return tx('durationMin', '{n} min', { n: m });
  const hrs = m / 60;
  if (Number.isInteger(hrs)) return tx('durationHr', '{n} hr', { n: hrs });
  return tx('durationHrs', '{n} hrs', { n: hrs.toFixed(1) });
}

export function catalogue2StatusLabel(status, tx) {
  const s = String(status || 'ACTIVE').toUpperCase();
  if (s === 'ACTIVE') return tx('statusActive', 'ACTIVE');
  if (s === 'INACTIVE') return tx('statusInactive', 'INACTIVE');
  return status;
}
