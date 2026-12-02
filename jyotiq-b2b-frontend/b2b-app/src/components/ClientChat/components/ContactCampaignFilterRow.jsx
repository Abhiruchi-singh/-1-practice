import React from 'react';
import { Filter } from 'lucide-react';
import InboxCampaignDropdown from './InboxCampaignDropdown';
import { useLanguage } from '../../../i18n';

const ContactCampaignFilterRow = ({
    campaigns = [],
    loading = false,
    value = '',
    onChange,
}) => {
    const { t } = useLanguage();

    return (
    <div className="flex items-center gap-2.5 px-3 py-2 border-t border-[#e9edef]/80 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
            <Filter size={13} strokeWidth={2.1} className="text-[#8696a0]" aria-hidden />
            <span className="text-[12px] font-normal text-[#667781] whitespace-nowrap">
                {t('clientChat.campaignFilter')}
            </span>
        </div>
        <InboxCampaignDropdown
            campaigns={campaigns}
            value={value}
            onChange={onChange}
            loading={loading}
        />
    </div>
    );
};

export default ContactCampaignFilterRow;
