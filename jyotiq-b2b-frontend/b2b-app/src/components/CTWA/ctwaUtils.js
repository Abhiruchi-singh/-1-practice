export const CAMPAIGN_OBJECTIVES = [
  { value: 'OUTCOME_TRAFFIC', label: 'Click to WhatsApp' },
  { value: 'LINK_CLICKS', label: 'Website visits' },
];

export const STATUS_OPTIONS = [
  { value: 'PAUSED', label: 'Paused' },
  { value: 'ACTIVE', label: 'Active' },
];

export function formatCtwaDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Meta ad accounts bill in the account currency; API amounts use minor units (paise, cents, etc.). */
export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', label: 'Rupees', code: 'INR', minorPerMajor: 100, locale: 'en-IN' },
  USD: { symbol: '$', label: 'Dollars', code: 'USD', minorPerMajor: 100, locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euros', code: 'EUR', minorPerMajor: 100, locale: 'de-DE' },
  GBP: { symbol: '£', label: 'Pounds', code: 'GBP', minorPerMajor: 100, locale: 'en-GB' },
  AED: { symbol: 'AED ', label: 'Dirhams', code: 'AED', minorPerMajor: 100, locale: 'en-AE' },
};

export function getCurrencyConfig(currency = 'INR') {
  return CURRENCY_CONFIG[currency?.toUpperCase()] || CURRENCY_CONFIG.INR;
}

/** UI major unit (₹ / $) → API minor unit (paise / cents). */
export function dailyBudgetMajorToMinor(major, currency = 'INR') {
  const num = Number(major);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * getCurrencyConfig(currency).minorPerMajor);
}

/** API minor unit → major unit for display. */
export function dailyBudgetMinorToMajor(minor, currency = 'INR') {
  const num = Number(minor);
  if (Number.isNaN(num)) return 0;
  return num / getCurrencyConfig(currency).minorPerMajor;
}

