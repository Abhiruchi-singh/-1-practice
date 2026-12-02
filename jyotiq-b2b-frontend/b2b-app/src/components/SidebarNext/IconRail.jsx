import React from 'react';
import { Lock } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../../i18n';
import grovitLogo from '../../assets/grovit-logo-rail.png';

/** Rail item IDs → `nav.*` translation keys (re-used for locked-tab messaging). */
export const RAIL_LABEL_KEYS = {
  Dashboard:          'nav.dashboard',
  Booking:            'nav.bookings',
  Grov_Bot:           'nav.grovBot',
  ClientChat:         'nav.crm',
  WhatsApp:           'nav.whatsapp',
  Email:              'nav.email',
  SMS:                'nav.sms',
  Analytics:          'nav.analytics',
  Catalogue:          'nav.catalogue',
  Reviews:            'nav.reviews',
  Content:            'nav.content',
  CTWA:               'nav.metaAds',
  Settings:           'nav.settings',
  AI_Design_Studio:   'nav.aiDesignStudio',
};

/**
 * Curated muted accents — same lightness/chroma family so the rail feels
 * cohesive, not rainbow. Semantic only where users already expect it
 * (WhatsApp green, reviews gold).
 */
const RAIL_ACCENTS = {
  // Soft brand-blue — home / overview
  Dashboard:        { icon: '#4A6FD4', soft: 'rgba(74,111,212,0.10)',  active: 'rgba(74,111,212,0.15)' },
  // Calm teal — people / relationships
  ClientChat:       { icon: '#3A8F86', soft: 'rgba(58,143,134,0.10)',  active: 'rgba(58,143,134,0.15)' },
  // Softened WhatsApp green — still recognizable
  WhatsApp:         { icon: '#3A9B6E', soft: 'rgba(58,155,110,0.10)',  active: 'rgba(58,155,110,0.15)' },
  // Dusty steel-blue — mail, distinct from Dashboard
  Email:            { icon: '#5B87B0', soft: 'rgba(91,135,176,0.10)',  active: 'rgba(91,135,176,0.15)' },
  // Soft lavender — messaging without neon purple
  SMS:              { icon: '#7E74A8', soft: 'rgba(126,116,168,0.10)', active: 'rgba(126,116,168,0.15)' },
  // Warm clay — appointments, gentle not orange
  Booking:          { icon: '#C4896A', soft: 'rgba(196,137,106,0.12)', active: 'rgba(196,137,106,0.17)' },
  // Soft cerulean — AI / bot
  Grov_Bot:         { icon: '#4A97A8', soft: 'rgba(74,151,168,0.10)',  active: 'rgba(74,151,168,0.15)' },
  // Muted orchid — ads / campaigns (no hot pink)
  CTWA:             { icon: '#9A78B0', soft: 'rgba(154,120,176,0.10)', active: 'rgba(154,120,176,0.15)' },
  // Antique gold — ratings / stars
  Reviews:          { icon: '#C4A04A', soft: 'rgba(196,160,74,0.12)',  active: 'rgba(196,160,74,0.18)' },
  // Dusty periwinkle — documents / editorial
  Content:          { icon: '#6B85B0', soft: 'rgba(107,133,176,0.10)', active: 'rgba(107,133,176,0.15)' },
  // Soft sage — catalogue / products
  Catalogue:        { icon: '#7A9A72', soft: 'rgba(122,154,114,0.10)', active: 'rgba(122,154,114,0.15)' },
  // Soft ocean — charts / data
  Analytics:        { icon: '#5A92A8', soft: 'rgba(90,146,168,0.10)',  active: 'rgba(90,146,168,0.15)' },
  // Neutral slate
  Settings:         { icon: '#6B7C8F', soft: 'rgba(107,124,143,0.10)', active: 'rgba(107,124,143,0.15)' },
  // Soft violet — AI generation
  AI_Design_Studio: { icon: '#7C5CFC', soft: 'rgba(124,92,252,0.10)',  active: 'rgba(124,92,252,0.15)' },
};

const DEFAULT_ACCENT = {
  icon: '#6B7C8F',
  soft: 'rgba(107,124,143,0.10)',
  active: 'rgba(107,124,143,0.15)',
};

