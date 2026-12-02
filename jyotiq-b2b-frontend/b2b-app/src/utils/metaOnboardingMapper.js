/** Normalize Meta onboarding API payloads (snake_case ↔ camelCase). */

function readBool(value) {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  return Boolean(value);
}

function readString(value) {
  if (value == null) return '';
  return String(value).trim();
}

/**
 * @param {object|null|undefined} raw
 * @returns {object|null}
 */
export function normalizeMetaOnboarding(raw) {
  if (!raw || typeof raw !== 'object') return null;

  return {
    id: raw.id ?? null,
    tenantId: raw.tenant_id ?? raw.tenantId ?? null,
    hasFacebookPage: readBool(raw.has_facebook_page ?? raw.hasFacebookPage),
    facebookPageName: readString(raw.facebook_page_name ?? raw.facebookPageName),
    facebookPageUrl: readString(raw.facebook_page_url ?? raw.facebookPageUrl),
    facebookPageId: readString(raw.facebook_page_id ?? raw.facebookPageId),
    hasFacebookAccount: readBool(raw.has_facebook_account ?? raw.hasFacebookAccount),
    facebookEmail: readString(raw.facebook_email ?? raw.facebookEmail),
    facebookPasswordHint: readString(raw.facebook_password_hint ?? raw.facebookPasswordHint),
    hasWebsite: readBool(raw.has_website ?? raw.hasWebsite),
    websiteUrl: readString(raw.website_url ?? raw.websiteUrl),
    whatsappPhone: readString(raw.whatsapp_phone ?? raw.whatsappPhone),
    whatsappPhoneVerified: readBool(raw.whatsapp_phone_verified ?? raw.whatsappPhoneVerified),
    whatsappBusinessName: readString(raw.whatsapp_business_name ?? raw.whatsappBusinessName),
    metaBusinessManagerId: readString(raw.meta_business_manager_id ?? raw.metaBusinessManagerId),
    onboardingStatus: readString(raw.onboarding_status ?? raw.onboardingStatus) || 'NOT_STARTED',
    rejectionReason: readString(raw.rejection_reason ?? raw.rejectionReason) || null,
    submittedAt: raw.submitted_at ?? raw.submittedAt ?? null,
    reviewedAt: raw.reviewed_at ?? raw.reviewedAt ?? null,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
    updatedAt: raw.updated_at ?? raw.updatedAt ?? null,
  };
}

export const EMPTY_META_FORM = {
  hasFacebookPage: false,
  facebookPageName: '',
  facebookPageUrl: '',
  facebookPageId: '',
  hasFacebookAccount: false,
  facebookEmail: '',
  facebookPasswordHint: '',
  hasWebsite: false,
  websiteUrl: '',
  whatsappPhone: '',
  whatsappBusinessName: '',
  metaBusinessManagerId: '',
};

/**
 * @param {object|null|undefined} data
 * @returns {typeof EMPTY_META_FORM}
 */
export function mapMetaOnboardingToForm(data) {
  if (!data) return { ...EMPTY_META_FORM };
  const n = normalizeMetaOnboarding(data);
  if (!n) return { ...EMPTY_META_FORM };

  return {
    hasFacebookPage: n.hasFacebookPage,
    facebookPageName: n.facebookPageName,
    facebookPageUrl: n.facebookPageUrl,
    facebookPageId: n.facebookPageId,
    hasFacebookAccount: n.hasFacebookAccount,
    facebookEmail: n.facebookEmail,
    facebookPasswordHint: n.facebookPasswordHint,
    hasWebsite: n.hasWebsite,
    websiteUrl: n.websiteUrl,
    whatsappPhone: n.whatsappPhone,
    whatsappBusinessName: n.whatsappBusinessName,
    metaBusinessManagerId: n.metaBusinessManagerId,
  };
}

/**
 * @param {typeof EMPTY_META_FORM} form
 * @param {number|string} tenantId
 */
export function mapFormToMetaPayload(form, tenantId) {
  return {
    tenantId: Number(tenantId),
    hasFacebookPage: Boolean(form.hasFacebookPage),
    facebookPageName: readString(form.facebookPageName),
    facebookPageUrl: readString(form.facebookPageUrl),
    facebookPageId: readString(form.facebookPageId),
    hasFacebookAccount: Boolean(form.hasFacebookAccount),
    facebookEmail: readString(form.facebookEmail),
    facebookPasswordHint: readString(form.facebookPasswordHint),
    hasWebsite: Boolean(form.hasWebsite),
    websiteUrl: readString(form.websiteUrl),
    whatsappPhone: readString(form.whatsappPhone),
    whatsappBusinessName: readString(form.whatsappBusinessName),
    metaBusinessManagerId: readString(form.metaBusinessManagerId),
  };
}

