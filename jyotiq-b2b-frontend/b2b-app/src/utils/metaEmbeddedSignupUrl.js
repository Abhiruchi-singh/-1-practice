/**
 * Meta WhatsApp Embedded Signup — official onboard URL builder.
 * @see https://business.facebook.com/messaging/whatsapp/onboard/
 */

import { requireEnv } from '../config/env.js';

const ONBOARD_BASE_URL = 'https://business.facebook.com/messaging/whatsapp/onboard/';

const DEFAULT_EXTRAS = {
  sessionInfoVersion: '3',
  version: 'v4',
};

export function getMetaAppId() {
  return requireEnv('VITE_META_APP_ID');
}

export function getMetaConfigId() {
  return requireEnv('VITE_META_EMBEDDED_SIGNUP_CONFIG_ID');
}

/**
 * Builds the Meta WhatsApp embedded signup URL.
 * @returns {string}
 */
export function buildMetaWhatsAppOnboardUrl() {
  const params = new URLSearchParams({
    app_id: getMetaAppId(),
    config_id: getMetaConfigId(),
    extras: JSON.stringify(DEFAULT_EXTRAS),
  });

  return `${ONBOARD_BASE_URL}?${params.toString()}`;
}

/** Popup window features for the Meta onboard flow. */
export const META_ONBOARD_POPUP_FEATURES =
  'width=720,height=820,left=200,top=80,scrollbars=yes,resizable=yes,status=yes';

export const META_ONBOARD_POPUP_NAME = 'meta_whatsapp_embedded_signup';

/**
 * @param {Record<string, unknown>} payload
 * @returns {boolean}
 */
export function isWhatsAppEmbeddedSignupMessage(payload) {
  return payload?.type === 'WA_EMBEDDED_SIGNUP';
}

/**
 * @param {Record<string, unknown>} payload
 * @returns {{ event: string, data: Record<string, unknown> }|null}
 */
export function parseWhatsAppEmbeddedSignupMessage(payload) {
  if (!isWhatsAppEmbeddedSignupMessage(payload)) return null;
  return {
    event: String(payload.event || ''),
    data: payload.data && typeof payload.data === 'object' ? payload.data : {},
  };
}

/**
 * @param {Record<string, unknown>} info
 */
export function mapEmbeddedSignupResult(info) {
  return {
    whatsappPhone: info.phone_number || info.display_phone_number || '',
    whatsappBusinessName: info.business_name || info.waba_name || '',
    metaBusinessManagerId: String(info.business_id || info.waba_id || ''),
    facebookPageId: String(info.page_id || ''),
    whatsappPhoneVerified: true,
  };
}
