import OfferDatePicker from '../../Catalogue3/OfferDatePicker';
import { useLanguage } from '../../../i18n';
import {
  ADD_CONTACT_CHANNEL_OPTIONS,
  ADD_CONTACT_DOMAIN_OPTIONS,
  ADD_CONTACT_DEVICE_OPTIONS,
  ADD_CONTACT_INCOME_RANGE_OPTIONS,
  ADD_CONTACT_LANGUAGE_OPTIONS,
  ADD_CONTACT_LIFECYCLE_OPTIONS,
  ADD_CONTACT_SOURCE_OPTIONS,
} from '../constants/contactFormOptions';
import { formatAllContactsText } from '../utils/allContactsText';
import ContactTagField from './ContactTagField';
import ContactProfilePhotoField from './ContactProfilePhotoField';
import AddContactIdentitySection from './AddContactIdentitySection';
import CollapsibleFormSection from './CollapsibleFormSection';
import FormField from './FormField';
import PhoneNumberField from './PhoneNumberField';

const GENDER_OPTIONS = [
  { value: 'Male', labelKey: 'form.genderMale' },
  { value: 'Female', labelKey: 'form.genderFemale' },
  { value: 'Other', labelKey: 'form.genderOther' },
];

const FormSectionTitle = ({ title, optional = false, description, compact = false, optionalLabel }) => (
  <div className="col-span-full">
    <h3 className={`${compact ? 'text-[11px]' : 'text-[12px]'} font-semibold text-[#111b21]`}>
      {title}
      {optional && <span className="font-normal text-[#94a3b8]"> {optionalLabel || '(optional)'}</span>}
    </h3>
    {description && (
      <p className={`${compact ? 'text-[10px]' : 'text-[11px]'} text-[#667781] mt-0.5`}>{description}</p>
    )}
  </div>
);

const FormSelect = ({ value, onChange, options, className, resolveLabel }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className={className}>
    {options.map((opt) => (
      <option key={opt.value || 'empty'} value={opt.value}>
        {resolveLabel ? resolveLabel(opt) : opt.label}
      </option>
    ))}
  </select>
);

const ChannelCheckboxGroup = ({ selected, onChange, compact = false, resolveLabel }) => (
  <div className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
    {ADD_CONTACT_CHANNEL_OPTIONS.map((opt) => {
      const isChecked = selected.includes(opt.value);
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => {
            const next = isChecked
              ? selected.filter((item) => item !== opt.value)
              : [...selected, opt.value];
            onChange(next);
          }}
          aria-pressed={isChecked}
          className={`inline-flex items-center gap-1.5 rounded-lg font-medium border transition-all ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 rounded-xl text-[12px]'
          } ${
            isChecked
              ? 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]'
              : 'bg-[#f0f2f5] text-[#667781] border-transparent hover:bg-[#e9edef]'
          }`}
        >
          {resolveLabel ? resolveLabel(opt) : opt.label}
        </button>
      );
    })}
  </div>
);

const GenderToggle = ({ value, onChange, compact = false, resolveLabel }) => (
  <div className={`flex ${compact ? 'gap-1.5' : 'gap-2'}`}>
    {GENDER_OPTIONS.map((opt) => (
      <button
        key={opt.value}
        type="button"
        onClick={() => onChange(opt.value)}
        className={`flex-1 font-medium transition-all border ${
          compact ? 'py-1.5 rounded-lg text-[11px]' : 'py-2.5 rounded-xl text-[12px]'
        } ${
          value === opt.value
            ? 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]'
            : 'bg-[#f0f2f5] text-[#667781] border-transparent hover:bg-[#e9edef]'
        }`}
      >
        {resolveLabel ? resolveLabel(opt) : opt.value}
      </button>
    ))}
  </div>
);

const CONSENT_SELECTOR_OPTIONS = [
  {
    value: 1,
    label: 'Opted In',
    shortLabel: 'Opted In',
    activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/40 font-semibold',
    indicator: 'bg-emerald-500',
  },
  {
    value: null,
    label: 'Consent Pending',
    shortLabel: 'Pending',
    activeClass: 'bg-amber-50 text-amber-800 border-amber-300 ring-1 ring-amber-400/40 font-semibold',
    indicator: 'bg-amber-500',
  },
  {
    value: 0,
    label: 'Opted Out',
    shortLabel: 'Opted Out',
    activeClass: 'bg-rose-50 text-rose-800 border-rose-300 ring-1 ring-rose-400/40 font-semibold',
    indicator: 'bg-rose-500',
  },
];

