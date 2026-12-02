/** True when editor HTML has no meaningful content. */
export function isEmailEditorEmpty(html) {
  const raw = String(html || '')
    .replace(/<br\s*\/?>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .trim();
  return !raw;
}

/** True when template needs visual iframe editor (design-heavy HTML emails). */
export function shouldUseVisualEmailEditor(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return false;
  if (isFullEmailDocumentHtml(trimmed)) return true;
  if (!/<table[\s>]/i.test(trimmed)) return false;
  if (/\sstyle\s*=/i.test(trimmed)) return true;
  if (/\sbgcolor\s*=/i.test(trimmed)) return true;
  if (/\sbackground\s*=/i.test(trimmed)) return true;
  if (/<style[\s>]/i.test(trimmed)) return true;
  return false;
}

/** @deprecated Use shouldUseVisualEmailEditor */
export const shouldUseHtmlSourceEditor = shouldUseVisualEmailEditor;

/** Wrap partial HTML in a document shell for iframe preview/editing. */
export function buildEmailPreviewSrcDoc(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return '';
  if (isFullEmailDocumentHtml(trimmed)) return trimmed;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="margin:0;padding:0;">${trimmed}</body></html>`;
}

/** Serialize iframe/document HTML back to stored template format. */
export function extractEmailDocumentHtml(doc) {
  if (!doc?.documentElement) return '';
  const root = doc.documentElement;
  if (root.tagName === 'HTML') {
    return `<!DOCTYPE html>\n${root.outerHTML}`;
  }
  return doc.body?.innerHTML?.trim() ?? '';
}

/**
 * Serialize iframe HTML using the same shape as the loaded template
 * (fragment vs full document) so layout/style attributes are not wrapped or stripped.
 */
export function extractEmailTemplateHtml(doc, storageReferenceHtml) {
  if (!doc?.documentElement) return '';
  const reference = String(storageReferenceHtml ?? '').trim();
  if (isFullEmailDocumentHtml(reference)) {
    return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  }
  return doc.body?.innerHTML?.trim() ?? '';
}

function getEditableTextNodes(root) {
  if (!root) return [];
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    const parentTag = current.parentElement?.tagName;
    if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE') {
      nodes.push(current);
    }
    current = walker.nextNode();
  }
  return nodes;
}

/** Remove only dangerous markup; keep inline styles and layout attributes intact. */
export function prepareDesignedEmailBodyForSave(html) {
  let out = String(html ?? '').trim();
  if (!out) return '';
  out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  out = out.replace(/<script\b[^>]*\/>/gi, '');
  out = out.replace(/\s(on\w+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return out.trim();
}

/**
 * Copy text edits from the visual editor back onto the original HTML.
 * Original tags, styles, tables, and layout are preserved — only text changes.
 */
export function mergeDesignedEmailTextContent(originalHtml, editedHtml) {
  const original = String(originalHtml ?? '').trim();
  const edited = String(editedHtml ?? '').trim();
  if (!original) return prepareDesignedEmailBodyForSave(edited);
  if (!edited) return original;

  if (typeof document === 'undefined') {
    return prepareDesignedEmailBodyForSave(edited);
  }

  const parser = new DOMParser();
  const origDoc = parser.parseFromString(buildEmailPreviewSrcDoc(original), 'text/html');
  const editDoc = parser.parseFromString(buildEmailPreviewSrcDoc(edited), 'text/html');

  const origNodes = getEditableTextNodes(origDoc.body);
  const editNodes = getEditableTextNodes(editDoc.body);

  if (!origNodes.length || origNodes.length !== editNodes.length) {
    return original;
  }

  origNodes.forEach((node, index) => {
    node.nodeValue = editNodes[index].nodeValue ?? '';
  });

  if (isFullEmailDocumentHtml(original)) {
    return `<!DOCTYPE html>\n${origDoc.documentElement.outerHTML}`;
  }

  const merged = origDoc.body?.innerHTML?.trim() ?? '';
  return merged || prepareDesignedEmailBodyForSave(edited);
}

/** True when HTML is a full email document (not a simple rich-text fragment). */
export function isFullEmailDocumentHtml(html) {
  const trimmed = String(html ?? '').trim();
  return /<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
}

/** Strip unsafe tags/attrs; keep email-safe formatting HTML. */
export function normalizeEmailHtml(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return '';

  if (typeof document === 'undefined') return trimmed;

  const div = document.createElement('div');
  div.innerHTML = trimmed;

  div.querySelectorAll('script, style, iframe, object, embed').forEach((n) => n.remove());

  div.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style') {
        el.removeAttribute(attr.name);
      }
    });
    if (el.tagName === 'A') {
      const href = el.getAttribute('href');
      if (!href || /^javascript:/i.test(href)) {
        el.removeAttribute('href');
      } else {
        el.setAttribute('rel', 'noopener noreferrer');
        el.setAttribute('target', '_blank');
      }
    }
  });

  const out = div.innerHTML.trim();
  if (isEmailEditorEmpty(out)) return '';
  return out;
}

/**
 * Sanitize imported/full email HTML while preserving inline styles and table layout.
 * Use on edit/save for templates that rely on style="" attributes.
 */
export function sanitizeEmailTemplateHtml(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return '';

  if (typeof document === 'undefined') return trimmed;

  const wasFullDocument = isFullEmailDocumentHtml(trimmed);
  const doc = new DOMParser().parseFromString(trimmed, 'text/html');

  doc.querySelectorAll('script, iframe, object, embed').forEach((n) => n.remove());

  doc.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
    });
    if (el.tagName === 'A') {
      const href = el.getAttribute('href');
      if (!href || /^javascript:/i.test(href)) {
        el.removeAttribute('href');
      } else {
        el.setAttribute('rel', 'noopener noreferrer');
        el.setAttribute('target', '_blank');
      }
    }
  });

  if (wasFullDocument) {
    return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  }

  const out = doc.body?.innerHTML?.trim() ?? trimmed;
  if (isEmailEditorEmpty(out)) return '';
  return out;
}

/** Insert plain text at caret inside contenteditable. */
export function insertTextAtCursor(editorEl, text) {
  if (!editorEl) return;
  editorEl.focus();

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    editorEl.appendChild(document.createTextNode(text));
    return;
  }

  const range = selection.getRangeAt(0);
  if (!editorEl.contains(range.commonAncestorContainer)) {
    range.selectNodeContents(editorEl);
    range.collapse(false);
  }

  range.deleteContents();
  const node = document.createTextNode(text);
  range.insertNode(node);
  range.setStartAfter(node);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}
