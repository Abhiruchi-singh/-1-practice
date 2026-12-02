import { useState, useMemo, useCallback } from 'react';
import { useLanguage } from '../../../i18n';
import { useTenantDefaults } from '../../../stores/tenantDefaultsStore';
import { parseISODate, toISODateLocal } from '../../Catalogue3/OfferDatePicker.jsx';

const TENANT_DATE_LOCALES = {
  BR: 'pt-BR',
  IN: 'en-IN',
  US: 'en-US',
  PT: 'pt-PT',
};

/**
 * @param {object|(() => object)} initialFormData - form object or lazy initializer
 */
const useContactFormState = (initialFormData) => {
  const { language } = useLanguage();
  const tenantDefaults = useTenantDefaults();
  const [formData, setFormData] = useState(() =>
    typeof initialFormData === 'function' ? initialFormData() : initialFormData,
  );

  const dateLocale = useMemo(() => {
    const byTenant = TENANT_DATE_LOCALES[tenantDefaults.countryCode];
    if (byTenant) return byTenant;
    const map = { en: 'en-IN', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };
    return map[language] || undefined;
  }, [language, tenantDefaults.countryCode]);

  const dobMaxDate = useMemo(() => toISODateLocal(new Date()), []);
  const dobMinDate = useMemo(() => {
    const min = new Date();
    min.setFullYear(min.getFullYear() - 120);
    return toISODateLocal(min);
  }, []);

  const updateField = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleDateOfBirthChange = (dateOfBirth) => {
    setFormData((prev) => {
      const next = { ...prev, dateOfBirth };
      const dob = parseISODate(dateOfBirth);
      if (dob) {
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const hasNotHadBirthdayYet =
          today.getMonth() < dob.getMonth()
          || (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate());
        if (hasNotHadBirthdayYet) age -= 1;
        if (age > 0) next.age = String(age);
      }
      return next;
    });
  };

  return {
    formData,
    setFormData,
    dateLocale,
    dobMaxDate,
    dobMinDate,
    updateField,
    handleDateOfBirthChange,
    tenantDefaults,
  };
};

export default useContactFormState;
