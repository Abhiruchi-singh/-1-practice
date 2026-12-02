import { useRef, useCallback } from 'react';
import { renderTemplateVariableHighlights } from './messagePlaceholderHighlight.jsx';

/** Shared typography — textarea and highlight layer must match byte-for-byte layout. */
const EDITOR_TEXT_CLASS =
  'whitespace-pre-wrap break-words px-0.5 py-1 text-[14px] font-normal leading-relaxed tracking-normal';

/**
 * Message body textarea with a synced highlight layer for {{variables}}.
 * @param {{
 *   id?: string,
 *   value: string,
 *   onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void,
 *   placeholder?: string,
 *   textareaRef?: React.RefObject<HTMLTextAreaElement | null>,
 *   rows?: number,
 *   className?: string,
 * }} props
 */
export default function MessageBodyField({
  id,
  value,
  onChange,
  placeholder,
  textareaRef,
  rows = 6,
  className = '',
}) {
  const backdropRef = useRef(null);

  const syncScroll = useCallback(() => {
    const textarea = textareaRef?.current;
    const backdrop = backdropRef.current;
    if (!textarea || !backdrop) return;
    backdrop.scrollTop = textarea.scrollTop;
    backdrop.scrollLeft = textarea.scrollLeft;
  }, [textareaRef]);

  const showPlaceholder = !String(value || '').trim();

  return (
    <div className={`relative min-h-[128px] ${className}`}>
      {showPlaceholder && placeholder ? (
        <p
          className={`pointer-events-none absolute inset-0 z-[2] ${EDITOR_TEXT_CLASS} text-[#94a3b8]`}
          aria-hidden
        >
          {placeholder}
        </p>
      ) : null}

      <div
        ref={backdropRef}
        className={`pointer-events-none absolute inset-0 z-0 overflow-auto ${EDITOR_TEXT_CLASS} text-[#111b21]`}
        aria-hidden
      >
        {value
          ? renderTemplateVariableHighlights(value, { variant: 'editor', plainClassName: '' })
          : '\u00a0'}
      </div>

      <textarea
        id={id}
        ref={textareaRef}
        rows={rows}
        value={value}
        onChange={onChange}
        onScroll={syncScroll}
        spellCheck
        className={`relative z-[1] w-full min-h-[128px] resize-y bg-transparent ${EDITOR_TEXT_CLASS} text-transparent caret-[#111b21] outline-none focus:ring-0`}
        style={{ WebkitTextFillColor: 'transparent' }}
        aria-label={placeholder}
      />
    </div>
  );
}