const MarketingConsentSelector = ({ value, onChange, compact = false }) => {
  const normalized =
    value === 1 || value === '1' || value === true
      ? 1
      : value === 0 || value === '0' || value === false
        ? 0
        : null;

  return (
    <div className="space-y-1.5 w-full">
      <div className={`grid grid-cols-3 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {CONSENT_SELECTOR_OPTIONS.map((opt) => {
          const isSelected = normalized === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border transition-all text-center ${
                compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-[12px]'
              } ${
                isSelected
                  ? opt.activeClass
                  : 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0] hover:bg-[#f1f5f9]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${opt.indicator}`} />
              <span className="truncate">{compact ? opt.shortLabel : opt.label}</span>
            </button>
          );
        })}
      </div>
      <p className={`${compact ? 'text-[10px]' : 'text-[11px]'} text-[#64748b] leading-tight`}>
        {normalized === 1
          ? 'Explicit consent confirmed. Contact will receive normal marketing campaigns.'
          : normalized === 0
            ? 'Contact declined consent. Will not receive any marketing campaigns.'
            : 'Consent not yet gathered. Contact will only receive consent-request campaigns.'}
      </p>
    </div>
  );
};

const useFormInputClasses = (compact) => {
  const inputClass = compact
    ? 'w-full px-3 py-2 bg-white border border-[#e2e8f0] rounded-lg text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 transition-all'
    : 'w-full px-3.5 py-2.5 bg-white border border-[#cbd5e1] rounded-xl text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 transition-all';
  const selectClass = `${inputClass} appearance-none cursor-pointer`;
  return { inputClass, selectClass };
};

const useOptionLabel = () => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const resolveLabel = (opt) => (opt.labelKey ? ac(opt.labelKey) : opt.label || opt.value);
  return { t, ac, resolveLabel };
};

