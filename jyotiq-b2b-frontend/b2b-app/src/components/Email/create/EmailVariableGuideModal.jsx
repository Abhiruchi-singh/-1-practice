import { Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import EmailBodyVariableExample from './EmailBodyVariableExample.jsx';
import EmailSubjectVariableExample from './EmailSubjectVariableExample.jsx';

/**
 * Email variable help dialog — body (full message) or subject (inbox line only).
 * @param {{
 *   isOpen: boolean,
 *   variant?: 'body' | 'subject',
 *   onClose: () => void,
 *   onAddVariable?: () => void,
 * }} props
 */
export default function EmailVariableGuideModal({
  isOpen,
  variant = 'body',
  onClose,
  onAddVariable,
}) {
  const { t } = useLanguage();
  const isSubject = variant === 'subject';

  if (!isOpen) return null;

  const title = isSubject
    ? t('email.subjectHowToUseVariable')
    : t('email.howToUseVariableBody');
  const intro = isSubject ? t('email.variableGuideIntroSubject') : t('email.variableGuideIntroBody');
  const badge = isSubject ? t('email.subjectGuideBadge') : t('email.bodyGuideBadge');

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-variable-guide-title"
        className="relative z-[201] flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#f0f2f5] px-5 py-4 sm:px-6">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2
                id="email-variable-guide-title"
                className="text-[17px] font-semibold text-[#111b21] sm:text-[18px]"
              >
                {title}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1d4ed8] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                <Sparkles size={11} />
                {badge}
              </span>
            </div>
            <p className="max-w-lg text-[13px] leading-relaxed text-[#667781]">{intro}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-[#667781] hover:bg-[#f0f2f5]"
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {isSubject ? <EmailSubjectVariableExample /> : <EmailBodyVariableExample />}
        </div>

        <div className="flex flex-col gap-2 border-t border-[#f0f2f5] p-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#e9edef] px-5 py-2.5 text-[13px] font-medium text-[#667781] hover:bg-[#f0f2f5] sm:min-w-[120px]"
          >
            {t('email.variableGuideGotIt')}
          </button>
          {onAddVariable ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddVariable();
              }}
              className="rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1e40af] sm:min-w-[140px]"
            >
              {t('email.addVariable')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
