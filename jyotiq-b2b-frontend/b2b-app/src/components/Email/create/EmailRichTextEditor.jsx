import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Quote,
  Heading1,
  Heading2,
  Heading3,
  RemoveFormatting,
  Braces,
} from 'lucide-react';
import { useLanguage } from '../../../i18n';
import EmailVariableActionButtons from './EmailVariableActionButtons';
import {
  insertTextAtCursor,
  isEmailEditorEmpty,
  normalizeEmailHtml,
} from './emailRichTextUtils';

const TOOLBAR_BTN =
  'flex h-8 w-8 items-center justify-center rounded-lg text-[#54656f] transition-colors hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:opacity-40 disabled:pointer-events-none';
const TOOLBAR_BTN_ACTIVE = 'bg-[#dbeafe] text-[#1e40af]';

/** Shared with placeholder overlay so caret lines up with hint text. */
const EDITOR_SURFACE_CLASS =
  'px-3 py-3 text-[13px] leading-[1.625] text-[#111b21]';

function ToolbarDivider() {
  return <div className="mx-0.5 h-5 w-px shrink-0 bg-[#e9edef]" aria-hidden />;
}

function ToolbarButton({ title, active, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`${TOOLBAR_BTN} ${active ? TOOLBAR_BTN_ACTIVE : ''}`}
    >
      {children}
    </button>
  );
}

