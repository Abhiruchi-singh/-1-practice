import { HelpCircle } from 'lucide-react';
import { useLanguage } from '../../../i18n';

/**
 * Shared “How to use variable?” + “Add variable” controls (matches email body toolbar).
 * @param {{
 *   onOpenGuide?: () => void,
 *   onAddVariable?: () => void,
 *   guideLabelKey?: string,
 *   className?: string,
 *   addVariableClassName?: string,
 * }} props
 */
export default function EmailVariableActionButtons({
  onOpenGuide,
  onAddVariable,
  guideLabelKey = 'howToUseVariableBody',
  className = '',
  addVariableClassName = '',
}) {
  const { t } = useLanguage();
  const guideLabel = t(`email.${guideLabelKey}`);

  if (!onOpenGuide && !onAddVariable) return null;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 shrink-0 ${className}`.trim()}>
      {onOpenGuide ? (
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1 rounded-md border border-[#bfdbfe] bg-white px-2 py-1 text-[10px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#eff6ff]"
          aria-label={guideLabel}
        >
          <HelpCircle size={13} className="shrink-0" />
          <span className="max-w-[11rem] leading-tight sm:max-w-none">{guideLabel}</span>
        </button>
      ) : null}

      {onAddVariable ? (
        <button
          type="button"
          onClick={onAddVariable}
          className={`rounded-md bg-[#1d4ed8] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af] ${addVariableClassName}`.trim()}
        >
          {t('email.addVariable')}
        </button>
      ) : null}
    </div>
  );
}
