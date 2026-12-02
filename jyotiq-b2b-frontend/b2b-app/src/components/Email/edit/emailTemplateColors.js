import { parseEmailTemplateDocument, serializeEmailTemplateDocument } from './emailTemplateDom';

/** @typedef {'background' | 'text' | 'border'} EmailTemplateColorCategory */

/** @typedef {{ id: string, category: EmailTemplateColorCategory, normalized: string, display: string, count: number, originalNormalized: string }} EmailTemplateColorSlot */

const BACKGROUND_PROPS = new Set(['background', 'background-color']);
const TEXT_PROPS = new Set(['color']);
const BORDER_PROPS = new Set([
  'border',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
]);
const BORDER_LAYOUT_PROPS = new Set([
  'border-width',
  'border-style',
  'border-radius',
  'border-spacing',
  'border-collapse',
]);

const SKIP_VALUES = new Set(['transparent', 'inherit', 'initial', 'unset', 'currentcolor', 'none']);

function colorTokenPattern() {
  return /(#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|rgba?\([^)]+\)|hsla?\([^)]+\))/gi;
}

function findColorTokens(value) {
  return [...String(value ?? '').matchAll(colorTokenPattern())];
}

function expandHex(hex) {
  const raw = hex.replace('#', '').toLowerCase();
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  if (raw.length === 4) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return `#${raw.slice(0, 6)}`;
}

function rgbToHex(r, g, b) {
  const to = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Normalize a CSS color to lowercase #rrggbb when possible. */
export function normalizeTemplateColor(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (SKIP_VALUES.has(lower)) return null;
  if (lower.includes('gradient') || lower.includes('url(')) return null;

  if (/^#([0-9a-f]{3,8})$/i.test(trimmed)) {
    return expandHex(trimmed);
  }

  const rgbMatch = lower.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/,
  );
  if (rgbMatch) {
    return rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3]));
  }

  return null;
}

function extractColorsFromDeclaration(prop, value, category) {
  const propName = prop.trim().toLowerCase();
  const rawValue = String(value ?? '').trim();
  if (!rawValue || rawValue.toLowerCase().includes('gradient')) return [];

  let allowed = null;
  if (category === 'background' && BACKGROUND_PROPS.has(propName)) allowed = true;
  if (category === 'text' && TEXT_PROPS.has(propName)) allowed = true;
  if (category === 'border' && (BORDER_PROPS.has(propName) || propName.startsWith('border'))) {
    allowed =
      !BORDER_LAYOUT_PROPS.has(propName) && (propName.includes('color') || propName === 'border');
  }
  if (!allowed) return [];

  const found = [];
  const whole = normalizeTemplateColor(rawValue);
  if (whole) {
    found.push({ raw: rawValue, normalized: whole });
    return found;
  }

  for (const match of findColorTokens(rawValue)) {
    const token = match[0];
    const normalized = normalizeTemplateColor(token);
    if (normalized) found.push({ raw: token, normalized });
  }
  return found;
}

function parseStyleAttribute(styleText) {
  return String(styleText ?? '')
    .split(';')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const idx = chunk.indexOf(':');
      if (idx === -1) return null;
      return {
        prop: chunk.slice(0, idx).trim(),
        value: chunk.slice(idx + 1).trim(),
      };
    })
    .filter(Boolean);
}

function replaceColorTokenInString(value, fromNormalized, toColor) {
  return String(value ?? '').replace(colorTokenPattern(), (token) => {
    const normalized = normalizeTemplateColor(token);
    return normalized === fromNormalized ? toColor : token;
  });
}

function replaceColorsInStyle(styleText, fromNormalized, toColor, category) {
  const declarations = parseStyleAttribute(styleText);
  if (!declarations.length) return styleText;

  let changed = false;
  const next = declarations.map(({ prop, value }) => {
    const propName = prop.toLowerCase();
    let allowed = false;
    if (category === 'background' && BACKGROUND_PROPS.has(propName)) allowed = true;
    if (category === 'text' && TEXT_PROPS.has(propName)) allowed = true;
    if (category === 'border' && (BORDER_PROPS.has(propName) || propName.startsWith('border'))) {
      allowed =
        !BORDER_LAYOUT_PROPS.has(propName) && (propName.includes('color') || propName === 'border');
    }
    if (!allowed) return `${prop}: ${value}`;

    const whole = normalizeTemplateColor(value);
    if (whole === fromNormalized) {
      changed = true;
      return `${prop}: ${toColor}`;
    }

    const replaced = replaceColorTokenInString(value, fromNormalized, toColor);
    if (replaced !== value) {
      changed = true;
      return `${prop}: ${replaced}`;
    }
    return `${prop}: ${value}`;
  });

  return changed ? next.join('; ') : styleText;
}

