import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { useLanguage } from '../../../i18n';
import EmailVariableActionButtons from './EmailVariableActionButtons';
import {
  buildEmailPreviewSrcDoc,
  extractEmailTemplateHtml,
  insertTextAtCursor,
} from './emailRichTextUtils';

const TEXT_ONLY_INPUT_TYPES = new Set([
  'insertText',
  'insertReplacementText',
  'deleteContentBackward',
  'deleteContentForward',
  'deleteByCut',
  'deleteByDrag',
]);

const EmailTemplateVisualEditor = forwardRef(function EmailTemplateVisualEditor(
  {
    value,
    onChange,
    storageReferenceHtml,
    id = 'email-visual-editor',
    fillAvailableHeight = false,
    onAddVariable,
    onOpenVariableGuide,
  },
  ref,
) {
  const { t } = useLanguage();
  const iframeRef = useRef(null);
  const lastSyncedHtmlRef = useRef(String(value ?? ''));
  const bodyEditedRef = useRef(false);
  const storageReferenceRef = useRef(String(storageReferenceHtml ?? value ?? ''));
  const [srcDoc, setSrcDoc] = useState(() => buildEmailPreviewSrcDoc(value));

  useEffect(() => {
    if (storageReferenceHtml != null) {
      storageReferenceRef.current = String(storageReferenceHtml);
    }
  }, [storageReferenceHtml]);

  const extractTemplateHtml = useCallback((doc) => {
    return extractEmailTemplateHtml(doc, storageReferenceRef.current);
  }, []);

  useEffect(() => {
    const next = String(value ?? '');
    if (next === lastSyncedHtmlRef.current) return;
    const keepEditedFlag = bodyEditedRef.current;
    lastSyncedHtmlRef.current = next;
    setSrcDoc(buildEmailPreviewSrcDoc(next));
    if (!keepEditedFlag) {
      bodyEditedRef.current = false;
    }
  }, [value]);

  const syncFromIframe = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const html = extractTemplateHtml(doc);
    if (html === lastSyncedHtmlRef.current) return;
    lastSyncedHtmlRef.current = html;
    onChange(html);
  }, [extractTemplateHtml, onChange]);

  useImperativeHandle(
    ref,
    () => ({
      getHtml() {
        const doc = iframeRef.current?.contentDocument;
        return doc ? extractTemplateHtml(doc) : String(value ?? '');
      },
      hasBodyChanges() {
        return bodyEditedRef.current;
      },
      insertText(text) {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        if (!iframe || !doc?.body) return;
        iframe.focus();
        doc.body.focus();
        insertTextAtCursor(doc.body, text);
        bodyEditedRef.current = true;
        syncFromIframe();
      },
      focus() {
        iframeRef.current?.contentDocument?.body?.focus();
      },
    }),
    [syncFromIframe, value, extractTemplateHtml],
  );

  const resizeIframe = useCallback((iframe) => {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      const height = doc?.documentElement?.scrollHeight ?? doc?.body?.scrollHeight;
      if (!height) return;
      iframe.style.height = `${Math.max(height + 12, 120)}px`;
    } catch {
      /* same-origin guard */
    }
  }, []);

  const handleLoad = useCallback(
    (event) => {
      const iframe = event.currentTarget;
      const doc = iframe.contentDocument;
      if (!doc) return;

      doc.designMode = 'on';
      doc.body.spellcheck = true;

      doc.querySelectorAll('style, script').forEach((el) => {
        el.setAttribute('contenteditable', 'false');
      });

      const blockFormatting = (e) => {
        if (!TEXT_ONLY_INPUT_TYPES.has(e.inputType)) {
          e.preventDefault();
        }
      };

      const handlePaste = (e) => {
        e.preventDefault();
        const text = e.clipboardData?.getData('text/plain') ?? '';
        if (!text) return;
        doc.execCommand('insertText', false, text);
      };

      const blockFormatShortcuts = (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        const key = e.key.toLowerCase();
        if (['b', 'i', 'u', 'k', 'l'].includes(key)) {
          e.preventDefault();
        }
      };

      const handleInput = () => {
        bodyEditedRef.current = true;
        syncFromIframe();
        resizeIframe(iframe);
      };

      const handleBlur = () => {
        if (!bodyEditedRef.current) return;
        syncFromIframe();
      };

      doc.addEventListener('beforeinput', blockFormatting);
      doc.addEventListener('paste', handlePaste);
      doc.addEventListener('keydown', blockFormatShortcuts);
      doc.addEventListener('drop', (e) => e.preventDefault());
      doc.addEventListener('input', handleInput);
      doc.addEventListener('blur', handleBlur, true);

      resizeIframe(iframe);
    },
    [resizeIframe, syncFromIframe],
  );

  if (!srcDoc) {
    return (
      <p className="py-8 text-center text-[12px] text-[#667781]">
        {t('email.visualEditorEmpty')}
      </p>
    );
  }

  const scrollAreaMaxHeight = fillAvailableHeight
    ? 'max-h-[min(calc(100vh-11rem),900px)]'
    : 'max-h-[min(72vh,900px)]';

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#e9edef] bg-white ${
        fillAvailableHeight ? 'flex min-h-0 flex-1 flex-col' : ''
      }`}
    >
      {(onAddVariable || onOpenVariableGuide) && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-[#f0f2f5] bg-[#fafbfc] px-3 py-2">
          <EmailVariableActionButtons
            className="shrink-0 sm:justify-end"
            guideLabelKey="howToUseVariableBody"
            onOpenGuide={onOpenVariableGuide}
            onAddVariable={onAddVariable}
          />
        </div>
      )}

      <div
        className={`overflow-y-auto overflow-x-hidden bg-[#f5f7fb] p-2 custom-scrollbar ${scrollAreaMaxHeight} ${
          fillAvailableHeight ? 'min-h-0 flex-1' : ''
        }`}
      >
        <iframe
          id={id}
          ref={iframeRef}
          title={t('email.sectionBody')}
          srcDoc={srcDoc}
          onLoad={handleLoad}
          sandbox="allow-same-origin"
          className="block w-full min-h-0 border-0 bg-white shadow-sm"
          style={{ height: '120px' }}
        />
      </div>
    </div>
  );
});

export default EmailTemplateVisualEditor;