const EmailRichTextEditor = forwardRef(function EmailRichTextEditor(
  {
    value,
    onChange,
    placeholder,
    id = 'email-body-editor',
    onAddVariable,
    onOpenVariableGuide,
    fillAvailableHeight = false,
    hideFooterHint = false,
  },
  ref,
) {
  const { t } = useLanguage();
  const editorRef = useRef(null);
  const [activeFormats, setActiveFormats] = useState({});

  const syncFromEditor = useCallback(() => {
    const html = normalizeEmailHtml(editorRef.current?.innerHTML ?? '');
    onChange(html);
  }, [onChange]);

  useImperativeHandle(
    ref,
    () => ({
      insertText(text) {
        editorRef.current?.focus();
        insertTextAtCursor(editorRef.current, text);
        syncFromEditor();
      },
      focus() {
        editorRef.current?.focus();
      },
    }),
    [syncFromEditor],
  );

  const refreshActiveFormats = useCallback(() => {
    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      unorderedList: document.queryCommandState('insertUnorderedList'),
      orderedList: document.queryCommandState('insertOrderedList'),
    });
  }, []);

  const runCommand = useCallback(
    (command, commandValue = null) => {
      editorRef.current?.focus();
      try {
        document.execCommand(command, false, commandValue);
      } catch {
        /* unsupported command */
      }
      syncFromEditor();
      refreshActiveFormats();
    },
    [syncFromEditor, refreshActiveFormats],
  );

  const handleLink = useCallback(() => {
    const url = window.prompt(t('email.editorLinkPrompt'), 'https://');
    if (!url?.trim()) return;
    runCommand('createLink', url.trim());
  }, [runCommand, t]);

  const handleInsertVariable = useCallback(() => {
    onAddVariable?.();
  }, [onAddVariable]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement === el) return;
    const next = value || '';
    if (el.innerHTML !== next) {
      el.innerHTML = next;
    }
  }, [value]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (!value && isEmailEditorEmpty(el.innerHTML)) {
      el.innerHTML = '';
    }
  }, []);

  const showPlaceholder = isEmailEditorEmpty(value);

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#e9edef] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#bfdbfe]/80 transition-shadow ${
        fillAvailableHeight ? 'xl:flex xl:min-h-0 xl:flex-1 xl:flex-col' : ''
      }`}
    >
      <div
        className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-[#f0f2f5] bg-[#fafbfc] px-2 py-1.5"
        role="toolbar"
        aria-label={t('email.editorToolbarLabel')}
      >
        <ToolbarButton
          title={t('email.editorBold')}
          active={activeFormats.bold}
          onClick={() => runCommand('bold')}
        >
          <Bold size={15} />
        </ToolbarButton>
        <ToolbarButton
          title={t('email.editorItalic')}
          active={activeFormats.italic}
          onClick={() => runCommand('italic')}
        >
          <Italic size={15} />
        </ToolbarButton>
        <ToolbarButton
          title={t('email.editorUnderline')}
          active={activeFormats.underline}
          onClick={() => runCommand('underline')}
        >
          <Underline size={15} />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton title={t('email.editorH1')} onClick={() => runCommand('formatBlock', 'h1')}>
          <Heading1 size={15} />
        </ToolbarButton>
        <ToolbarButton title={t('email.editorH2')} onClick={() => runCommand('formatBlock', 'h2')}>
          <Heading2 size={15} />
        </ToolbarButton>
        <ToolbarButton title={t('email.editorH3')} onClick={() => runCommand('formatBlock', 'h3')}>
          <Heading3 size={15} />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title={t('email.editorBulletList')}
          active={activeFormats.unorderedList}
          onClick={() => runCommand('insertUnorderedList')}
        >
          <List size={15} />
        </ToolbarButton>
        <ToolbarButton
          title={t('email.editorNumberedList')}
          active={activeFormats.orderedList}
          onClick={() => runCommand('insertOrderedList')}
        >
          <ListOrdered size={15} />
        </ToolbarButton>
        <ToolbarButton title={t('email.editorQuote')} onClick={() => runCommand('formatBlock', 'blockquote')}>
          <Quote size={15} />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton title={t('email.editorLink')} onClick={handleLink}>
          <Link2 size={15} />
        </ToolbarButton>
        <ToolbarButton title={t('email.editorClearFormat')} onClick={() => runCommand('removeFormat')}>
          <RemoveFormatting size={15} />
        </ToolbarButton>

        <ToolbarDivider />

        {onAddVariable ? (
          <>
            <ToolbarButton title={t('email.editorInsertVariable')} onClick={handleInsertVariable}>
              <Braces size={15} />
            </ToolbarButton>

            <EmailVariableActionButtons
              className="ml-1 flex-1 sm:flex-initial sm:ml-auto sm:justify-end"
              addVariableClassName="sm:ml-0"
              guideLabelKey="howToUseVariableBody"
              onOpenGuide={onOpenVariableGuide}
              onAddVariable={onAddVariable}
            />
          </>
        ) : null}
      </div>

      <div
        className={`relative bg-white ${
          fillAvailableHeight
            ? 'min-h-[220px] xl:flex xl:min-h-[min(280px,40vh)] xl:flex-1 xl:flex-col'
            : 'min-h-[220px]'
        }`}
      >
        {showPlaceholder && (
          <p
            className={`pointer-events-none absolute inset-x-0 top-0 z-[1] ${EDITOR_SURFACE_CLASS} text-[#8696a0]`}
            aria-hidden
          >
            {placeholder}
          </p>
        )}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={placeholder}
          className={`email-rich-editor relative z-[2] w-full overflow-y-auto custom-scrollbar outline-none [&_a]:text-[#1d4ed8] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-[#bfdbfe] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[#647781] [&_h1]:text-[20px] [&_h1]:font-bold [&_h1]:leading-snug [&_h2]:text-[17px] [&_h2]:font-semibold [&_h2]:leading-snug [&_h3]:text-[15px] [&_h3]:font-semibold [&_li]:ml-4 [&_ol]:my-2 [&_ol]:list-decimal [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_ul]:my-2 [&_ul]:list-disc ${EDITOR_SURFACE_CLASS} ${
            fillAvailableHeight
              ? 'min-h-[220px] max-h-[min(52vh,520px)] xl:max-h-none xl:min-h-[min(280px,40vh)] xl:flex-1'
              : 'min-h-[220px] max-h-[min(52vh,520px)]'
          }`}
          onInput={syncFromEditor}
          onBlur={syncFromEditor}
          onKeyUp={refreshActiveFormats}
          onMouseUp={refreshActiveFormats}
        />
      </div>

      {!hideFooterHint && (
        <p className="shrink-0 border-t border-[#f0f2f5] bg-[#fafbfc] px-3 py-1.5 text-[10px] text-[#8696a0]">
          {t('email.editorFooterHint')}
        </p>
      )}
    </div>
  );
});

export default EmailRichTextEditor;
