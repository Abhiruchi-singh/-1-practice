import { parseEmailTemplateDocument, serializeEmailTemplateDocument } from './emailTemplateDom';

/** @typedef {{ id: string, index: number, src: string, alt: string }} EmailTemplateImage */

/** Detect all `<img>` tags in template HTML (order preserved). */
export function extractEmailTemplateImages(html) {
  const doc = parseEmailTemplateDocument(html);
  if (!doc) return [];

  return [...doc.querySelectorAll('img[src]')]
    .map((img, index) => {
      const src = String(img.getAttribute('src') ?? '').trim();
      if (!src) return null;
      return {
        id: `email-img-${index}`,
        index,
        src,
        alt: String(img.getAttribute('alt') ?? '').trim(),
      };
    })
    .filter(Boolean);
}

/** Replace one image `src` by index — all other HTML stays unchanged. */
export function replaceEmailTemplateImageAtIndex(html, index, newSrc) {
  const trimmedSrc = String(newSrc ?? '').trim();
  const original = String(html ?? '');
  if (!original || !trimmedSrc || index < 0) return original;

  const doc = parseEmailTemplateDocument(original);
  if (!doc) return original;

  const imgs = [...doc.querySelectorAll('img[src]')];
  const target = imgs[index];
  if (!target) return original;

  target.setAttribute('src', trimmedSrc);
  return serializeEmailTemplateDocument(doc, original);
}

/** Copy image src changes from working HTML onto the original template HTML. */
export function applyEmailTemplateImageReplacements(originalHtml, workingHtml) {
  const original = String(originalHtml ?? '');
  const working = String(workingHtml ?? '');
  if (!original || original === working) return original;

  const origImages = extractEmailTemplateImages(original);
  const workImages = extractEmailTemplateImages(working);
  if (!origImages.length) return original;

  let result = original;
  origImages.forEach((img, i) => {
    const nextSrc = workImages[i]?.src;
    if (nextSrc && nextSrc !== img.src) {
      result = replaceEmailTemplateImageAtIndex(result, img.index, nextSrc);
    }
  });
  return result;
}

export function getEmailImageFileName(src) {
  try {
    const url = new URL(src, 'https://placeholder.local');
    const segment = url.pathname.split('/').filter(Boolean).pop();
    return segment ? decodeURIComponent(segment) : src;
  } catch {
    const segment = String(src).split('/').filter(Boolean).pop();
    return segment || src;
  }
}
