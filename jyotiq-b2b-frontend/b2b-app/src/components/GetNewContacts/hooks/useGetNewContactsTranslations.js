import { useCallback } from 'react';
import { useLanguage } from '../../../i18n';

const applyReplacements = (text, replacements = {}) => {
  let result = String(text);
  Object.entries(replacements).forEach(([token, value]) => {
    result = result.replace(`{${token}}`, String(value));
  });
  return result;
};

/**
 * Scoped translator for the Get New Contacts page.
 * Keys are relative to `getNewContacts.*` in locale files.
 */
export function useGetNewContactsTranslations() {
  const { t, language } = useLanguage();

  const gt = useCallback(
    (key, replacements = {}) => applyReplacements(t(`getNewContacts.${key}`), replacements),
    [t],
  );

  const getBusinessTypeLabel = useCallback(
    (id) => t(`getNewContacts.businessTypes.${id}`),
    [t],
  );

  return {
    gt,
    getBusinessTypeLabel,
    language,
  };
}