const IconRail = ({
  railItems,
  activePrimary,
  onHover,
  onLeave,
  onClick,
  isEnabled,
  isDashboardVisible = true,
}) => {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const still = reduceMotion === true;
  const MotionButton = motion.button;

  const renderRailItem = (item) => {
    const Icon = item.icon;
    const enabled = isEnabled(item.id);
    const isActive = activePrimary === item.id;
    const accent = RAIL_ACCENTS[item.id] || DEFAULT_ACCENT;
    // If we don't have a translation key for an item, always fall back to its configured label.
    // Never fall back to 'nav.dashboard' (it can incorrectly show "Dashboard" for other tabs).
    const label = t(RAIL_LABEL_KEYS[item.id] || '', item.label);
    const iconColor = !enabled ? '#94a3b8' : accent.icon;

    return (
      <MotionButton
        key={item.id}
        onMouseEnter={(event) => onHover(item.id, event.currentTarget.getBoundingClientRect().top, enabled)}
        onClick={(event) => onClick(item.id, enabled, event.currentTarget.getBoundingClientRect().top)}
        className={`group relative flex w-full min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden px-1 transition-colors duration-200 ${
          isActive
            ? 'rounded-r-xl bg-[var(--rail-active)]'
            : enabled
              ? 'rounded-xl hover:bg-[var(--rail-soft)]'
              : 'rounded-xl opacity-60 hover:bg-white/50'
        }`}
        style={{
          '--rail-icon': accent.icon,
          '--rail-soft': accent.soft,
          // Active chrome always matches Dashboard — never the per-tab icon accent.
          '--rail-active': RAIL_ACCENTS.Dashboard.active,
          '--rail-active-label': RAIL_ACCENTS.Dashboard.icon,
        }}
        title={label}
        whileHover={{ y: -1, scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26, mass: 0.6 }}
      >
        {isActive && (
          <span
            className="absolute inset-y-1.5 left-0 w-[4px] rounded-r-full bg-[#1d4ed8] shadow-[0_0_0_1px_rgba(29,78,216,0.12)]"
            aria-hidden
          />
        )}

        <span
          className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 ${
            isActive ? 'bg-white/75 shadow-sm ring-1 ring-black/[0.04]' : ''
          }`}
          style={{ color: iconColor }}
        >
          <Icon size={18} strokeWidth={isActive ? 2.35 : 2} />
          {!enabled && item.id !== 'Settings' && (
            <span
              className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#cbd5e1] bg-white"
              aria-hidden
            >
              <Lock size={7} strokeWidth={2.75} className="text-[#64748b]" />
            </span>
          )}
        </span>

        <span
          className={`w-full px-1 text-center text-[10px] leading-[1.05] tracking-[0.02em] line-clamp-2 whitespace-normal transition-colors duration-200 ${
            !enabled
              ? 'font-semibold text-[#94a3b8]'
              : isActive
                ? 'font-bold text-[var(--rail-active-label)]'
                : 'font-semibold text-[#64748b] group-hover:text-[#334155]'
          }`}
        >
          {label}
        </span>
      </MotionButton>
    );
  };

  return (
    <aside
      onMouseLeave={onLeave}
      className="relative flex h-full min-h-0 w-[96px] min-w-[96px] flex-col overflow-hidden border-r border-[#dbe3ee] bg-[#f4f7fb]"
    >
      <div className="relative w-full shrink-0">
        <div className="flex h-[var(--app-chrome-h,3.75rem)] items-center justify-center">
          <MotionButton
            type="button"
            onClick={(event) => {
              onClick(
                'Dashboard',
                isDashboardVisible,
                event.currentTarget.getBoundingClientRect().top,
              );
            }}
            className={`group flex h-full w-full items-center justify-center border-0 bg-transparent px-2 outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f7fb] ${
              isDashboardVisible ? 'cursor-pointer' : 'cursor-pointer opacity-50'
            }`}
            title={t('nav.dashboard', 'Dashboard')}
            whileTap={isDashboardVisible ? { scale: 0.98 } : undefined}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          >
            <img
              src={grovitLogo}
              alt="GrovIT"
              className="block h-[27px] w-auto max-w-[72px] select-none object-contain object-center transition-opacity duration-300 group-hover:opacity-75"
              draggable={false}
            />
          </MotionButton>
        </div>

        <div className="px-3 pb-4 pt-2" aria-hidden>
          <div className="relative h-px overflow-hidden rounded-full">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #c5d4e8 22%, #c5d4e8 78%, transparent 100%)',
              }}
            />
            {!still && (
              <motion.span
                className="absolute top-0 h-full w-[42%] rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(96,165,250,0.45) 45%, rgba(59,130,246,0.7) 55%, rgba(96,165,250,0.45) 100%, transparent 100%)',
                }}
                animate={{ left: ['-42%', '100%'] }}
                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </div>
        </div>
      </div>

      <nav className="relative flex min-h-0 w-full flex-1 flex-col px-1.5 pb-3">
        <div className="sidebar-scrollbar flex min-h-0 flex-1 flex-col space-y-1.5 overflow-x-hidden overflow-y-auto overscroll-contain">
          {railItems.map((item) => (
            <React.Fragment key={item.id}>
              {item.id === 'Reviews' && <div className="mx-1 my-2 h-px bg-[#d5dde8]" />}
              {renderRailItem(item)}
            </React.Fragment>
          ))}
        </div>
      </nav>
    </aside>
  );
};

export default IconRail;