const AddContactFormFields = ({
  formData,
  updateField,
  onDateOfBirthChange,
  suggestedTags,
  dateLocale,
  dobMinDate,
  dobMaxDate,
  dobPanelId,
}) => {
  const { ac, resolveLabel } = useOptionLabel();
  const { inputClass, selectClass } = useFormInputClasses(true);
  const ff = { compact: true };

  return (
    <div className="space-y-3">
      <AddContactIdentitySection
        formData={formData}
        updateField={updateField}
        onDateOfBirthChange={onDateOfBirthChange}
        dateLocale={dateLocale}
        dobMinDate={dobMinDate}
        dobMaxDate={dobMaxDate}
        dobPanelId={dobPanelId}
      />

      <section className="rounded-xl border border-[#e9edef] bg-white px-3.5 py-3">
        <FormSectionTitle title={ac('form.sectionTags')} optional compact optionalLabel={ac('form.optionalParen')} />
        <div className="mt-2">
          <ContactTagField
            tags={formData.tags}
            suggestedTags={suggestedTags}
            onChange={(tags) => updateField('tags', tags)}
          />
        </div>
      </section>

      <CollapsibleFormSection
        title={ac('form.sectionLocation')}
        optional
        badge={ac('form.fieldsCount', { count: 4 })}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <FormField label={ac('columns.city')} {...ff}>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => updateField('city', e.target.value)}
              placeholder={ac('form.placeholderCity')}
              className={inputClass}
            />
          </FormField>
          <FormField label={ac('columns.state')} {...ff}>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => updateField('state', e.target.value)}
              placeholder={ac('form.placeholderState')}
              className={inputClass}
            />
          </FormField>
          <FormField label={ac('bulk.colLanguage')} {...ff}>
            <FormSelect
              value={formData.language}
              onChange={(language) => updateField('language', language)}
              options={ADD_CONTACT_LANGUAGE_OPTIONS}
              resolveLabel={resolveLabel}
              className={selectClass}
            />
          </FormField>
          <FormField label={ac('columns.incomeRange')} {...ff}>
            <FormSelect
              value={formData.incomeRange}
              onChange={(incomeRange) => updateField('incomeRange', incomeRange)}
              options={ADD_CONTACT_INCOME_RANGE_OPTIONS}
              resolveLabel={resolveLabel}
              className={selectClass}
            />
          </FormField>
        </div>
      </CollapsibleFormSection>

      <CollapsibleFormSection
        title={ac('form.sectionMarketing')}
        optional
        badge={ac('form.fieldsCount', { count: 8 })}
      >
        <div className="space-y-2.5">
          <FormField label={ac('form.preferredChannels')} {...ff}>
            <ChannelCheckboxGroup
              selected={formData.channels}
              onChange={(channels) => updateField('channels', channels)}
              resolveLabel={resolveLabel}
              compact
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <FormField label={ac('bulk.colDomain')} {...ff}>
              <FormSelect
                value={formData.domain}
                onChange={(domain) => updateField('domain', domain)}
                options={ADD_CONTACT_DOMAIN_OPTIONS}
                resolveLabel={resolveLabel}
                className={selectClass}
              />
            </FormField>
            <FormField label={ac('bulk.colDevice')} {...ff}>
              <FormSelect
                value={formData.device}
                onChange={(device) => updateField('device', device)}
                options={ADD_CONTACT_DEVICE_OPTIONS}
                resolveLabel={resolveLabel}
                className={selectClass}
              />
            </FormField>
            <FormField label={ac('bulk.colProduct')} {...ff}>
              <input
                type="text"
                value={formData.product}
                onChange={(e) => updateField('product', e.target.value)}
                placeholder={ac('form.placeholderProduct')}
                className={inputClass}
              />
            </FormField>
            <FormField label={ac('columns.lifecycleStage')} {...ff}>
              <FormSelect
                value={formData.lifecycleStage}
                onChange={(lifecycleStage) => updateField('lifecycleStage', lifecycleStage)}
                options={ADD_CONTACT_LIFECYCLE_OPTIONS}
                resolveLabel={resolveLabel}
                className={selectClass}
              />
            </FormField>
            <FormField label={ac('columns.leadScore')} {...ff}>
              <input
                type="number"
                min="0"
                value={formData.leadScore}
                onChange={(e) => updateField('leadScore', e.target.value)}
                placeholder={ac('form.placeholderLeadScore')}
                className={inputClass}
              />
            </FormField>
            <FormField label={ac('columns.source')} {...ff}>
              <FormSelect
                value={formData.source}
                onChange={(source) => updateField('source', source)}
                options={ADD_CONTACT_SOURCE_OPTIONS}
                resolveLabel={resolveLabel}
                className={selectClass}
              />
            </FormField>
          </div>
          <div className="rounded-lg border border-[#e9edef] bg-[#f8fafc] p-3">
            <FormField label={ac('columns.optIn', undefined, 'Marketing Consent')} {...ff}>
              <MarketingConsentSelector
                value={formData.optIn}
                onChange={(optIn) => updateField('optIn', optIn)}
                compact
              />
            </FormField>
          </div>
        </div>
      </CollapsibleFormSection>
    </div>
  );
};

