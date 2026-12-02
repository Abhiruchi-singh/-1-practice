import React, { useCallback } from 'react';

function buildSrcDoc(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return '';
  const isFullDocument = /<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
  if (isFullDocument) return trimmed;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="margin:0;padding:0;">${trimmed}</body></html>`;
}

/**
 * Renders compiled email HTML in an isolated iframe (table layouts, full documents).
 */
export default function EmailBuilderBodyIframe({ html, title = 'Email preview', minHeight = 320 }) {
  const srcDoc = buildSrcDoc(html);

  const handleLoad = useCallback((event) => {
    const iframe = event.currentTarget;
    try {
      const doc = iframe.contentDocument;
      const height = doc?.documentElement?.scrollHeight ?? doc?.body?.scrollHeight;
      if (height) {
        iframe.style.height = `${Math.max(height + 8, minHeight)}px`;
      }
    } catch {
      // keep default min height
    }
  }, [minHeight]);

  if (!srcDoc) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-[#d1d5db] bg-[#f9fafb] text-[12px] text-[#6b7280]"
        style={{ minHeight }}
      >
        —
      </div>
    );
  }

  return (
    <iframe
      title={title}
      srcDoc={srcDoc}
      onLoad={handleLoad}
      sandbox="allow-same-origin"
      className="block w-full border-0 bg-transparent"
      style={{ minHeight }}
    />
  );
}