const STATUS_VARIANT = {
  APPROVED: 'success',
  COMPLETE: 'success',
  COMPLETED: 'success',
  PENDING: 'warning',
  IN_REVIEW: 'warning',
  REJECTED: 'danger',
  NOT_STARTED: 'neutral',
};

export function metaOnboardingStatusVariant(status) {
  const key = readString(status).toUpperCase();
  return STATUS_VARIANT[key] || 'neutral';
}

export function formatMetaOnboardingStatus(status) {
  const key = readString(status).toUpperCase();
  const labels = {
    NOT_STARTED: 'Not started',
    PENDING: 'Under review',
    IN_REVIEW: 'Under review',
    APPROVED: 'Approved',
    COMPLETE: 'Complete',
    COMPLETED: 'Complete',
    REJECTED: 'Needs changes',
  };
  return labels[key] || (status ? String(status).replace(/_/g, ' ') : 'Not started');
}

/**
 * Simple progress for non-technical users.
 * @param {object|null} record normalized onboarding
 * @param {'assisted'|'self'|null} path
 */
export function buildMetaProgressSteps(record, path) {
  const form = mapMetaOnboardingToForm(record);
  const status = readString(record?.onboardingStatus).toUpperCase();
  const hasDetails =
    Boolean(form.whatsappPhone && form.whatsappBusinessName) ||
    Boolean(form.metaBusinessManagerId) ||
    (form.hasFacebookPage && form.facebookPageName);

  const steps = [
    {
      id: 'choose',
      label: 'Choose Manual or Automated onboarding',
      done: Boolean(path) || hasDetails || status !== 'NOT_STARTED',
    },
    {
      id: 'details',
      label:
        path === 'self'
          ? 'Complete Meta official signup'
          : 'Share your business details with our team',
      done:
        path === 'self'
          ? Boolean(record?.whatsappPhoneVerified || form.metaBusinessManagerId)
          : hasDetails,
    },
    {
      id: 'review',
      label:
        path === 'self'
          ? 'Meta verifies your WhatsApp account'
          : 'Executive team completes the setup',
      done: ['PENDING', 'IN_REVIEW', 'APPROVED', 'COMPLETE', 'COMPLETED'].includes(status),
    },
    {
      id: 'ready',
      label: 'WhatsApp is ready for your business',
      done: ['APPROVED', 'COMPLETE', 'COMPLETED'].includes(status),
    },
  ];

  const completed = steps.filter((s) => s.done).length;
  return { steps, completed, total: steps.length };
}

export function buildDetailSections(form, record) {
  return [
    {
      id: 'facebookPage',
      label: 'Facebook Page',
      complete:
        !form.hasFacebookPage ||
        Boolean(form.facebookPageName && form.facebookPageUrl && form.facebookPageId),
    },
    {
      id: 'facebookAccount',
      label: 'Facebook Login',
      complete:
        !form.hasFacebookAccount ||
        Boolean(form.facebookEmail && form.facebookPasswordHint),
    },
    {
      id: 'website',
      label: 'Website',
      complete: !form.hasWebsite || Boolean(form.websiteUrl),
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp Number',
      complete: Boolean(form.whatsappPhone && form.whatsappBusinessName),
      extra: record?.whatsappPhoneVerified ? 'Verified' : null,
    },
    {
      id: 'businessManager',
      label: 'Business Manager ID',
      complete: Boolean(form.metaBusinessManagerId),
    },
  ];
}

/**
 * Flat list of saved field values for a compact summary UI.
 * @param {typeof EMPTY_META_FORM} form
 * @param {object|null} record
 */
export function buildSavedDetailsList(form, record) {
  const rows = [];

  if (form.whatsappBusinessName) {
    rows.push({ key: 'whatsappBusinessName', label: 'Business name', value: form.whatsappBusinessName });
  }
  if (form.whatsappPhone) {
    rows.push({
      key: 'whatsappPhone',
      label: 'WhatsApp number',
      value: form.whatsappPhone,
      badge: record?.whatsappPhoneVerified ? 'Verified' : null,
    });
  }
  if (form.hasFacebookPage && form.facebookPageName) {
    rows.push({ key: 'facebookPageName', label: 'Facebook Page', value: form.facebookPageName });
  }
  if (form.facebookPageUrl) {
    rows.push({ key: 'facebookPageUrl', label: 'Facebook Page link', value: form.facebookPageUrl, isLink: true });
  }
  if (form.hasFacebookAccount && form.facebookEmail) {
    rows.push({ key: 'facebookEmail', label: 'Facebook email', value: form.facebookEmail });
  }
  if (form.hasWebsite && form.websiteUrl) {
    rows.push({ key: 'websiteUrl', label: 'Website', value: form.websiteUrl, isLink: true });
  }
  if (form.metaBusinessManagerId) {
    rows.push({
      key: 'metaBusinessManagerId',
      label: 'Business Manager ID',
      value: form.metaBusinessManagerId,
      mono: true,
    });
  }

  return rows;
}
