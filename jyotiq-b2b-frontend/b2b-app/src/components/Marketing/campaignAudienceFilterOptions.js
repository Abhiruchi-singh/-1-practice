/** Select options aligned with contact fields in Audience.jsx / getContacts API. */

export const AUDIENCE_FILTER_LANGUAGE_OPTIONS = [
  { value: 'Hindi', labelKey: 'langHindi', label: 'Hindi' },
  { value: 'English', labelKey: 'langEnglish', label: 'English' },
  { value: 'Tamil', labelKey: 'langTamil', label: 'Tamil' },
  { value: 'Telugu', labelKey: 'langTelugu', label: 'Telugu' },
  { value: 'Marathi', labelKey: 'langMarathi', label: 'Marathi' },
  { value: 'Bengali', labelKey: 'langBengali', label: 'Bengali' },
  { value: 'Gujarati', labelKey: 'langGujarati', label: 'Gujarati' },
  { value: 'Kannada', labelKey: 'langKannada', label: 'Kannada' },
  { value: 'Malayalam', labelKey: 'langMalayalam', label: 'Malayalam' },
  { value: 'Punjabi', labelKey: 'langPunjabi', label: 'Punjabi' },
];

export const AUDIENCE_FILTER_INCOME_RANGE_OPTIONS = [
  { value: 'below-50k', labelKey: 'incomeBelow50k', label: 'Below ₹50k' },
  { value: '50k-1L', labelKey: 'income50k1L', label: '₹50k – ₹1L' },
  { value: '1L-5L', labelKey: 'income1L5L', label: '₹1L – ₹5L' },
  { value: '5L-10L', labelKey: 'income5L10L', label: '₹5L – ₹10L' },
  { value: 'above-10L', labelKey: 'incomeAbove10L', label: 'Above ₹10L' },
];

export const AUDIENCE_FILTER_CHANNEL_OPTIONS = [
  { value: 'whatsapp', labelKey: 'channelWhatsapp', label: 'WhatsApp' },
  { value: 'email', labelKey: 'channelEmail', label: 'Email' },
  { value: 'sms', labelKey: 'channelSms', label: 'SMS' },
];

export const AUDIENCE_FILTER_DOMAIN_OPTIONS = [
  { value: 'it', labelKey: 'domainIt', label: 'IT' },
  { value: 'finance', labelKey: 'domainFinance', label: 'Finance' },
  { value: 'healthcare', labelKey: 'domainHealthcare', label: 'Healthcare' },
  { value: 'education', labelKey: 'domainEducation', label: 'Education' },
  { value: 'retail', labelKey: 'domainRetail', label: 'Retail' },
  { value: 'astrology', labelKey: 'domainAstrology', label: 'Astrology' },
  { value: 'other', labelKey: 'domainOther', label: 'Other' },
];

export const AUDIENCE_FILTER_DEVICE_OPTIONS = [
  { value: 'android', labelKey: 'deviceAndroid', label: 'Android' },
  { value: 'ios', labelKey: 'deviceIos', label: 'iOS' },
  { value: 'web', labelKey: 'deviceWeb', label: 'Web' },
  { value: 'desktop', labelKey: 'deviceDesktop', label: 'Desktop' },
];

export const AUDIENCE_FILTER_SOURCE_OPTIONS = [
  { value: 'manual', labelKey: 'sourceManual', label: 'Manual entry' },
  { value: 'import', labelKey: 'sourceImport', label: 'Import' },
  { value: 'campaign', labelKey: 'sourceCampaign', label: 'Campaign' },
  { value: 'website', labelKey: 'sourceWebsite', label: 'Website' },
  { value: 'referral', labelKey: 'sourceReferral', label: 'Referral' },
];

export const AUDIENCE_FILTER_LIFECYCLE_OPTIONS = [
  { value: 'lead', labelKey: 'lifecycleLead', label: 'Lead' },
  { value: 'prospect', labelKey: 'lifecycleProspect', label: 'Prospect' },
  { value: 'customer', labelKey: 'lifecycleCustomer', label: 'Customer' },
  { value: 'churned', labelKey: 'lifecycleChurned', label: 'Churned' },
];

export const AUDIENCE_FILTER_BIRTH_MONTH_OPTIONS = [
  { value: '1', labelKey: 'monthJanuary', label: 'January' },
  { value: '2', labelKey: 'monthFebruary', label: 'February' },
  { value: '3', labelKey: 'monthMarch', label: 'March' },
  { value: '4', labelKey: 'monthApril', label: 'April' },
  { value: '5', labelKey: 'monthMay', label: 'May' },
  { value: '6', labelKey: 'monthJune', label: 'June' },
  { value: '7', labelKey: 'monthJuly', label: 'July' },
  { value: '8', labelKey: 'monthAugust', label: 'August' },
  { value: '9', labelKey: 'monthSeptember', label: 'September' },
  { value: '10', labelKey: 'monthOctober', label: 'October' },
  { value: '11', labelKey: 'monthNovember', label: 'November' },
  { value: '12', labelKey: 'monthDecember', label: 'December' },
];

export const AUDIENCE_FILTER_OPT_IN_OPTIONS = [
  { id: 'any', labelKey: 'any', label: 'Any' },
  { id: 'yes', labelKey: 'optedIn', label: 'Opted in' },
  { id: 'no', labelKey: 'optedOut', label: 'Opted out' },
];
