import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../i18n';

// Maps section title (submenuByPrimary[].title) → translation key
const SECTION_TITLE_KEYS = {
  Reviews:           'nav.sectionReviews',
  Content:           'nav.sectionContent',
  Bookings:          'nav.sectionBookings',
  Customer:          'nav.sectionCustomer',
  CRM:               'nav.crm',
  Settings:          'nav.sectionSettings',
  Marketing:         'nav.sectionMarketing',
  WhatsApp:          'nav.whatsapp',
  Email:             'nav.sectionEmail',
  SMS:               'nav.sectionSms',
  Analytics:         'nav.sectionAnalytics',
  CATALOGUE:         'nav.catalogue',
  'AI AUTOMATION':   'nav.sectionAiAutomation',
  'Meta Ads':        'nav.metaAds',
  'AI Studio': 'nav.sectionAiDesignStudio',
};

// Maps flyout item ID → translation key
const ITEM_LABEL_KEYS = {
  'reviews-dashboard':           'nav.reviewsDashboard',
  'request-flow':                'nav.requestReviewFlow',
  'management':                  'nav.reviewsManagement',
  'sharing':                     'nav.reviewSharing',
  'content-dashboard':           'nav.contentDashboard',
  'content-editor':              'nav.contentEditor',
  'content-library':             'nav.contentLibrary',
  'content-distribution':        'nav.contentDistribution',
  'content-performance':         'nav.contentPerformance',
  'booking-dashboard':           'nav.bookingDashboard',
  'booking-calendar':            'nav.bookingCalendar',
  'manual-booking':              'nav.manualBooking',
  'schedule-management':         'nav.slotManagement',
  'client-chat-clients': 'nav.clientsChat',
  'client-chat-delegations': 'nav.delegations',
  'customer-management-clients': 'nav.clientsChat',
  'customer-management-delegations': 'nav.delegations',
  'profile':                     'nav.myProfile',
  'users':                       'nav.users',
  'billing':                     'nav.billingAndPlan',
  'pricing':                     'nav.plansModules',
  'advanced-analytics':          'nav.advancedAnalytics',
  'analytics-overview':          'advancedAnalytics.tabOverview',
  'analytics-campaigns':         'advancedAnalytics.tabCampaigns',
  'analytics-funnel':            'advancedAnalytics.tabFunnel',
  'analytics-template':          'advancedAnalytics.tabTemplate',
  'analytics-advanced-analytics':  'advancedAnalytics.pageTitle',
  'contact-list':                'nav.contactList',
  'get-new-contacts':            'nav.getNewContacts',
  'create-template':             'nav.createTemplate',
  'template-list':               'nav.templateList',
  'template-library':           'nav.templateLibrary',
  'create-campaign':             'nav.createCampaign',
  'campaign-list':               'nav.campaignList',
  'whatsapp-logs':               'nav.campaignLogs',
  'message-logs':                'nav.messageLogs',
  'whatsapp-qr-codes':           'nav.qrCodes',
  'messaging-settings':          'nav.messagingSettings',
  'chatbot-flows':               'nav.whatsapp',
  'catalogue':                   'nav.catalogue',
  'catalogue3':                  'nav.catalogue3',
  'catalogue-offers':            'nav.catalogueOffers',
  'catalogue-designer':          'nav.catalogueDesigner',
  'ctwa-create-campaign':        'nav.createCampaign',
  'ctwa-campaigns':              'nav.campaignList',
  'ctwa-account':                'nav.accountOverview',
  'email-templates':             'email.navTemplates',
  'email-create':                'email.navCreate',
  'email-builder':               'email.navAdvancedBuilder',
  'email-send':                  'email.navSend',
  'email-campaign-list':         'email.navCampaignList',
  'email-logs':                  'email.navLogs',
  'sms-templates':               'sms.nav.templates',
  'sms-create-campaign':         'sms.nav.createCampaign',
  'sms-campaign-list':           'sms.nav.campaignList',
  'sms-logs':                    'sms.nav.logs',
  'ai-studio-home':              'nav.aiStudioGenerate',
  'ai-studio-history':           'nav.aiStudioHistory',
  'ai-studio-settings':          'nav.aiStudioBrandSettings',
};

