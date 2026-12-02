import React from 'react';
import { INBOX_FILTERS } from '../../../utils/whatsappInboxContact';
import { useLanguage } from '../../../i18n';

const ContactInboxFilters = ({ value = 'all', onChange, counts = {} }) => {
    const { t } = useLanguage();

    return (
    <div
        className="border-t border-[#e9edef]/80"
        role="tablist"
        aria-label={t('clientChat.filterConversationAria')}
    >
        <div className="flex items-center gap-0 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {INBOX_FILTERS.map((filter) => {
                const isActive = value === filter.id;
                const count = filter.countKey ? counts[filter.countKey] : 0;
                const showCount = filter.countKey && count > 0;

                return (
                    <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(filter.id)}
                        className={`relative flex shrink-0 items-center gap-1 whitespace-nowrap px-2.5 py-2.5 text-[12px] font-medium leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/30 focus-visible:ring-offset-1 rounded-sm ${
                            isActive
                                ? 'text-[#1d4ed8]'
                                : 'text-[#667781] hover:text-[#3b4a54]'
                        }`}
                    >
                        <span>{t(filter.labelKey)}</span>
                        {showCount && (
                            <span
                                className={`tabular-nums text-[11px] font-semibold ${
                                    isActive ? 'text-[#1d4ed8]' : 'text-[#8696a0]'
                                }`}
                            >
                                {count > 99 ? '99+' : count}
                            </span>
                        )}
                        {isActive && (
                            <span
                                className="absolute inset-x-1.5 bottom-0 h-[2px] rounded-full bg-[#1d4ed8]"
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

export default ContactInboxFilters;
