/** Analytics v2 report types — maps to backend `reportType` param. */
export const REPORT_TYPES = {
  SUMMARY: 'SUMMARY',
  DAILY_TREND: 'DAILY_TREND',
  CAMPAIGN_LIST: 'CAMPAIGN_LIST',
  TEMPLATE_PERF: 'TEMPLATE_PERF',
  FUNNEL: 'FUNNEL',
};

/** Internal sidebar tabs → route segments. */
export const ANALYTICS_TABS = [
  { id: 'overview', path: 'overview', labelKey: 'tabOverview', icon: 'LayoutGrid' },
  { id: 'campaigns', path: 'campaigns', labelKey: 'tabCampaigns', icon: 'Megaphone' },
  { id: 'funnel', path: 'funnel', labelKey: 'tabFunnel', icon: 'Filter' },
  { id: 'template', path: 'template', labelKey: 'tabTemplate', icon: 'LayoutTemplate' },
];

export const ANALYTICS_BASE_PATH = '/dashboard/analytics';

export const CHANNEL_OPTIONS = [
  { value: '', labelKey: 'filterAllChannels', channelKey: '' },
  { value: 'Whatsapp', labelKey: 'channelWhatsapp', channelKey: 'whatsapp' },
  { value: 'SMS', labelKey: 'channelSms', channelKey: 'sms' },
  { value: 'Email', labelKey: 'channelEmail', channelKey: 'email' },
];

export const HEALTH_STATUS_STYLES = {
  MODERATE: 'bg-[#fef3c7] text-[#b45309]',
  WARNING: 'bg-[#ffedd5] text-[#c2410c]',
  CRITICAL: 'bg-[#fdecea] text-[#e53935]',
};

export const FUNNEL_STAGES = [
  { key: 'stage1_submitted', labelKey: 'funnelSubmitted', color: '#6366f1' },
  { key: 'stage2_accepted', labelKey: 'funnelAccepted', color: '#8b5cf6' },
  { key: 'stage3_sent', labelKey: 'funnelSent', color: '#a855f7' },
  { key: 'stage4_delivered', labelKey: 'funnelDelivered', color: '#1d4ed8' },
  { key: 'stage5_read', labelKey: 'funnelRead', color: '#0ea5e9' },
  { key: 'stage6_responded', labelKey: 'funnelResponded', color: '#10b981' },
];
