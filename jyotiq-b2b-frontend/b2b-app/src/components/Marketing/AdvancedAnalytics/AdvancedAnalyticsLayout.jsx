import React from 'react';
import { Outlet } from 'react-router-dom';
import { BarChart3, RefreshCw } from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { AnalyticsProvider, useAnalyticsContext } from './context/AnalyticsContext.jsx';
import AnalyticsFiltersBar from './AnalyticsFiltersBar.jsx';

function AdvancedAnalyticsShell() {
  const { tx, triggerRefresh } = useAnalyticsContext();

  const headerRight = (
    <ActionBtn onClick={triggerRefresh} title={tx('refreshDataTitle', 'Refresh analytics')}>
      <RefreshCw size={16} />
    </ActionBtn>
  );

  return (
    <PageWrapper
      title={tx('pageTitle', 'Advanced Analytics')}
      subtitle={tx('pageSubtitle', 'Deep performance insights across your marketing campaigns')}
      icon={BarChart3}
      headerToolbar={<AnalyticsFiltersBar />}
      headerRight={headerRight}
      contentClass="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar bg-slate-100/70">
        <Outlet />
      </div>
    </PageWrapper>
  );
}

export default function AdvancedAnalyticsLayout() {
  return (
    <AnalyticsProvider>
      <AdvancedAnalyticsShell />
    </AnalyticsProvider>
  );
}
