import React from 'react';
import { CalendarOff, Clock3, Users } from 'lucide-react';

export const MAIN_VIEWS = {
  WORKING_HOURS: 'working_hours',
  HOLIDAYS: 'holidays',
  STAFF_MANAGEMENT: 'staff_management',
};

const NAV_ITEMS = [
  {
    id: MAIN_VIEWS.WORKING_HOURS,
    labelKey: 'booking.navWorkingHours',
    icon: Clock3,
  },
  {
    id: MAIN_VIEWS.HOLIDAYS,
    labelKey: 'booking.navHolidays',
    icon: CalendarOff,
  },
  {
    id: MAIN_VIEWS.STAFF_MANAGEMENT,
    labelKey: 'booking.navStaffManagement',
    icon: Users,
  },
];

function NavItem({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`group w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
        active
          ? 'bg-[#eff6ff] border border-[#bfdbfe] text-[#1e40af] shadow-[0_1px_4px_rgba(29,78,216,0.08)]'
          : 'border border-transparent text-[#3b4a54] hover:bg-white hover:border-[#e9edef]'
      }`}
    >
      <span
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
          active ? 'bg-[#1d4ed8] text-white' : 'bg-[#f1f5f9] text-[#64748b] group-hover:bg-[#eff6ff] group-hover:text-[#1d4ed8]'
        }`}
      >
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <span className={`text-[12px] font-bold leading-tight ${active ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
        {label}
      </span>
    </button>
  );
}

export default function ScheduleManagementSidebar({ t, activeView, onViewChange }) {
  return (
    <aside className="w-[232px] shrink-0 bg-[#fafbfc] border-r border-[#e9edef] flex flex-col min-h-0 z-10">
      <nav
        className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1.5"
        role="tablist"
        aria-label={t('booking.scheduleNav')}
      >
        {NAV_ITEMS.map(({ id, labelKey, icon }) => (
          <NavItem
            key={id}
            active={activeView === id}
            onClick={() => onViewChange(id)}
            icon={icon}
            label={t(labelKey)}
          />
        ))}
      </nav>
    </aside>
  );
}
