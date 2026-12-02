import { Wand2 } from 'lucide-react';
import { useLanguage } from '../i18n';
import { emailAdvancedBuilderTourT } from './emailAdvancedBuilderTour.js';

/** Matches EmailCampaignFloatingNav hint button (emailCampaignUi.jsx). */
const HINT_BUTTON_CLASS =
  'flex items-center gap-1 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/25 to-amber-400/15 px-3 py-2 text-[11px] font-semibold text-amber-100 transition-all hover:from-amber-500/35 hover:to-amber-400/25 hover:text-white';

/**
 * Starts the full visual builder guided tour (Driver.js).
 */
export default function EmailAdvancedBuilderTourHintButton({
  onStartTour,
  className = '',
}) {
  const { t, language } = useLanguage();
  const tipLabel = emailAdvancedBuilderTourT(t, 'floatingTip', language);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onStartTour?.();
      }}
      className={`${HINT_BUTTON_CLASS} ${className}`.trim()}
      title={tipLabel}
    >
      <Wand2 size={14} className="shrink-0" aria-hidden />
      {tipLabel}
    </button>
  );
}
