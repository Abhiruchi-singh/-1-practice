import React from 'react';

/**
 * Segmented tab bar — Overview, Manual, Automated onboarding.
 */
const TAB_CONFIG = {
  overview: {
    accent: 'blue',
    activeClass: 'bg-[#1d4ed8] text-white shadow-sm',
    idleClass: 'text-[#667781] hover:bg-white hover:text-[#111b21]',
  },
  assisted: {
    accent: 'violet',
    activeClass: 'bg-[#7c3aed] text-white shadow-sm',
    idleClass: 'text-[#667781] hover:bg-white hover:text-[#111b21]',
  },
  self: {
    accent: 'facebook',
    activeClass: 'text-white shadow-sm',
    idleClass: 'text-[#667781] hover:bg-white hover:text-[#111b21]',
    activeStyle: { backgroundColor: '#1877F2' },
  },
};

function TabIcon({ tab, icon: Icon, active }) {
  if (tab.id === 'self') {
    return <Icon size={15} colored />;
  }
  return <Icon size={14} strokeWidth={active ? 2.25 : 2} />;
}

const OnboardingTabBar = ({ tabs, activeTab, onChange, mt }) => (
  <div
    className="flex items-stretch gap-1 p-1 bg-[#f0f2f5] border border-[#e9edef] rounded-xl shrink-0 max-w-full overflow-x-auto"
    role="tablist"
    aria-label={mt('title', 'WhatsApp & Meta Setup')}
  >
    {tabs.map((tab) => {
      const cfg = TAB_CONFIG[tab.id] || TAB_CONFIG.overview;
      const active = activeTab === tab.id;
      const Icon = tab.icon;

      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          title={tab.fullTitle}
          style={active && cfg.activeStyle ? cfg.activeStyle : undefined}
          className={`flex items-center gap-2 min-w-0 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all duration-150 ${
            active ? cfg.activeClass : cfg.idleClass
          }`}
        >
          <TabIcon tab={tab} icon={Icon} active={active} />
          <span className="flex flex-col items-start min-w-0 text-left">
            <span className="text-[11px] sm:text-[12px] font-semibold leading-none whitespace-nowrap">
              {tab.label}
            </span>
            {tab.sublabel && (
              <span
                className={`hidden md:block text-[9px] font-medium leading-tight mt-0.5 truncate max-w-[120px] ${
                  active ? 'text-white/85' : 'text-[#8696a0]'
                }`}
              >
                {tab.sublabel}
              </span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

export default OnboardingTabBar;
