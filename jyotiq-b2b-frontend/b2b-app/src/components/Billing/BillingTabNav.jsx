import React from 'react';

/**
 * Enterprise-style underline tab navigation for the billing page.
 */
const BillingTabNav = ({ tabs, activeTab, onChange, tabLabel, rightSlot }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#e9edef] mb-6">
    <nav
      className="flex gap-0 -mb-px overflow-x-auto scrollbar-none"
      role="tablist"
      aria-label="Billing sections"
    >
      {tabs.map(({ id, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(id)}
            className={`flex items-center gap-2 px-4 py-3 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive
                ? 'border-[#1d4ed8] text-[#1d4ed8]'
                : 'border-transparent text-[#64748b] hover:text-[#111b21] hover:border-[#cbd5e1]'
            }`}
          >
            <Icon size={15} strokeWidth={isActive ? 2.25 : 2} />
            {tabLabel(id)}
          </button>
        );
      })}
    </nav>
    {rightSlot ? <div className="shrink-0 pb-2 sm:pb-3">{rightSlot}</div> : null}
  </div>
);

export default BillingTabNav;
