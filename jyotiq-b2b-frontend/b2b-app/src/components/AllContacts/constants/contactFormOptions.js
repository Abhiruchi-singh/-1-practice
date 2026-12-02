import { DEFAULT_COUNTRY_CODE, sanitizeDigits } from '../../../constants/countryCodes';

const ADD_CONTACT_SOURCE_OPTIONS = [
  { value: 'manual', labelKey: 'form.options.sourceManual' },
  { value: 'import', labelKey: 'form.options.sourceImport' },
  { value: 'campaign', labelKey: 'form.options.sourceCampaign' },
  { value: 'website', labelKey: 'form.options.sourceWebsite' },
  { value: 'referral', labelKey: 'form.options.sourceReferral' },
];

const ADD_CONTACT_LANGUAGE_OPTIONS = [
  { value: '', labelKey: 'form.options.selectLanguage' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'English', label: 'English' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Marathi', label: 'Marathi' },
  { value: 'Bengali', label: 'Bengali' },
  { value: 'Gujarati', label: 'Gujarati' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Malayalam', label: 'Malayalam' },
  { value: 'Punjabi', label: 'Punjabi' },
];

const ADD_CONTACT_INCOME_RANGE_OPTIONS = [
  { value: '', labelKey: 'form.options.selectIncome' },
  { value: 'below-50k', labelKey: 'form.options.incomeBelow50k' },
  { value: '50k-1L', labelKey: 'form.options.income50k1L' },
  { value: '1L-5L', labelKey: 'form.options.income1L5L' },
  { value: '5L-10L', labelKey: 'form.options.income5L10L' },
  { value: 'above-10L', labelKey: 'form.options.incomeAbove10L' },
];

const ADD_CONTACT_CHANNEL_OPTIONS = [
  { value: 'whatsapp', labelKey: 'form.options.channelWhatsapp' },
  { value: 'email', labelKey: 'form.options.channelEmail' },
  { value: 'sms', labelKey: 'form.options.channelSms' },
];

const ADD_CONTACT_DOMAIN_OPTIONS = [
  { value: '', labelKey: 'form.options.selectDomain' },
  { value: 'it', labelKey: 'form.options.domainIt' },
  { value: 'finance', labelKey: 'form.options.domainFinance' },
  { value: 'healthcare', labelKey: 'form.options.domainHealthcare' },
  { value: 'education', labelKey: 'form.options.domainEducation' },
  { value: 'retail', labelKey: 'form.options.domainRetail' },
  { value: 'astrology', labelKey: 'form.options.domainAstrology' },
  { value: 'other', labelKey: 'form.options.domainOther' },
];

const ADD_CONTACT_DEVICE_OPTIONS = [
  { value: '', labelKey: 'form.options.selectDevice' },
  { value: 'android', labelKey: 'form.options.deviceAndroid' },
  { value: 'ios', labelKey: 'form.options.deviceIos' },
  { value: 'web', labelKey: 'form.options.deviceWeb' },
  { value: 'desktop', labelKey: 'form.options.deviceDesktop' },
];

const ADD_CONTACT_LIFECYCLE_OPTIONS = [
  { value: '', labelKey: 'form.options.selectLifecycle' },
  { value: 'lead', labelKey: 'form.options.lifecycleLead' },
  { value: 'prospect', labelKey: 'form.options.lifecycleProspect' },
  { value: 'customer', labelKey: 'form.options.lifecycleCustomer' },
  { value: 'churned', labelKey: 'form.options.lifecycleChurned' },
];

/**
 * Build a blank "New contact" form.
 * Prefer Zustand phoneCountryCode: createInitialAddContactForm({ countryCode }).
 * @param {{ countryCode?: string } & Record<string, unknown>} [overrides]
 */
const createInitialAddContactForm = (overrides = {}) => {
  const countryCode =
    sanitizeDigits(overrides.countryCode) || DEFAULT_COUNTRY_CODE;

  return {
    contactName: '',
    contactNumber: '',
    contactEmail: '',
    gender: 'Other',
    tags: [],
    countryCode,
    age: '',
    city: '',
    state: '',
    language: '',
    incomeRange: '',
    channels: ['whatsapp'],
    domain: '',
    device: '',
    product: '',
    optIn: null,
    source: 'manual',
    leadScore: '',
    lifecycleStage: '',
    dateOfBirth: '',
    profileImage: '',
    ...overrides,
    countryCode,
  };
};

/** Static blank form; prefer createInitialAddContactForm with Zustand country code. */
const INITIAL_ADD_CONTACT_FORM = createInitialAddContactForm();

export {
  ADD_CONTACT_SOURCE_OPTIONS,
  ADD_CONTACT_LANGUAGE_OPTIONS,
  ADD_CONTACT_INCOME_RANGE_OPTIONS,
  ADD_CONTACT_CHANNEL_OPTIONS,
  ADD_CONTACT_DOMAIN_OPTIONS,
  ADD_CONTACT_DEVICE_OPTIONS,
  ADD_CONTACT_LIFECYCLE_OPTIONS,
  createInitialAddContactForm,
  INITIAL_ADD_CONTACT_FORM,
};