export function formatDailyBudget(major, currency = 'INR') {
  const cfg = getCurrencyConfig(currency);
  const num = Number(major);
  if (!major || Number.isNaN(num)) return '—';
  return `${cfg.symbol}${num.toLocaleString(cfg.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/** @deprecated Use formatDailyBudget for UI amounts in major units. */
export function formatBudget(paise, currency = 'INR') {
  return formatDailyBudget(dailyBudgetMinorToMajor(paise, currency), currency);
}

export function getDailyBudgetLabel(currency = 'INR') {
  const cfg = getCurrencyConfig(currency);
  return `Daily budget (${cfg.symbol.trim()})`;
}

/** Format Meta ad set daily_budget (minor units) for display. */
export function formatAdSetDailyBudget(adSet, currency = 'INR') {
  const minor = adSet?.daily_budget ?? adSet?.dailyBudget;
  if (minor == null || minor === '') return '—';
  return `${formatDailyBudget(dailyBudgetMinorToMajor(minor, currency), currency)}/day`;
}

export function getAdSetCountriesLabel(adSet) {
  const codes = adSet?.targeting?.geo_locations?.countries;
  if (!Array.isArray(codes) || codes.length === 0) return '—';
  return codes.map((c) => getCountryLabel(c)).join(', ');
}

export function getDailyBudgetHint(currency = 'INR') {
  const cfg = getCurrencyConfig(currency);
  const minorName = currency?.toUpperCase() === 'INR' ? 'paise' : 'cents';
  return `Enter amount in ${cfg.label.toLowerCase()}. Sent to Meta as ${minorName} automatically.`;
}

export function getAccountStatusLabel(status) {
  switch (status) {
    case 1:
      return 'Active';
    case 2:
      return 'Disabled';
    case 3:
      return 'Unsettled';
    default:
      return String(status ?? '—');
  }
}

export function getStatusStyle(status) {
  const normalized = (status || '').toUpperCase();
  switch (normalized) {
    case 'ACTIVE':
    case 'RUNNING':
      return {
        bg: 'bg-[#dbeafe]',
        border: 'border-[#93c5fd]',
        text: 'text-[#1e40af]',
        icon: 'active',
        label: 'Active',
      };
    case 'PAUSED':
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-100',
        text: 'text-amber-700',
        icon: 'paused',
        label: 'Paused',
      };
    case 'COMPLETED':
      return {
        bg: 'bg-[#e8f4fb]',
        border: 'border-[#d7ecf7]',
        text: 'text-[#1565c0]',
        icon: 'completed',
        label: 'Completed',
      };
    case 'DELETED':
    case 'ARCHIVED':
      return {
        bg: 'bg-rose-50',
        border: 'border-rose-100',
        text: 'text-rose-600',
        icon: 'deleted',
        label: normalized.charAt(0) + normalized.slice(1).toLowerCase(),
      };
    default:
      return {
        bg: 'bg-[#f0f2f5]',
        border: 'border-[#e9edef]',
        text: 'text-[#667781]',
        icon: 'unknown',
        label: status || 'Unknown',
      };
  }
}

export function formatObjective(objective) {
  if (!objective) return '—';
  const match = CAMPAIGN_OBJECTIVES.find((o) => o.value === objective);
  if (match) return match.label;
  return objective.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

let adSetIdCounter = 0;

export function createAdSetId() {
  adSetIdCounter += 1;
  return `adset-${Date.now()}-${adSetIdCounter}`;
}

/** ISO 3166-1 alpha-2 codes for Meta ad targeting */
export const CTWA_TARGET_COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'QA', name: 'Qatar' },
  { code: 'KW', name: 'Kuwait' },
  { code: 'OM', name: 'Oman' },
  { code: 'BH', name: 'Bahrain' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'SG', name: 'Singapore' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'PH', name: 'Philippines' },
  { code: 'TH', name: 'Thailand' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'IT', name: 'Italy' },
  { code: 'ES', name: 'Spain' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'KE', name: 'Kenya' },
  { code: 'EG', name: 'Egypt' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'LK', name: 'Sri Lanka' },
  { code: 'NP', name: 'Nepal' },
];

export function getCountryLabel(code) {
  const match = CTWA_TARGET_COUNTRIES.find((c) => c.code === code);
  return match ? `${match.name} (${match.code})` : code || '—';
}

export function parseDatetimeLocal(value) {
  if (!value) return { date: '', time: '09:00' };
  const [date, time] = value.split('T');
  return { date: date || '', time: (time || '09:00').slice(0, 5) };
}

export function mergeDatetimeLocal(date, time) {
  if (!date || !time) return '';
  return `${date}T${time}`;
}

export function createDefaultAdSet(groupNumber = 1) {
  return {
    id: createAdSetId(),
    adSetName: `Group ${groupNumber}`,
    dailyBudget: '100',
    startTime: defaultWizardStartTime(),
    endTime: defaultWizardEndTime(),
    country: 'IN',
    status: 'PAUSED',
  };
}

export function validateAdSet(adSet, currency = 'INR') {
  if (!adSet?.adSetName?.trim()) {
    return 'Each audience group needs a name.';
  }
  const cfg = getCurrencyConfig(currency);
  if (!adSet.dailyBudget || Number(adSet.dailyBudget) < 1) {
    return `Daily budget must be at least ${cfg.symbol}1.`;
  }
  if (!adSet.startTime || !adSet.endTime) {
    return 'Set start and end dates for every audience group.';
  }
  if (new Date(adSet.endTime) <= new Date(adSet.startTime)) {
    return 'End date must be after start date.';
  }
  if (!adSet.country?.trim()) {
    return 'Select a target country.';
  }
  return null;
}

export function validateAdSets(adSets, currency = 'INR') {
  if (!Array.isArray(adSets) || adSets.length === 0) {
    return 'Add at least one audience group.';
  }
  for (const adSet of adSets) {
    const err = validateAdSet(adSet, currency);
    if (err) return err;
  }
  const names = adSets.map((a) => a.adSetName.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    return 'Each audience group must have a unique name.';
  }
  return null;
}

export function defaultWizardStartTime() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(23, 59, 0, 0);
  return d.toISOString().slice(0, 16);
}

export function defaultWizardEndTime() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(23, 59, 0, 0);
  return d.toISOString().slice(0, 16);
}

export function formatLocalDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return dateInput;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toIsoOffset(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const hh = pad(Math.floor(abs / 60));
  const mm = pad(abs % 60);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${hh}${mm}`;
}

