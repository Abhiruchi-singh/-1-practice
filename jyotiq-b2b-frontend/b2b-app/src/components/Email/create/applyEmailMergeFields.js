/**
 * Replaces {{variable}} tokens with sample values for live preview.
 */
export function applyEmailMergeFields(text, variableNames, exampleValues) {
  let result = String(text ?? '');
  if (!Array.isArray(variableNames) || !variableNames.length) return result;

  variableNames.forEach((name, index) => {
    const sample = String(exampleValues?.[index] ?? '').trim();
    const replacement = sample || `{{${name}}}`;
    const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`, 'g');
    result = result.replace(re, replacement);
  });

  return result;
}

export function getPreviewSenderLabel(templateName) {
  const name = String(templateName || '').trim();
  if (!name) return 'Your Business';
  return name.length > 28 ? `${name.slice(0, 26)}…` : name;
}

export function getPreviewSenderEmail(templateName) {
  const slug = String(templateName || 'business')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug || 'business'}@mail.preview`;
}
