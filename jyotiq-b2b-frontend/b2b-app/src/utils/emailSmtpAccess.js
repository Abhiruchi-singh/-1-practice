export const EMPTY_SMTP_FORM = {
  smtpHost: 'smtp.gmail.com',
  smtpPort: '587',
  smtpUser: '',
  smtpPassword: '',
  fromName: '',
  fromEmail: '',
  useSsl: false,
};

/**
 * True when GET /api/email/smtp/get returns an active SMTP configuration.
 * @param {object|null|undefined} data Raw API response
 */
export function isEmailSmtpConfigured(data) {
  if (!data || data.responseCode !== '00') return false;
  const config = data.response;
  if (!config || typeof config !== 'object') return false;
  if (config.is_active === 0 || config.is_active === false) return false;
  return Boolean(
    String(config.smtp_host ?? config.smtpHost ?? '').trim() &&
      String(config.smtp_user ?? config.smtpUser ?? '').trim(),
  );
}

/** Map GET response snake_case fields to form state. Password is never returned by API. */
export function mapSmtpResponseToForm(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_SMTP_FORM };

  const port = raw.smtp_port ?? raw.smtpPort ?? EMPTY_SMTP_FORM.smtpPort;
  const useSslRaw = raw.use_ssl ?? raw.useSsl;

  return {
    smtpHost: String(raw.smtp_host ?? raw.smtpHost ?? EMPTY_SMTP_FORM.smtpHost).trim(),
    smtpPort: String(port),
    smtpUser: String(raw.smtp_user ?? raw.smtpUser ?? '').trim(),
    smtpPassword: '',
    fromName: String(raw.smtp_from_name ?? raw.fromName ?? '').trim(),
    fromEmail: String(raw.smtp_from_email ?? raw.fromEmail ?? '').trim(),
    useSsl: useSslRaw === 1 || useSslRaw === true,
  };
}

export function validateSmtpForm(form, { isEdit = false } = {}) {
  const errors = {};

  const smtpHost = String(form.smtpHost ?? '').trim();
  const smtpPort = String(form.smtpPort ?? '').trim();
  const smtpUser = String(form.smtpUser ?? '').trim();
  const smtpPassword = String(form.smtpPassword ?? '');
  const fromName = String(form.fromName ?? '').trim();
  const fromEmail = String(form.fromEmail ?? '').trim();

  if (!smtpHost) errors.smtpHost = 'required';
  if (!smtpPort || Number.isNaN(Number(smtpPort)) || Number(smtpPort) < 1 || Number(smtpPort) > 65535) {
    errors.smtpPort = 'invalid';
  }
  if (!smtpUser) errors.smtpUser = 'required';
  if (!isEdit && !smtpPassword) errors.smtpPassword = 'required';
  if (!fromName) errors.fromName = 'required';
  if (!fromEmail) {
    errors.fromEmail = 'required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    errors.fromEmail = 'invalid';
  }

  return errors;
}
