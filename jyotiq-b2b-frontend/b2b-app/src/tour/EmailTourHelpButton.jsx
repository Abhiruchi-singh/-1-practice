import { CircleHelp } from 'lucide-react';
import { useLanguage } from '../i18n';
import { emailTourT, highlightEmailCreateTemplateHelp } from './emailCreateTemplateTour.js';
import { emailSendTourT, highlightEmailSendHelp } from './emailSendTour.js';

/**
 * Inline help — opens single-step Driver highlight for email pages.
 * @param {{ stepKey: string, variant?: 'create' | 'send', 'aria-label'?: string, className?: string }} props
 */
export default function EmailTourHelpButton({
  stepKey,
  variant = 'create',
  'aria-label': ariaLabelProp,
  className = '',
}) {
  const { t, language } = useLanguage();

  const tourT = variant === 'send' ? emailSendTourT : emailTourT;
  const highlightHelp =
    variant === 'send' ? highlightEmailSendHelp : highlightEmailCreateTemplateHelp;

  const ariaLabel = ariaLabelProp ?? tourT(t, `help.${stepKey}`, language);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        highlightHelp(stepKey, { t, language });
      }}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#93c5fd] ${className}`.trim()}
    >
      <CircleHelp size={15} strokeWidth={2} aria-hidden />
    </button>
  );
}