/** Replace one normalized color within a single category only. */
export function replaceTemplateColor(html, fromNormalized, toColor, category) {
  const original = String(html ?? '');
  const from = normalizeTemplateColor(fromNormalized);
  const to = normalizeTemplateColor(toColor) || String(toColor ?? '').trim();
  if (!original || !from || !to || from === to) return original;

  const doc = parseEmailTemplateDocument(original);
  if (!doc) return original;

  doc.querySelectorAll('[style]').forEach((el) => {
    const style = el.getAttribute('style');
    if (!style) return;
    const updated = replaceColorsInStyle(style, from, to, category);
    if (updated !== style) el.setAttribute('style', updated);
  });

  if (category === 'background') {
    doc.querySelectorAll('[bgcolor]').forEach((el) => {
      const raw = el.getAttribute('bgcolor');
      if (normalizeTemplateColor(raw) === from) {
        el.setAttribute('bgcolor', to);
      }
    });
  }

  if (category === 'text') {
    doc.querySelectorAll('font[color]').forEach((el) => {
      const raw = el.getAttribute('color');
      if (normalizeTemplateColor(raw) === from) {
        el.setAttribute('color', to);
      }
    });
  }

  return serializeEmailTemplateDocument(doc, original);
}

function buildColorMap(doc, category) {
  /** @type {Map<string, { normalized: string, display: string, count: number }>} */
  const map = new Map();

  const add = (raw, normalized) => {
    if (!normalized) return;
    const existing = map.get(normalized);
    if (existing) {
      existing.count += 1;
      return;
    }
    map.set(normalized, {
      normalized,
      display: raw || normalized,
      count: 1,
    });
  };

  doc.querySelectorAll('[style]').forEach((el) => {
    parseStyleAttribute(el.getAttribute('style')).forEach(({ prop, value }) => {
      extractColorsFromDeclaration(prop, value, category).forEach(({ raw, normalized }) => {
        add(raw, normalized);
      });
    });
  });

  if (category === 'background') {
    doc.querySelectorAll('[bgcolor]').forEach((el) => {
      const raw = el.getAttribute('bgcolor');
      add(raw, normalizeTemplateColor(raw));
    });
  }

  if (category === 'text') {
    doc.querySelectorAll('font[color]').forEach((el) => {
      const raw = el.getAttribute('color');
      add(raw, normalizeTemplateColor(raw));
    });
  }

  return map;
}

function mapToSortedSlots(category, map) {
  return [...map.values()]
    .sort((a, b) => a.normalized.localeCompare(b.normalized))
    .map((entry, index) => ({
      id: `${category}-${entry.normalized}-${index}`,
      category,
      normalized: entry.normalized,
      display: entry.display,
      count: entry.count,
      originalNormalized: entry.normalized,
    }));
}

/** Detect unique template colors grouped by usage type. */
export function extractTemplateColorSlots(html) {
  const doc = parseEmailTemplateDocument(html);
  if (!doc) {
    return { backgrounds: [], texts: [], borders: [], all: [] };
  }

  const backgrounds = mapToSortedSlots('background', buildColorMap(doc, 'background'));
  const texts = mapToSortedSlots('text', buildColorMap(doc, 'text'));
  const borders = mapToSortedSlots('border', buildColorMap(doc, 'border'));

  return {
    backgrounds,
    texts,
    borders,
    all: [...backgrounds, ...texts, ...borders],
  };
}

/** Apply saved color replacements onto original HTML using stable slot ids. */
export function applyEmailTemplateColorReplacements(originalHtml, replacements) {
  let result = String(originalHtml ?? '');
  if (!result || !replacements?.length) return result;

  replacements.forEach(({ category, fromNormalized, toColor }) => {
    result = replaceTemplateColor(result, fromNormalized, toColor, category);
  });
  return result;
}
