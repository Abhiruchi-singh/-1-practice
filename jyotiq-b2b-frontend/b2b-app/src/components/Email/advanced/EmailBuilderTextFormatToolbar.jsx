import React from 'react';
import { Bold, Italic } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  buildEmailBuilderFontSpanTags,
  EMAIL_BUILDER_FONT_OPTIONS,
  normalizeEmailBuilderFontFamily,
  toggleEmailBuilderFontStyle,
  toggleEmailBuilderFontWeight,
  wrapEmailBuilderTextSelection,
} from './emailBuilderTextFormat';

const toolbarButtonClass =
  'flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e7eb] bg-white text-[#374151] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-40';

const toolbarButtonActiveClass =
  'flex h-8 w-8 items-center justify-center rounded-md border border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]';

/**
 * Bold, italic, and font controls for title/paragraph blocks.
 * Selection → inline word styling; no selection → whole block style.
 */
export default function EmailBuilderTextFormatToolbar({
  textFieldRef,
  text,
  fontFamily = '',
  fontWeight = 'normal',
  fontStyle = 'normal',
  onTextChange,
  onPatch,
}) {
  const { t } = useLanguage();
  const resolvedFont =
    normalizeEmailBuilderFontFamily(fontFamily) || EMAIL_BUILDER_FONT_OPTIONS[0].value;
  const isBold = String(fontWeight || 'normal').toLowerCase() === 'bold';
  const isItalic = String(fontStyle || 'normal').toLowerCase() === 'italic';

  const applySelectionWrap = (openTag, closeTag) => {
    const field = textFieldRef?.current;
    const { nextText, applied } = wrapEmailBuilderTextSelection(field, text, openTag, closeTag);
    if (applied) {
      onTextChange(nextText);
    }
    return applied;
  };

  const handleBold = () => {
    const applied = applySelectionWrap('<strong>', '</strong>');
    if (!applied) {
      onPatch({ fontWeight: toggleEmailBuilderFontWeight(fontWeight) });
    }
  };

  const handleItalic = () => {
    const applied = applySelectionWrap('<em>', '</em>');
    if (!applied) {
      onPatch({ fontStyle: toggleEmailBuilderFontStyle(fontStyle) });
    }
  };

  const handleFontChange = (nextFont) => {
    const normalized = normalizeEmailBuilderFontFamily(nextFont);
    const field = textFieldRef?.current;
    const { openTag, closeTag } = buildEmailBuilderFontSpanTags(normalized);
    const { nextText, applied } = wrapEmailBuilderTextSelection(field, text, openTag, closeTag);
    if (applied) {
      onTextChange(nextText);
      return;
    }
    onPatch({ fontFamily: normalized });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <div
          className="flex items-center gap-1 rounded-lg bg-[#f3f4f6] p-1"
          role="group"
          aria-label={t('email.advancedBuilder.textFormatToolbar')}
        >
          <button
            type="button"
            onClick={handleBold}
            className={isBold ? toolbarButtonActiveClass : toolbarButtonClass}
            title={t('email.advancedBuilder.textFormatBold')}
            aria-label={t('email.advancedBuilder.textFormatBold')}
            aria-pressed={isBold}
          >
            <Bold size={15} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={handleItalic}
            className={isItalic ? toolbarButtonActiveClass : toolbarButtonClass}
            title={t('email.advancedBuilder.textFormatItalic')}
            aria-label={t('email.advancedBuilder.textFormatItalic')}
            aria-pressed={isItalic}
          >
            <Italic size={15} strokeWidth={2.5} />
          </button>
        </div>

        <select
          className="min-w-0 flex-1 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#374151] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/60"
          value={resolvedFont}
          onChange={(e) => handleFontChange(e.target.value)}
          aria-label={t('email.advancedBuilder.textFormatFont')}
        >
          {EMAIL_BUILDER_FONT_OPTIONS.map((option) => (
            <option key={option.id} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <p className="text-[10px] leading-snug text-[#8696a0]">
        {t('email.advancedBuilder.textFormatSelectionHint')}
      </p>
    </div>
  );
}
