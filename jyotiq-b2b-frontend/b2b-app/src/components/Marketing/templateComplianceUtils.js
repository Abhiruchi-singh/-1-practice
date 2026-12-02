/**
 * WhatsApp Template Compliance & Segregation Utilities
 * Jyotiq B2B Platform
 */

/**
 * Parses raw components array from template object if stringified.
 */
export const parseTemplateComponentsSafe = (template) => {
  if (!template) return [];
  const raw = template.components;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

/**
 * Check if a WhatsApp template is classified as a Consent Request template.
 * Evaluates:
 * 1. Backend explicit flag/tag (is_consent, is_consent_template, or purpose === 'CONSENT')
 * 2. Name convention (contains 'consent', 'optin', 'opt_in')
 * 3. Component buttons (Quick Reply with 'Yes, I agree', 'agree', or payload 'opt_in')
 */
export const isConsentTemplate = (template) => {
  if (!template) return false;

  // 1. Explicit platform/backend tag
  if (
    template.is_consent === true ||
    template.is_consent === 1 ||
    template.is_consent === '1' ||
    template.is_consent_template === true ||
    template.is_consent_template === 1 ||
    template.is_consent_template === '1' ||
    template.purpose === 'CONSENT' ||
    template.template_purpose === 'consent'
  ) {
    return true;
  }

  // 2. Name heuristic check
  const name = String(template.name || template.templateName || '').toLowerCase();
  if (name.includes('consent') || name.includes('optin') || name.includes('opt_in')) {
    return true;
  }

  // 3. Button heuristic check
  const components = parseTemplateComponentsSafe(template);
  const buttonsGroup = components.find((c) => c?.type === 'BUTTONS');
  const buttons = buttonsGroup?.buttons || template.buttons || components.filter((c) => c?.type === 'BUTTON');

  const hasConsentButton = (buttons || []).some((b) => {
    const text = String(b?.text || b?.label || '').toLowerCase();
    const payload = String(b?.payload || '').toLowerCase();
    return (
      payload === 'opt_in' ||
      text.includes('agree') ||
      text.includes('opt in') ||
      text.includes('opt-in') ||
      text.includes('sehmat')
    );
  });

  if (hasConsentButton) return true;

  // 4. Body text heuristic check
  const bodyComp = components.find((c) => c?.type === 'BODY');
  const bodyText = String(bodyComp?.text || bodyComp?.named_text || template.body || '').toLowerCase();
  if (
    (bodyText.includes('consent') || bodyText.includes('opt-in') || bodyText.includes('opt in')) &&
    (bodyText.includes('agree') || bodyText.includes('receive'))
  ) {
    return true;
  }

  return false;
};
