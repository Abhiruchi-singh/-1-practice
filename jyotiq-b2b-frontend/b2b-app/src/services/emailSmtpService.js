import { getEmailUserId } from './emailService.js';
import { getEmailSmtpApiBase } from '../config/apiEndpoints.js';

/** SMTP configuration API (lowercase path per backend). */
export const EMAIL_SMTP_API_BASE = getEmailSmtpApiBase();

const postEmailSmtp = async (path, payload = {}) => {
  const userid = getEmailUserId();
  if (!userid) {
    throw new Error('Marketing user ID not available. Please sign in again.');
  }

  const url = `${EMAIL_SMTP_API_BASE}${path}`;
  const body = { userid, ...payload };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.responseMessage ||
      data?.error ||
      `Email SMTP request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
};

/** @see POST /api/email/smtp/get */
export const fetchEmailSmtpConfig = async () => postEmailSmtp('/smtp/get', {});

/**
 * @see POST /api/email/smtp/save
 * @param {object} config
 * @param {string} config.smtpHost
 * @param {number} config.smtpPort
 * @param {string} config.smtpUser
 * @param {string} config.smtpPassword
 * @param {string} config.fromName
 * @param {string} config.fromEmail
 * @param {boolean} config.useSsl
 */
export const saveEmailSmtpConfig = async ({
  smtpHost,
  smtpPort,
  smtpUser,
  smtpPassword,
  fromName,
  fromEmail,
  useSsl,
}) => {
  const payload = {
    smtpHost: String(smtpHost ?? '').trim(),
    smtpPort: Number(smtpPort),
    smtpUser: String(smtpUser ?? '').trim(),
    fromName: String(fromName ?? '').trim(),
    fromEmail: String(fromEmail ?? '').trim(),
    useSsl: Boolean(useSsl),
  };

  if (smtpPassword !== undefined && String(smtpPassword).length > 0) {
    payload.smtpPassword = String(smtpPassword);
  }

  return postEmailSmtp('/smtp/save', payload);
};

export default {
  fetchEmailSmtpConfig,
  saveEmailSmtpConfig,
};
