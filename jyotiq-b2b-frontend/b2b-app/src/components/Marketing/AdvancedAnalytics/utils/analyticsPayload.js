import {
  getDateRangeForFilterMode,
} from '../../../Analytics/DashboardDateRangeToolbar.jsx';

/**
 * Build fromDate / toDate for v2 analytics API from shared filter state.
 * Appends end-of-day time on `toDate` per backend contract.
 */
export function buildAnalyticsDateParams(filterMode, customRange) {
  const range =
    filterMode === 'custom'
      ? customRange
      : getDateRangeForFilterMode(filterMode);

  if (!range?.from || !range?.to) {
    return { fromDate: null, toDate: null };
  }

  return {
    fromDate: range.from,
    toDate: `${range.to} 23:59:59`,
  };
}

/** Stable cache key for in-memory request dedup. */
export function buildAnalyticsCacheKey(reportType, filters) {
  const { fromDate, toDate, channel, templateId } = filters;
  return [reportType, fromDate, toDate, channel || '', templateId || ''].join('|');
}
