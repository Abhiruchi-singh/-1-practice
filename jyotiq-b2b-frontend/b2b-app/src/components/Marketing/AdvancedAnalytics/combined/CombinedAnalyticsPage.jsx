import React from 'react';
import { AnalyticsProvider } from '../context/AnalyticsContext.jsx';
import { CombinedFilterProvider } from './context/CombinedFilterContext.jsx';
import CombinedAnalyticsDashboard from './CombinedAnalyticsDashboard.jsx';

/** Isolated entry — provides shared filter/date context without AdvancedAnalyticsLayout chrome. */
export default function CombinedAnalyticsPage() {
  return (
    <AnalyticsProvider>
      <CombinedFilterProvider>
        <CombinedAnalyticsDashboard />
      </CombinedFilterProvider>
    </AnalyticsProvider>
  );
}
