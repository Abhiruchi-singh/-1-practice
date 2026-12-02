import { useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import marketingService from '../../../services/marketingService';
import { useTenantDefaults } from '../../../stores/tenantDefaultsStore';
import { sanitizeDigits } from '../../../constants/countryCodes';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { TAB_PANEL_CLASS } from '../constants/layoutClasses';
import { createInitialAddContactForm } from '../constants/contactFormOptions';
import { buildAddContactPayload, validateContactForm } from '../utils/contactForm';
import { formatAllContactsText } from '../utils/allContactsText';
import useContactFormState from '../hooks/useContactFormState';
import { TabPanelHeader, TabPanelFooter } from '../components/TabPanel';
import { ContactDetailsFormFields } from '../components/ContactFormFields';

const AddCustomerView = ({ onCancel, onSuccess, suggestedTags = [] }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const popup = useFeedbackPopup();
  const tenantDefaults = useTenantDefaults();
  const phoneCountryCode = sanitizeDigits(tenantDefaults.phoneCountryCode);

  const {
    formData,
    dateLocale,
    dobMaxDate,
    dobMinDate,
    updateField,
    handleDateOfBirthChange,
  } = useContactFormState(() =>
    createInitialAddContactForm({ countryCode: phoneCountryCode }),
  );

  const [saving, setSaving] = useState(false);

  // Keep dialing code in sync with Zustand defaults until the user starts typing a number.
  useEffect(() => {
    if (!phoneCountryCode) return;
    if (String(formData.contactNumber || '').trim()) return;
    if (sanitizeDigits(formData.countryCode) === phoneCountryCode) return;
    updateField('countryCode', phoneCountryCode);
  }, [phoneCountryCode, formData.contactNumber, formData.countryCode, updateField]);

  const handleSubmit = async () => {
    if (!validateContactForm(formData, popup, t)) return;
    try {
      setSaving(true);
      const res = await marketingService.addContact(buildAddContactPayload(formData));
      if (res.responseCode === '00') {
        popup.success(ac('form.toastContactAdded'));
        onSuccess();
      } else {
        popup.error(res.responseMessage || ac('form.toastAddFailed'));
      }
    } catch {
      popup.error(ac('form.toastAddFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${TAB_PANEL_CLASS} flex flex-col h-full`}>
      <TabPanelHeader
        icon={<UserPlus size={18} />}
        title={ac('form.newContact')}
        subtitle={ac('form.newContactHint')}
        onClose={onCancel}
      />
      <div className="px-4 py-3 flex-1 min-h-0 overflow-y-auto">
        <ContactDetailsFormFields
          variant="add"
          formData={formData}
          updateField={updateField}
          onDateOfBirthChange={handleDateOfBirthChange}
          suggestedTags={suggestedTags}
          dateLocale={dateLocale}
          dobMinDate={dobMinDate}
          dobMaxDate={dobMaxDate}
          dobPanelId="add-contact-dob-picker"
        />
      </div>
      <TabPanelFooter>
        <div className="flex items-center justify-between w-full gap-3">
          <p className="text-[11px] text-[#94a3b8] hidden sm:block">
            <span className="text-[#f15c6d]">*</span> {ac('form.requiredFields')}
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="h-9 px-4 text-[12px] font-medium text-[#667781] hover:text-[#111b21] hover:bg-[#f0f2f5] rounded-lg transition-colors disabled:opacity-60"
            >
              {ac('form.cancel')}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-2 h-9 px-5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[12px] font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? ac('form.saving') : ac('form.saveContact')}
            </button>
          </div>
        </div>
      </TabPanelFooter>
    </div>
  );
};

export default AddCustomerView;