/** Meta single-image / single-video ad creative limits */
export const META_AD_LIMITS = {
  primaryText: 125,
  headline: 40,
  description: 30,
  linkDescription: 30,
  whatsappGreeting: 256,
  adName: 255,
  imageMaxBytes: 8 * 1024 * 1024,
  videoMaxBytes: 16 * 1024 * 1024,
};

export const META_AD_MEDIA_FORMATS = [
  {
    value: 'IMAGE',
    label: 'Single image',
    hint: 'JPG or PNG · 1:1 or 4:5 recommended · min 600×600px',
  },
  {
    value: 'VIDEO',
    label: 'Single video',
    hint: 'MP4 · up to 16 MB · 15–60 sec works best for feed ads',
  },
  {
    value: 'NONE',
    label: 'Text only',
    hint: 'No image or video — limited placements on Meta',
  },
];

export const META_CTWA_CTAS = [
  { value: 'WHATSAPP_MESSAGE', label: 'Send WhatsApp Message', objectives: ['OUTCOME_TRAFFIC'] },
  { value: 'CONTACT_US', label: 'Contact Us', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
  { value: 'LEARN_MORE', label: 'Learn More', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
  { value: 'SHOP_NOW', label: 'Shop Now', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
  { value: 'SIGN_UP', label: 'Sign Up', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
  { value: 'BOOK_TRAVEL', label: 'Book Now', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
  { value: 'GET_QUOTE', label: 'Get Quote', objectives: ['OUTCOME_TRAFFIC', 'LINK_CLICKS'] },
];

export function getCtasForObjective(objective = 'OUTCOME_TRAFFIC') {
  return META_CTWA_CTAS.filter((cta) => cta.objectives.includes(objective));
}

export function getCtaLabel(value) {
  return META_CTWA_CTAS.find((c) => c.value === value)?.label || value || '—';
}

export function createDefaultAdCreative(objective = 'OUTCOME_TRAFFIC') {
  const ctas = getCtasForObjective(objective);
  return {
    adName: '',
    mediaFormat: 'IMAGE',
    primaryText: '',
    headline: '',
    description: '',
    linkDescription: '',
    callToAction: ctas[0]?.value || 'WHATSAPP_MESSAGE',
    whatsappGreeting: '',
    imageUrl: '',
    videoUrl: '',
    mediaFileName: '',
    mediaLocalPreview: '',
  };
}

export function validateAdCreative(creative, objective = 'OUTCOME_TRAFFIC') {
  if (!creative?.adName?.trim()) {
    return 'Enter an ad name (internal label for your team).';
  }
  if (!creative.primaryText?.trim()) {
    return 'Write the primary text — the main message people see in the feed.';
  }
  if (creative.primaryText.trim().length < 10) {
    return 'Primary text should be at least 10 characters.';
  }
  if (creative.primaryText.length > META_AD_LIMITS.primaryText) {
    return `Primary text must be ${META_AD_LIMITS.primaryText} characters or fewer.`;
  }
  if (creative.headline && creative.headline.length > META_AD_LIMITS.headline) {
    return `Headline must be ${META_AD_LIMITS.headline} characters or fewer.`;
  }
  if (creative.description && creative.description.length > META_AD_LIMITS.description) {
    return `Description must be ${META_AD_LIMITS.description} characters or fewer.`;
  }
  const format = creative.mediaFormat || 'IMAGE';
  if (format === 'IMAGE' && !creative.imageUrl) {
    return 'Upload an image for your ad creative.';
  }
  if (format === 'VIDEO' && !creative.videoUrl) {
    return 'Upload a video for your ad creative.';
  }
  const allowedCtas = getCtasForObjective(objective).map((c) => c.value);
  if (creative.callToAction && !allowedCtas.includes(creative.callToAction)) {
    return 'Choose a valid call-to-action for this campaign goal.';
  }
  return null;
}

export function isMp4VideoFile(file) {
  if (!file) return false;
  const name = String(file.name || '').toLowerCase().trim();
  if (!name.endsWith('.mp4') || name.length < 5) return false;
  const type = String(file.type || '').toLowerCase();
  return !type || type === 'video/mp4' || type.startsWith('video/');
}

export function isImageFile(file) {
  if (!file) return false;
  const type = String(file.type || '').toLowerCase();
  return type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png';
}

export function isVideoDataUrl(dataUrl) {
  return /^data:video\/mp4(?:;|$)/i.test(String(dataUrl || ''));
}
