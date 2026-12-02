import { useState, useEffect } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import {
  buildEditContactPayload,
  contactToFormData,
  validateContactForm,
} from '../utils/contactForm';
import { formatAllContactsText } from '../utils/allContactsText';
import useContactFormState from '../hooks/useContactFormState';
import { TabPanelHeader, TabPanelFooter } from '../components/TabPanel';
import { ContactDetailsFormFields } from '../components/ContactFormFields';

const EditContactView = ({ contact, onCancel, onSuccess, suggestedTags = [] }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const popup = useFeedbackPopup();
  const {
    formData,
    setFormData,
    dateLocale,
    dobMaxDate,
    dobMinDate,
    updateField,
    handleDateOfBirthChange,
  } = useContactFormState(contactToFormData(contact));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData(contactToFormData(contact));
  }, [contact, setFormData]);

  const handleSubmit = async () => {
    if (!validateContactForm(formData, popup, t)) return;
    try {
      setSaving(true);
      await onSuccess(buildEditContactPayload(contact.id, formData));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden">
      <TabPanelHeader
        icon={<Pencil size={20} />}
        title={ac('form.editContact')}
        subtitle={ac('form.editContactHint')}
        onClose={onCancel}
      />

      <div className="overflow-y-auto overscroll-contain max-h-[calc(92vh-9.5rem)] p-5 space-y-4">
        <ContactDetailsFormFields
          formData={formData}
          updateField={updateField}
          onDateOfBirthChange={handleDateOfBirthChange}
          suggestedTags={suggestedTags}
          dateLocale={dateLocale}
          dobMinDate={dobMinDate}
          dobMaxDate={dobMaxDate}
          dobPanelId={`edit-contact-dob-picker-${contact.id}`}
        />
      </div>

      <TabPanelFooter>
        <button type="button" onClick={onCancel} disabled={saving} className="px-4 py-2 text-[13px] text-[#667781] hover:text-[#111b21] transition-colors disabled:opacity-60">
          {ac('form.cancel')}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="flex items-center gap-2 h-9 px-5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[13px] font-semibold transition-colors disabled:opacity-60"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {saving ? ac('form.saving') : ac('form.saveChanges')}
        </button>
      </TabPanelFooter>
    </div>
  );
};

export default EditContactView;
