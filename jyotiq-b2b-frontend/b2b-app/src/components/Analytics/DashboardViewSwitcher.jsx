import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BarChart2, LayoutGrid } from 'lucide-react';
import { useLanguage } from '../../i18n';

const VIEWS = [
  {
    id: 'get-started',
    path: '/dashboard/dashboard-view-2',
    labelKey: 'analytics.viewGetStarted',
    icon: LayoutGrid,
  },
  {
    id: 'personalised',
    path: '/dashboard/dashboard-view',
    labelKey: 'analytics.viewPersonalised',
    icon: BarChart2,
  },
];

const DashboardViewSwitcher = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useLanguage();

  const activeId = pathname.includes('dashboard-view-2') ? 'get-started' : 'personalised';

  return (
    <div
      className="inline-flex h-8 max-w-full items-stretch overflow-x-auto rounded-lg bg-slate-100 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label={t('analytics.viewSwitcherAria')}
    >
      {VIEWS.map((view) => {
        const isActive = activeId === view.id;
        const Icon = view.icon;

        return (
          <button
            key={view.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              if (!isActive) navigate(view.path);
            }}
            className={`relative flex shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 sm:px-3 ${
              isActive
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon size={13} strokeWidth={isActive ? 2.25 : 2} className="shrink-0" />
            <span className="whitespace-nowrap">{t(view.labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
};

export default DashboardViewSwitcher;
