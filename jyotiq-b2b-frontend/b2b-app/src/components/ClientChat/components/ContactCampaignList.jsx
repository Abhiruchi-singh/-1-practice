import { Loader2, Megaphone } from 'lucide-react';
import {
  formatCampaignDate,
  getCampaignDisplayName,
  getCampaignIdValue,
} from '../../Marketing/campaignAudienceUtils';
import { useLanguage } from '../../../i18n';

const ContactCampaignList = ({
  campaigns,
  loading,
  error,
  onRetry,
  selectedCampaignId,
  onSelectCampaign,
  dateLocale = 'en-IN',
}) => {
  const { t } = useLanguage();

  if (loading && campaigns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="animate-spin text-[#1d4ed8]" size={24} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{t('clientChat.loadingCampaigns')}</p>
      </div>
    );
  }

  if (error && campaigns.length === 0) {
    return (
      <div className="p-8 text-center py-20">
        <Megaphone className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest mb-3">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[10px] font-semibold text-[#1e40af] hover:underline"
          >
            {t('clientChat.retry')}
          </button>
        )}
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="p-8 text-center py-20">
        <Megaphone className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{t('clientChat.emptyNoCampaigns')}</p>
      </div>
    );
  }

  return (
    <>
      {campaigns.map((campaign) => {
        const id = getCampaignIdValue(campaign);
        const name = getCampaignDisplayName(campaign);
        const dateLabel = formatCampaignDate(campaign, dateLocale);
        const isActive = selectedCampaignId != null && String(selectedCampaignId) === String(id);

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectCampaign(campaign)}
            className={`w-full flex items-center gap-3 px-3 py-3 text-left border-b border-[#e9edef] transition-colors ${
              isActive ? 'bg-[#f0f2f5]' : 'hover:bg-[#f7f8fa]'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white shadow-sm ${
                isActive ? 'bg-[#7c3aed] text-white' : 'bg-[#ede9fe] text-[#7c3aed]'
              }`}
            >
              <Megaphone size={16} strokeWidth={2.2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[13px] font-medium truncate ${isActive ? 'text-[#111b21]' : 'text-[#3b4a54]'}`}>
                {name}
              </p>
              <p className="text-[10px] text-[#8696a0] mt-0.5 truncate">{dateLabel}</p>
            </div>
          </button>
        );
      })}
    </>
  );
};

export default ContactCampaignList;
