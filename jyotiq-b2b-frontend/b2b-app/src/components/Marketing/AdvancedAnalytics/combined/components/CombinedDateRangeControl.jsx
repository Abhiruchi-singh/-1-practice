import React, { useCallback, useMemo } from 'react';
import DashboardDateRangeToolbar, {
  getDateRangeForFilterMode,
} from '../../../../Analytics/DashboardDateRangeToolbar.jsx';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { clearAnalyticsCache } from '../../hooks/useCampaignAnalytics.js';
import { clearCombinedAnalyticsCache } from '../hooks/useCombinedAnalyticsData.js';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

/** Inline date presets — same chrome as the main Dashboard header toolbar. */
export default function CombinedDateRangeControl({ disabled = false }) {
  const {
    filterMode,
    setFilterMode,
    customRange,
    setCustomRange,
    tx,
    language,
    triggerRefresh,
  } = useAnalyticsContext();

  const presetLabels = useMemo(
    () => ({
      today: tx('presetToday', 'Today'),
      weekly: tx('presetWeekly', 'Weekly'),
      monthly: tx('presetMonthly', 'Monthly'),
      custom: tx('presetCustom', 'Custom'),
    }),
    [tx],
  );

  const dateLocale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en;

  const applyDateChange = useCallback(() => {
    clearCombinedAnalyticsCache();
    clearAnalyticsCache();
    triggerRefresh();
  }, [triggerRefresh]);

  const handleFilterModeChange = (mode) => {
    if (mode === filterMode) return;
    setFilterMode(mode);
    if (mode !== 'custom') {
      setCustomRange(getDateRangeForFilterMode(mode));
    }
    applyDateChange();
  };

  const handleCustomRangeChange = (range) => {
    setCustomRange(range);
    if (filterMode !== 'custom') setFilterMode('custom');
    applyDateChange();
  };

  return (
    <DashboardDateRangeToolbar
      filterMode={filterMode}
      onFilterModeChange={handleFilterModeChange}
      customRange={customRange}
      onCustomRangeChange={handleCustomRangeChange}
      dateLocale={dateLocale}
      presetLabels={presetLabels}
      ariaLabel={tx('filterDateRange', 'Date range')}
      labelTabFrom={tx('dateFrom', 'From')}
      labelTabTo={tx('dateTo', 'To')}
      labelPrevMonth={tx('datePrevMonth', 'Previous month')}
      labelNextMonth={tx('dateNextMonth', 'Next month')}
      disabled={disabled}
    />
  );
}
