import { buildEmailPreviewSrcDoc, isFullEmailDocumentHtml } from '../create/emailRichTextUtils';

export function parseEmailTemplateDocument(html) {
  if (typeof document === 'undefined') return null;
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return null;
  return new DOMParser().parseFromString(buildEmailPreviewSrcDoc(trimmed), 'text/html');
}

export function serializeEmailTemplateDocument(doc, originalHtml) {
  if (!doc?.documentElement) return String(originalHtml ?? '');
  if (isFullEmailDocumentHtml(originalHtml)) {
    return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  }
  return doc.body?.innerHTML?.trim() ?? '';
}

/** Keep fragment/full-document shape aligned with how the template was originally stored. */
export function alignHtmlToStorageFormat(html, referenceHtml) {
  const content = String(html ?? '').trim();
  const reference = String(referenceHtml ?? '').trim();
  if (!content || !reference) return content;

  const contentIsFull = isFullEmailDocumentHtml(content);
  const referenceIsFull = isFullEmailDocumentHtml(reference);
  if (contentIsFull === referenceIsFull) return content;

  const doc = parseEmailTemplateDocument(content);
  if (!doc) return content;
  return serializeEmailTemplateDocument(doc, reference);
}
