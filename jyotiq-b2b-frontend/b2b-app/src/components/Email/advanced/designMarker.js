import { DESIGN_MARKER_REGEX } from './constants';

export function stripDesignMarker(html) {
  return String(html ?? '')
    .replace(/\n?<!--JYOTIQ_EMAIL_DESIGN:[A-Za-z0-9+/=]+-->/g, '')
    .trim();
}

export function encodeDesign(design) {
  const json = JSON.stringify(design);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeDesignPayload(encoded) {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    const parsed = JSON.parse(json);
    if (parsed && Array.isArray(parsed.rows) && parsed.settings) return parsed;
  } catch {
    /* invalid payload */
  }
  return null;
}

export function extractDesignFromHtml(html) {
  const match = String(html ?? '').match(DESIGN_MARKER_REGEX);
  if (!match?.[1]) return null;
  return decodeDesignPayload(match[1]);
}

export function embedDesignInHtml(compiledHtml, design) {
  const body = stripDesignMarker(compiledHtml);
  const marker = `<!--JYOTIQ_EMAIL_DESIGN:${encodeDesign(design)}-->`;
  if (/<\/body>/i.test(body)) {
    return body.replace(/<\/body>/i, `${marker}\n</body>`);
  }
  return `${body}\n${marker}`;
}
