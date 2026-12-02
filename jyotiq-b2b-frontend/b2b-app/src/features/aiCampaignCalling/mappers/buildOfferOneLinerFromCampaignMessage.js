import {
  fillBodyPreviewText,
  getTemplateBodyDisplayText,
  getTemplateBodyVariables,
} from '../../../utils/whatsappTemplateVariables.js';

const OFFER_MAX = 120;

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Collapse whitespace and clip to Voice Agent offerOneLiner max length.
 * @param {unknown} text
 * @returns {string}
 */
export function clipOfferOneLiner(text) {
  const normalized = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return '';
  if (normalized.length <= OFFER_MAX) return normalized;

  const slice = normalized.slice(0, OFFER_MAX);
  const lastBreak = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '), slice.lastIndexOf(', '));
  if (lastBreak >= 40) {
    return slice.slice(0, lastBreak + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  if (lastSpace >= 40) return slice.slice(0, lastSpace).trim();
  return slice.trim();
}

/**
 * Build offer one-liner from the campaign WhatsApp template message body
 * (same filled text as the Message preview tab).
 *
 * @param {object|null|undefined} template
 * @param {object|null|undefined} campaign
 * @returns {string}
 */
export function buildOfferOneLinerFromCampaignMessage(template, campaign) {
  if (!template) return '';

  try {
    const bodyParams = parseJsonArray(campaign?.body_params);
    const bodyVars = getTemplateBodyVariables(template);
    const effectiveBodyParams = bodyVars.keys.map(
      (_, idx) => bodyParams[idx] || bodyVars.examples[idx] || '',
    );
    const rawBodyText = getTemplateBodyDisplayText(template);
    const bodyText = fillBodyPreviewText(
      rawBodyText,
      effectiveBodyParams,
      bodyVars.keys,
      bodyVars.usesNamed,
    );
    return clipOfferOneLiner(bodyText);
  } catch {
    return '';
  }
}
