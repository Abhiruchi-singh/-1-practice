import React from 'react';
import { useLanguage } from '../../../i18n';

export const CAMPAIGN_DELIVERY_STATUS_OPTIONS = [
    { value: 'sent', labelKey: 'whatsappLogs.statusSent' },
    { value: 'delivered', labelKey: 'whatsappLogs.statusDelivered' },
    { value: 'read', labelKey: 'whatsappLogs.statusRead' },
    { value: 'failed', labelKey: 'whatsappLogs.statusFailed' },
];

const EMPTY_COUNTS = Object.freeze({
    sent: 0,
    delivered: 0,
    read: 0,
    failed: 0,
});

export const buildCampaignDeliveryStatusCounts = (members = []) => {
    const counts = { ...EMPTY_COUNTS };
    for (const contact of members) {
        const status = String(contact?.campaign_status ?? '').trim().toLowerCase();
        if (Object.prototype.hasOwnProperty.call(counts, status)) {
            counts[status] += 1;
        }
    }
    return counts;
};

const formatCount = (count) => (count > 99 ? '99+' : String(count));

const ContactCampaignStatusFilterRow = ({
    value = '',
    onChange,
    counts = EMPTY_COUNTS,
}) => {
    const { t } = useLanguage();

    return (
        <div
            className="border-t border-[#e9edef]/80"
            role="group"
            aria-label={t('whatsappLogs.filterByDeliveryStatus')}
        >
            <div className="flex items-center gap-0 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {CAMPAIGN_DELIVERY_STATUS_OPTIONS.map((option) => {
                    const isActive = value === option.value;
                    const count = counts[option.value] ?? 0;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => onChange?.(isActive ? '' : option.value)}
                            className={`relative flex shrink-0 items-center gap-1 whitespace-nowrap px-2.5 py-2 text-[11px] leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/30 focus-visible:ring-offset-1 rounded-sm ${
                                isActive
                                    ? 'font-semibold text-[#1d4ed8]'
                                    : 'font-medium text-[#667781] hover:text-[#3b4a54]'
                            }`}
                        >
                            <span>{t(option.labelKey)}</span>
                            <span
                                className={`min-w-[1ch] text-right tabular-nums text-[10px] font-semibold ${
                                    isActive ? 'text-[#1d4ed8]' : 'text-[#8696a0]'
                                }`}
                            >
                                {formatCount(count)}
                            </span>
                            {isActive && (
                                <span
                                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[#1d4ed8]"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default ContactCampaignStatusFilterRow;