const DefaultContactFormFields = ({
  formData,
  updateField,
  onDateOfBirthChange,
  suggestedTags,
  dateLocale,
  dobMinDate,
  dobMaxDate,
  dobPanelId,
}) => {
  const { ac, resolveLabel } = useOptionLabel();
  const { inputClass, selectClass } = useFormInputClasses(false);

  return (
    <>
      <ContactProfilePhotoField
        value={formData.profileImage}
        onChange={(profileImage) => updateField('profileImage', profileImage)}
      />
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSectionTitle title={ac('form.sectionBasic')} optionalLabel={ac('form.optionalParen')} />
          <FormField label={ac('form.fullName')} required>
            <input type="text" value={formData.contactName} onChange={(e) => updateField('contactName', e.target.value)} placeholder={ac('form.placeholderFullName')} className={inputClass} />
          </FormField>
          <FormField label={ac('form.mobileNumber')} required>
            <PhoneNumberField countryCode={formData.countryCode} onCountryCodeChange={(countryCode) => updateField('countryCode', countryCode)} phone={formData.contactNumber} onPhoneChange={(contactNumber) => updateField('contactNumber', contactNumber)} placeholder={ac('form.mobileNumberShort')} />
          </FormField>
          <FormField label={ac('form.emailAddress')}>
            <input type="email" value={formData.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} placeholder="email@example.com" className={inputClass} />
          </FormField>
          <FormField label={ac('columns.gender')}>
            <GenderToggle value={formData.gender} onChange={(gender) => updateField('gender', gender)} resolveLabel={resolveLabel} />
          </FormField>
          <FormField label={ac('form.dateOfBirth')}>
            <OfferDatePicker value={formData.dateOfBirth} onChange={onDateOfBirthChange} placeholder={ac('form.placeholderDob')} ariaLabel={ac('form.dateOfBirth')} chooseDateLabel={ac('form.placeholderDob')} minDate={dobMinDate} maxDate={dobMaxDate} dateLocale={dateLocale} panelId={dobPanelId} birthDateMode />
          </FormField>
          <FormField label={ac('columns.age')}>
            <input type="number" min="1" max="120" value={formData.age} onChange={(e) => updateField('age', e.target.value)} placeholder={ac('form.placeholderAge')} className={inputClass} />
          </FormField>
        </div>
      </div>
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4 space-y-3">
        <FormSectionTitle title={ac('form.sectionTags')} optional optionalLabel={ac('form.optionalParen')} />
        <ContactTagField tags={formData.tags} suggestedTags={suggestedTags} onChange={(tags) => updateField('tags', tags)} />
      </div>
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSectionTitle title={ac('form.sectionLocation')} optional optionalLabel={ac('form.optionalParen')} />
          <FormField label={ac('columns.city')}><input type="text" value={formData.city} onChange={(e) => updateField('city', e.target.value)} placeholder={ac('form.placeholderCity')} className={inputClass} /></FormField>
          <FormField label={ac('columns.state')}><input type="text" value={formData.state} onChange={(e) => updateField('state', e.target.value)} placeholder={ac('form.placeholderState')} className={inputClass} /></FormField>
          <FormField label={ac('bulk.colLanguage')}><FormSelect value={formData.language} onChange={(language) => updateField('language', language)} options={ADD_CONTACT_LANGUAGE_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
          <FormField label={ac('columns.incomeRange')}><FormSelect value={formData.incomeRange} onChange={(incomeRange) => updateField('incomeRange', incomeRange)} options={ADD_CONTACT_INCOME_RANGE_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
        </div>
      </div>
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSectionTitle title={ac('form.sectionMarketing')} optional optionalLabel={ac('form.optionalParen')} />
          <div className="col-span-full">
            <FormField label={ac('form.preferredChannels')}>
              <ChannelCheckboxGroup
                selected={formData.channels}
                onChange={(channels) => updateField('channels', channels)}
                resolveLabel={resolveLabel}
              />
            </FormField>
          </div>
          <FormField label={ac('bulk.colDomain')}><FormSelect value={formData.domain} onChange={(domain) => updateField('domain', domain)} options={ADD_CONTACT_DOMAIN_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
          <FormField label={ac('bulk.colDevice')}><FormSelect value={formData.device} onChange={(device) => updateField('device', device)} options={ADD_CONTACT_DEVICE_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
          <FormField label={ac('bulk.colProduct')}><input type="text" value={formData.product} onChange={(e) => updateField('product', e.target.value)} placeholder={ac('form.placeholderProduct')} className={inputClass} /></FormField>
          <FormField label={ac('columns.lifecycleStage')}><FormSelect value={formData.lifecycleStage} onChange={(lifecycleStage) => updateField('lifecycleStage', lifecycleStage)} options={ADD_CONTACT_LIFECYCLE_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
          <FormField label={ac('columns.leadScore')}><input type="number" min="0" value={formData.leadScore} onChange={(e) => updateField('leadScore', e.target.value)} placeholder={ac('form.placeholderLeadScore')} className={inputClass} /></FormField>
          <FormField label={ac('columns.source')}><FormSelect value={formData.source} onChange={(source) => updateField('source', source)} options={ADD_CONTACT_SOURCE_OPTIONS} resolveLabel={resolveLabel} className={selectClass} /></FormField>
          <div className="col-span-full rounded-xl border border-[#e9edef] bg-white p-3.5">
            <FormField label={ac('columns.optIn', undefined, 'Marketing Consent')}>
              <MarketingConsentSelector
                value={formData.optIn}
                onChange={(optIn) => updateField('optIn', optIn)}
                compact={false}
              />
            </FormField>
          </div>
        </div>
      </div>
    </>
  );
};

const ContactDetailsFormFields = ({ variant = 'default', ...props }) => {
  if (variant === 'add') {
    return <AddContactFormFields {...props} />;
  }
  return <DefaultContactFormFields {...props} />;
};

export {
  FormSectionTitle,
  FormSelect,
  ChannelCheckboxGroup,
  GenderToggle,
  MarketingConsentSelector,
  ContactDetailsFormFields,
};
