/** Web-safe font stacks for email clients. */
export const EMAIL_BUILDER_FONT_OPTIONS = [
  { id: 'arial', label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { id: 'georgia', label: 'Georgia', value: 'Georgia, Times, serif' },
  { id: 'times', label: 'Times New Roman', value: "'Times New Roman', Times, serif" },
  { id: 'verdana', label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { id: 'trebuchet', label: 'Trebuchet MS', value: "'Trebuchet MS', sans-serif" },
  { id: 'courier', label: 'Courier New', value: "'Courier New', Courier, monospace" },
];

const ALLOWED_INLINE_TAGS = new Set(['strong', 'b', 'em', 'i', 'span', 'br']);
const ALLOWED_SPAN_STYLES = new Set(['font-family', 'font-weight', 'font-style']);

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractAllowedSpanStyle(styleText) {
  const parts = String(styleText || '')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  const allowed = [];
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const key = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim();
    if (!ALLOWED_SPAN_STYLES.has(key) || !value) continue;
    allowed.push(`${key}:${value}`);
  }
  return allowed.join(';');
}

function serializeAllowedInlineNode(node) {
  if (!node) return '';

  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent);
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const tag = node.tagName.toLowerCase();
  const inner = Array.from(node.childNodes).map(serializeAllowedInlineNode).join('');

  if (!ALLOWED_INLINE_TAGS.has(tag)) {
    return inner;
  }

  if (tag === 'br') {
    return '<br />';
  }

  if (tag === 'span') {
    const style = extractAllowedSpanStyle(node.getAttribute('style'));
    if (!style) return inner;
    return `<span style="${escapeHtml(style)}">${inner}</span>`;
  }

  return `<${tag}>${inner}</${tag}>`;
}

/**
 * Convert limited inline HTML (bold/italic/font spans) into email-safe HTML.
 * Plain text and {{variables}} are escaped.
 * @param {string} raw
 * @returns {string}
 */
export function renderEmailBuilderInlineHtml(raw) {
  const text = String(raw ?? '');
  if (!text) return '';
  if (!/<[a-z][\s\S]*>/i.test(text)) {
    return escapeHtml(text);
  }

  if (typeof DOMParser === 'undefined') {
    return escapeHtml(text);
  }

  const doc = new DOMParser().parseFromString(`<div>${text}</div>`, 'text/html');
  return Array.from(doc.body.childNodes).map(serializeAllowedInlineNode).join('');
}

/**
 * @param {string} fontFamily
 * @returns {string}
 */
export function normalizeEmailBuilderFontFamily(fontFamily) {
  const value = String(fontFamily || '').trim();
  if (!value) return '';
  const known = EMAIL_BUILDER_FONT_OPTIONS.find((option) => option.value === value);
  return known?.value || value;
}

/**
 * Wrap the current field selection with inline markup.
 * @param {HTMLInputElement | HTMLTextAreaElement | null} fieldEl
 * @param {string} currentText
 * @param {string} openTag
 * @param {string} closeTag
 * @returns {{ nextText: string, applied: boolean }}
 */
export function wrapEmailBuilderTextSelection(fieldEl, currentText, openTag, closeTag) {
  const current = String(currentText ?? '');
  if (!fieldEl || typeof fieldEl.selectionStart !== 'number') {
    return { nextText: current, applied: false };
  }

  const start = fieldEl.selectionStart;
  const end = fieldEl.selectionEnd ?? start;
  const selected = current.slice(start, end);
  if (!selected) {
    return { nextText: current, applied: false };
  }

  const next = `${current.slice(0, start)}${openTag}${selected}${closeTag}${current.slice(end)}`;
  const selectStart = start + openTag.length;
  const selectEnd = selectStart + selected.length;

  requestAnimationFrame(() => {
    fieldEl.focus();
    fieldEl.setSelectionRange(selectStart, selectEnd);
  });

  return { nextText: next, applied: true };
}

/**
 * @param {string} fontFamily
 * @returns {{ openTag: string, closeTag: string }}
 */
export function buildEmailBuilderFontSpanTags(fontFamily) {
  const family = normalizeEmailBuilderFontFamily(fontFamily);
  const openTag = `<span style="font-family:${family}">`;
  return { openTag, closeTag: '</span>' };
}

/**
 * @param {string | undefined} fontWeight
 * @returns {'bold' | 'normal'}
 */
export function toggleEmailBuilderFontWeight(fontWeight) {
  return String(fontWeight || 'normal').toLowerCase() === 'bold' ? 'normal' : 'bold';
}

/**
 * @param {string | undefined} fontStyle
 * @returns {'italic' | 'normal'}
 */
export function toggleEmailBuilderFontStyle(fontStyle) {
  return String(fontStyle || 'normal').toLowerCase() === 'italic' ? 'normal' : 'italic';
}

/**
 * @param {{ fontFamily?: string, fontWeight?: string, fontStyle?: string, color?: string, textAlign?: string }} blockStyle
 * @param {string} text
 * @returns {string}
 */
export function getEmailBuilderTextContainerStyle(blockStyle) {
  const styles = [];
  if (blockStyle.fontFamily) styles.push(`font-family:${blockStyle.fontFamily}`);
  if (blockStyle.fontWeight) styles.push(`font-weight:${blockStyle.fontWeight}`);
  if (blockStyle.fontStyle) styles.push(`font-style:${blockStyle.fontStyle}`);
  if (blockStyle.color) styles.push(`color:${blockStyle.color}`);
  if (blockStyle.textAlign) styles.push(`text-align:${blockStyle.textAlign}`);
  return styles.join(';');
}
