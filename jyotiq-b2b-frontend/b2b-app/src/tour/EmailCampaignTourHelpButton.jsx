import { CircleHelp } from 'lucide-react';
import { useLanguage } from '../i18n';
import { emailCampaignTourT, highlightEmailCampaignHelp } from './emailCampaignTour.js';

/**
 * Inline help — single-step Driver highlight for email campaign wizard.
 * @param {{ stepKey: string, setCurrentStep?: React.Dispatch<React.SetStateAction<number>>, 'aria-label'?: string, className?: string }} props
 */
export default function EmailCampaignTourHelpButton({
  stepKey,
  setCurrentStep,
  'aria-label': ariaLabelProp,
  className = '',
}) {
  const { t, language } = useLanguage();

  const ariaLabel = ariaLabelProp ?? emailCampaignTourT(t, `help.${stepKey}`, language);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        highlightEmailCampaignHelp(stepKey, { setCurrentStep, t, language });
      }}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#93c5fd] ${className}`.trim()}
    >
      <CircleHelp size={15} strokeWidth={2} aria-hidden />
    </button>
  );
}
