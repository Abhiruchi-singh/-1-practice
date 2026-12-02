/** Matches {{1}} or named placeholders like {{name}}, {{city}}. */
export const TEMPLATE_VARIABLE_SPLIT_RE = /(\{\{\d+\}\}|\{\{[a-z][a-z0-9_]*\}\})/gi;

/** Preview / read-only — can use mono for chip-like tokens. */
export const MESSAGE_VARIABLE_HIGHLIGHT_CLASS =
  'rounded bg-[#dbeafe] px-0.5 font-mono font-semibold text-[#1d4ed8]';

/**
 * Editor overlay — must match textarea metrics exactly (no mono, padding, or weight changes)
 * or the caret will drift left/right of the visible text.
 */
export const MESSAGE_EDITOR_VARIABLE_HIGHLIGHT_CLASS =
  'bg-[#dbeafe] text-[#1d4ed8]';

export function isTemplateVariableToken(part) {
  return /^\{\{(\d+|[a-z][a-z0-9_]*)\}\}$/i.test(String(part || ''));
}

/** Split message text into plain segments and variable tokens. */
export function splitTemplateVariables(text) {
  return String(text || '').split(TEMPLATE_VARIABLE_SPLIT_RE);
}

/** Highlight variable placeholders for editor overlay and preview. */
export function renderTemplateVariableHighlights(
  text,
  { plainClassName = 'text-[#111b21]', variant = 'preview' } = {},
) {
  if (!text) return null;
  const variableClass =
    variant === 'editor' ? MESSAGE_EDITOR_VARIABLE_HIGHLIGHT_CLASS : MESSAGE_VARIABLE_HIGHLIGHT_CLASS;

  return splitTemplateVariables(text).map((part, index) => {
    if (isTemplateVariableToken(part)) {
      return (
        <span key={`var-${index}`} className={variableClass}>
          {part}
        </span>
      );
    }
    return (
      <span key={`txt-${index}`} className={plainClassName}>
        {part}
      </span>
    );
  });
}
