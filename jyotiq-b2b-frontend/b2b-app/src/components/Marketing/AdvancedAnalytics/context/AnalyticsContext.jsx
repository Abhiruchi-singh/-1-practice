import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useLanguage } from '../../../../i18n';
import {
  DEFAULT_FILTER_MODE,
  getDefaultDashboardDateRange,
} from '../../../Analytics/DashboardDateRangeToolbar.jsx';
import { clearAnalyticsCache } from '../hooks/useCampaignAnalytics.js';

const AnalyticsContext = createContext(null);

export function AnalyticsProvider({ children }) {
  const { t, language } = useLanguage();
  const [filterMode, setFilterMode] = useState(DEFAULT_FILTER_MODE);
  const [customRange, setCustomRange] = useState(getDefaultDashboardDateRange);
  const [channel, setChannel] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const tx = useCallback(
    (key, fallback) => t(`advancedAnalytics.${key}`, fallback),
    [t],
  );

  const triggerRefresh = useCallback(() => {
    clearAnalyticsCache();
    setRefreshKey((k) => k + 1);
  }, []);

  const value = useMemo(
    () => ({
      filterMode,
      setFilterMode,
      customRange,
      setCustomRange,
      channel,
      setChannel,
      templateId,
      setTemplateId,
      refreshKey,
      triggerRefresh,
      tx,
      language,
    }),
    [
      filterMode,
      customRange,
      channel,
      templateId,
      refreshKey,
      triggerRefresh,
      tx,
      language,
    ],
  );

  return (
    <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>
  );
}

export function useAnalyticsContext() {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error('useAnalyticsContext must be used within AnalyticsProvider');
  }
  return ctx;
}

export default AnalyticsContext;
