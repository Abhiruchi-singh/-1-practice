/** Desktop (≥ lg) contacts pane width. Keep in sync with `lg:w-[360px]` in CustomersTab. */
export const CONTACTS_SIDEBAR_WIDTH = 360;

/** All-tab campaign filter: contacts not in any past campaign (v2 excludeCampaignIds). */
export const NOT_IN_ANY_CAMPAIGN_FILTER = '__not_in_any__';

/** Page size for Not-part-of-any-campaign infinite scroll (v2 getContacts). */
export const NOT_IN_ANY_CAMPAIGN_PAGE_SIZE = 50;

export const PLATFORM_TABS = [
    { id: 'whatsapp', labelKey: 'clientChat.channelWhatsapp', type: 'icon', iconTone: 'text-[#25D366]', enabled: true },
    {
        id: 'instagram',
        labelKey: 'clientChat.channelInstagram',
        type: 'icon',
        iconTone: 'text-[#E1306C]',
        enabled: false,
        disabledSurface: 'border-pink-200/55 bg-gradient-to-br from-pink-50/95 via-fuchsia-50/50 to-amber-50/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]',
    },
    {
        id: 'sms',
        labelKey: 'clientChat.channelSms',
        type: 'icon',
        iconTone: 'text-[#6366F1]',
        enabled: false,
        disabledSurface: 'border-violet-200/55 bg-gradient-to-br from-violet-50/95 via-indigo-50/50 to-sky-50/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]',
    },
    {
        id: 'email',
        labelKey: 'clientChat.channelEmail',
        type: 'icon',
        iconTone: 'text-[#EA580C]',
        enabled: false,
        disabledSurface: 'border-orange-200/55 bg-gradient-to-br from-orange-50/95 via-amber-50/50 to-yellow-50/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]',
    },
];

export const CHAT_SCROLL_BOTTOM_THRESHOLD = 80;