/**
 * Muted flyout icon accents — same family as the main rail.
 * Role-based hues so items differ gently without looking loud or odd.
 */
const FLYOUT_ACCENTS = {
  // Reviews
  'reviews-dashboard': { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)',  active: 'rgba(90,146,168,0.15)' },
  'request-flow':      { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  'management':        { icon: '#C4A04A', soft: 'rgba(196,160,74,0.12)',  active: 'rgba(196,160,74,0.18)' },
  'sharing':           { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },

  // Content
  'content-dashboard':    { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)',  active: 'rgba(74,111,212,0.15)' },
  'content-editor':       { icon: '#6B85B0', soft: 'rgba(107,133,176,0.10)', active: 'rgba(107,133,176,0.15)' },
  'content-library':      { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  'content-distribution': { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  'content-performance':  { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)',  active: 'rgba(90,146,168,0.15)' },

  // Bookings
  'booking-dashboard':    { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)',  active: 'rgba(74,111,212,0.15)' },
  'booking-calendar':     { icon: '#C4896A', soft: 'rgba(196,137,106,0.12)', active: 'rgba(196,137,106,0.17)' },
  'manual-booking':       { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'schedule-management':  { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },

  // CRM
  'client-chat-clients':            { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'client-chat-delegations':        { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },
  'customer-management-clients':    { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'customer-management-delegations':{ icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },
  'contact-list':                   { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  'get-new-contacts':               { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },

  // Settings
  'profile': { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },
  'users':   { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'billing': { icon: '#C4896A', soft: 'rgba(196,137,106,0.12)', active: 'rgba(196,137,106,0.17)' },
  'pricing': { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)',  active: 'rgba(74,111,212,0.15)' },

  // Analytics
  'advanced-analytics':           { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)', active: 'rgba(90,146,168,0.15)' },
  'analytics-overview':           { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)', active: 'rgba(74,111,212,0.15)' },
  'analytics-campaigns':          { icon: '#9A78B0', soft: 'rgba(154,120,176,0.10)', active: 'rgba(154,120,176,0.15)' },
  'analytics-funnel':             { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)', active: 'rgba(74,151,168,0.15)' },
  'analytics-template':           { icon: '#6B85B0', soft: 'rgba(107,133,176,0.10)', active: 'rgba(107,133,176,0.15)' },
  'analytics-advanced-analytics': { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)', active: 'rgba(90,146,168,0.15)' },

  // WhatsApp
  'create-template':   { icon: '#3A9B6E', soft: 'rgba(58,155,110,0.10)',  active: 'rgba(58,155,110,0.15)' },
  'template-list':     { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  'template-library':  { icon: '#6B85B0', soft: 'rgba(107,133,176,0.10)', active: 'rgba(107,133,176,0.15)' },
  'create-campaign':   { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'campaign-list':     { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  'whatsapp-logs':     { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },
  'message-logs':      { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  'whatsapp-qr-codes': { icon: '#C4A04A', soft: 'rgba(196,160,74,0.12)',  active: 'rgba(196,160,74,0.18)' },
  'messaging-settings': { icon: '#3A9B6E', soft: 'rgba(58,155,110,0.10)',  active: 'rgba(58,155,110,0.15)' },
  'chatbot-flows':     { icon: '#3A9B6E', soft: 'rgba(58,155,110,0.10)',  active: 'rgba(58,155,110,0.15)' },

  // Catalogue
  'catalogue':          { icon: '#7A9A72', soft: 'rgba(122,154,114,0.10)', active: 'rgba(122,154,114,0.15)' },
  'catalogue3':         { icon: '#7A9A72', soft: 'rgba(122,154,114,0.10)', active: 'rgba(122,154,114,0.15)' },
  'catalogue-offers':   { icon: '#C4896A', soft: 'rgba(196,137,106,0.12)', active: 'rgba(196,137,106,0.17)' },
  'catalogue-designer': { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)',  active: 'rgba(90,146,168,0.15)' },

  // Meta Ads
  'ctwa-create-campaign': { icon: '#9A78B0', soft: 'rgba(154,120,176,0.10)', active: 'rgba(154,120,176,0.15)' },
  'ctwa-campaigns':       { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  'ctwa-account':         { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)',  active: 'rgba(74,111,212,0.15)' },

  // Email
  'email-templates':     { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  'email-create':        { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  'email-builder':       { icon: '#6B85B0', soft: 'rgba(107,133,176,0.10)', active: 'rgba(107,133,176,0.15)' },
  'email-send':          { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  'email-campaign-list': { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  'email-logs':          { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },

  // SMS
  'sms-templates':       { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  'sms-create-campaign': { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  'sms-campaign-list':   { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  'sms-logs':            { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },

  // Group headers (if used)
  Template: { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  Campaign: { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
};

const DEFAULT_FLYOUT_ACCENT = {
  icon: '#6B7C8F',
  soft: 'rgba(107,124,143,0.10)',
  active: 'rgba(107,124,143,0.15)',
};

const getFlyoutAccent = (id) => FLYOUT_ACCENTS[id] || DEFAULT_FLYOUT_ACCENT;

const FlyoutPanel = ({
  section,
  currentPage,
  onSelectPage,
  panelVisible,
  onMouseEnter,
  onMouseLeave,
  isItemEnabled,
  onLockedClick,
  anchorTop,
}) => {
  const { t } = useLanguage();
  const [expandedSections, setExpandedSections] = useState(['Template', 'Campaign']);
  const [panelTop, setPanelTop] = useState(12);
  const panelRef = useRef(null);
  const MotionAside = motion.aside;

  const toggleSection = (id) => {
    setExpandedSections((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    if (!panelVisible || !section) return;
    const applyPosition = () => {
      if (!panelRef.current) return;
      const panelHeight = panelRef.current.offsetHeight || 0;
      const preferredTop = (typeof anchorTop === 'number' ? anchorTop : 20) - 18;
      const minTop = 8;
      const maxTop = Math.max(minTop, window.innerHeight - panelHeight - 8);
      setPanelTop(Math.min(Math.max(preferredTop, minTop), maxTop));
    };

    applyPosition();
    window.addEventListener('resize', applyPosition);

    let observer;
    if (panelRef.current) {
      observer = new ResizeObserver(() => {
        applyPosition();
      });
      observer.observe(panelRef.current);
    }

    return () => {
      window.removeEventListener('resize', applyPosition);
      if (observer) observer.disconnect();
    };
  }, [anchorTop, panelVisible, section]);

  const tItem = (id, fallback) => {
    const key = ITEM_LABEL_KEYS[id];
    return key ? t(key, fallback) : (fallback || id);
  };
  const tSection = (title) => {
    const key = SECTION_TITLE_KEYS[title];
    return key ? t(key, title) : title;
  };

  const renderNavButton = ({ id, Icon, label, active, enabled, onClick }) => {
    const accent = getFlyoutAccent(id);
    const iconColor = !enabled ? '#94a3b8' : accent.icon;

    return (
      <button
        onClick={onClick}
        className={`group relative flex w-full min-h-8.5 cursor-pointer items-center gap-2 overflow-hidden rounded-lg px-2.5 transition-all duration-150 ${
          active
            ? 'rounded-l-none bg-[var(--flyout-active)] font-medium'
            : enabled
              ? 'hover:bg-[var(--flyout-soft)]'
              : 'hover:bg-[#eaedf2]'
        }`}
        style={{
          '--flyout-icon': accent.icon,
          '--flyout-soft': accent.soft,
          '--flyout-active': accent.active,
        }}
        title={label}
      >
        {active && (
          <span
            className="absolute inset-y-0 left-0 w-[4px] bg-[#1d4ed8]"
            aria-hidden
          />
        )}
        <span className="relative shrink-0" style={{ color: iconColor }}>
          <Icon size={14} strokeWidth={active ? 2.35 : 2} />
          {!enabled && (
            <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#cbd5e1] bg-white">
              <Lock size={7} strokeWidth={3} className="text-[#64748b]" />
            </span>
          )}
        </span>
        <span
          className={`typo-nav truncate transition-colors duration-150 ${
            !enabled
              ? 'text-[#9ca3af]'
              : active
                ? 'font-medium text-[var(--flyout-icon)]'
                : 'text-[#374151] group-hover:text-[#111827]'
          }`}
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <AnimatePresence>
      {panelVisible && section && (
        <MotionAside
          ref={panelRef}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          className="absolute left-[100px] top-3 z-40 w-[232px] max-w-[78vw] rounded-lg overflow-hidden border border-[#d5dde6] bg-[#f1f4f7]/95 backdrop-blur-sm shadow-[0_16px_34px_rgba(15,23,42,0.14)] h-auto max-h-[calc(var(--app-vh,100svh)-24px)]"
          style={{ top: `${panelTop}px` }}
          initial={{ opacity: 0, x: -8, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -8, scale: 0.985 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <div className="px-2 pt-3 pb-2 border-b border-[#dfe5ec]/60">
            <h2 className="px-2.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#4b5563]">
              {tSection(section.title)}
            </h2>
          </div>

          <nav className="px-2 py-2 overflow-y-auto max-h-[calc(var(--app-vh,100svh)-86px)] sidebar-scrollbar space-y-1">
            {section.items.map((item) => {
              if (item.isGroup) {
                const Icon = item.icon;
                const isExpanded = expandedSections.includes(item.id);
                const groupAccent = getFlyoutAccent(item.id);
                return (
                  <React.Fragment key={item.id}>
                    <div className="space-y-1.5">
                      <button
                        onClick={() => toggleSection(item.id)}
                        className="flex w-full min-h-8.5 cursor-pointer items-center justify-between rounded-md px-2.5 text-[#4b5563] transition-all duration-150 hover:bg-[#e4e8ee] hover:text-[#111827]"
                        title={tItem(item.id, item.label)}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span style={{ color: groupAccent.icon }}>
                            <Icon size={14} />
                          </span>
                          <span className="typo-nav truncate">{tItem(item.id, item.label)}</span>
                        </div>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                      {isExpanded && (
                        <div className="ml-2.5 space-y-1 border-l border-[#e2e8f0] pl-2.5">
                          {item.items.map((subItem) => {
                            const SubIcon = subItem.icon;
                            const active = currentPage === subItem.id;
                            const enabled = isItemEnabled(subItem.id);
                            const label = tItem(subItem.id, subItem.label);
                            return (
                              <React.Fragment key={subItem.id}>
                                {renderNavButton({
                                  id: subItem.id,
                                  Icon: SubIcon,
                                  label,
                                  active,
                                  enabled,
                                  onClick: () =>
                                    enabled ? onSelectPage(subItem.id) : onLockedClick(label),
                                })}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              }

              const Icon = item.icon;
              const active = currentPage === item.id;
              const enabled = isItemEnabled(item.id);
              const label = tItem(item.id, item.label);

              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && <div className="mx-1 my-1 h-px bg-[#dfe5ec]" />}
                  {renderNavButton({
                    id: item.id,
                    Icon,
                    label,
                    active,
                    enabled,
                    onClick: () => (enabled ? onSelectPage(item.id) : onLockedClick(label)),
                  })}
                </React.Fragment>
              );
            })}
          </nav>
        </MotionAside>
      )}
    </AnimatePresence>
  );
};

export default FlyoutPanel;
