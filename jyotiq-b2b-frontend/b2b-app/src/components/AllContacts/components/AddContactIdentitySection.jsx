import OfferDatePicker from '../../Catalogue3/OfferDatePicker';
import { useLanguage } from '../../../i18n';
import { formatAllContactsText } from '../utils/allContactsText';
import ContactProfilePhotoField from './ContactProfilePhotoField';
import PhoneNumberField from './PhoneNumberField';

const inputClass =
  'w-full px-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[13px] text-[#111b21] placeholder:text-[#8696a0] outline-none transition-all focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10';

const Field = ({ label, required, children, className = '' }) => (
  <div className={`space-y-1 ${className}`}>
    <label className="block text-[11px] font-medium text-[#3b4a54]">
      {label}
      {required && <span className="ml-0.5 text-[#ea0038]">*</span>}
    </label>
    {children}
  </div>
);

const GENDER_OPTIONS = [
  { value: 'Male', labelKey: 'form.genderMale' },
  { value: 'Female', labelKey: 'form.genderFemale' },
  { value: 'Other', labelKey: 'form.genderOther' },
];

const GenderPills = ({ value, onChange, ac }) => (
  <div className="flex rounded-lg border border-[#e9edef] bg-[#f0f2f5] p-0.5">
    {GENDER_OPTIONS.map((option) => {
      const active = value === option.value;
      return (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex-1 rounded-md py-1.5 text-[11px] font-medium transition-all ${
            active
              ? 'bg-white text-[#111b21] shadow-sm'
              : 'text-[#667781] hover:text-[#3b4a54]'
          }`}
        >
          {ac(option.labelKey)}
        </button>
      );
    })}
  </div>
);

const AddContactIdentitySection = ({
  formData,
  updateField,
  onDateOfBirthChange,
  dateLocale,
  dobMinDate,
  dobMaxDate,
  dobPanelId,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);

  return (
    <section className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[#f0f2f5] px-3.5 py-2.5">
        <h3 className="text-[13px] font-semibold text-[#111b21]">{ac('form.sectionContact')}</h3>
        <p className="text-[10px] text-[#8696a0]">{ac('form.requiredFields')}</p>
      </div>

      <div className="p-3.5">
        <div className="grid grid-cols-[92px_1fr] items-start gap-x-3 gap-y-2.5">
          <div className="row-span-2 pt-[18px]">
            <ContactProfilePhotoField
              variant="inline"
              value={formData.profileImage}
              onChange={(profileImage) => updateField('profileImage', profileImage)}
            />
          </div>

          <Field label={ac('form.fullNameShort')} required>
            <input
              type="text"
              value={formData.contactName}
              onChange={(e) => updateField('contactName', e.target.value)}
              placeholder={ac('form.placeholderFullName')}
              className={inputClass}
              autoFocus
            />
          </Field>

          <Field label={ac('form.mobileNumberShort')} required>
            <PhoneNumberField
              compact
              countryCode={formData.countryCode}
              onCountryCodeChange={(countryCode) => updateField('countryCode', countryCode)}
              phone={formData.contactNumber}
              onPhoneChange={(contactNumber) => updateField('contactNumber', contactNumber)}
              placeholder={ac('form.mobileNumberShort')}
            />
          </Field>
        </div>

        <div className="mt-3 border-t border-[#f0f2f5] pt-3">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#8696a0]">{ac('form.optional')}</p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Field label={ac('columns.email')}>
              <input
                type="email"
                value={formData.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                placeholder="name@company.com"
                className={inputClass}
              />
            </Field>

            <Field label={ac('columns.gender')}>
              <GenderPills
                value={formData.gender}
                onChange={(gender) => updateField('gender', gender)}
                ac={ac}
              />
            </Field>

            <Field label={ac('form.dateOfBirth')}>
              <div className="[&_button]:!h-[34px] [&_button]:w-full [&_button]:rounded-lg [&_button]:border [&_button]:border-[#e9edef] [&_button]:bg-white [&_button]:px-3 [&_button]:py-2 [&_button]:text-left [&_button]:text-[13px] [&_button]:text-[#111b21] [&_button]:shadow-none [&_button]:outline-none [&_button]:transition-all [&_button]:focus:border-[#1d4ed8] [&_button]:focus:ring-2 [&_button]:focus:ring-[#1d4ed8]/10">
                <OfferDatePicker
                  value={formData.dateOfBirth}
                  onChange={onDateOfBirthChange}
                  placeholder={ac('form.placeholderDob')}
                  ariaLabel={ac('form.dateOfBirth')}
                  chooseDateLabel={ac('form.placeholderDob')}
                  minDate={dobMinDate}
                  maxDate={dobMaxDate}
                  dateLocale={dateLocale}
                  panelId={dobPanelId}
                  birthDateMode
                />
              </div>
            </Field>

            <Field label={ac('columns.age')}>
              <input
                type="number"
                min="1"
                max="120"
                value={formData.age}
                onChange={(e) => updateField('age', e.target.value)}
                placeholder={ac('form.placeholderAge')}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AddContactIdentitySection;
