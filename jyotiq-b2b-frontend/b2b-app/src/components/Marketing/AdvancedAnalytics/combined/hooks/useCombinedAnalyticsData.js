import { useEffect, useMemo, useState } from 'react';
import { fetchCommonAnalytics } from '../../services/campaignAnalyticsApi.js';
import { buildAnalyticsDateParams } from '../../utils/analyticsPayload.js';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { useCombinedFilters } from '../context/CombinedFilterContext.jsx';
import { mapCommonAnalyticsResponse } from '../utils/mapCommonAnalyticsResponse.js';

const cache = new Map();
const EMPTY_DATA = {
  asOf: null,
  timezone: null,
  summary: null,
  dailyTrend: [],
  campaignList: [],
  templatePerf: [],
  funnel: [],
  channels: [],
  campaignDetail: null,
  templateDetail: null,
  audienceDetail: null,
  period: null,
};

export function clearCombinedAnalyticsCache() {
  cache.clear();
}

export function useCombinedAnalyticsData() {
  const { filterMode, customRange, channel, templateId, refreshKey, tx } = useAnalyticsContext();
  const {
    campaignId,
    templateFilterId,
    audienceSegmentId,
    contactId,
    groupId,
  } = useCombinedFilters();
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const dateParams = useMemo(
    () => buildAnalyticsDateParams(filterMode, customRange),
    [filterMode, customRange],
  );

  const requestFilters = useMemo(
    () => ({
      fromDate: dateParams.fromDate,
      toDate: dateParams.toDate?.split(' ')[0] || null,
      channel: channel || null,
      templateId: templateFilterId || templateId || null,
      campaignId: campaignId || null,
      audienceSegmentId: audienceSegmentId || null,
      contactId: contactId || null,
      groupId: groupId || null,
      granularity: 'DAY',
    }),
    [
      dateParams,
      channel,
      templateId,
      templateFilterId,
      campaignId,
      audienceSegmentId,
      contactId,
      groupId,
    ],
  );

  const cacheKey = useMemo(
    () => `${JSON.stringify(requestFilters)}|${refreshKey}`,
    [requestFilters, refreshKey],
  );

  useEffect(() => {
    const controller = new AbortController();
    const cached = cache.get(cacheKey);
    if (cached) {
      queueMicrotask(() => {
        if (controller.signal.aborted) return;
        setData(cached);
        setError(null);
        setLoading(false);
      });
      return () => controller.abort();
    }

    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);
    });

    fetchCommonAnalytics({ ...requestFilters, signal: controller.signal })
      .then((response) => {
        const mapped = mapCommonAnalyticsResponse(response.data);
        cache.set(cacheKey, mapped);
        setData(mapped);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(
          err.code === 'AUTH'
            ? tx('errorAuth', 'Sign in again to view campaign analytics.')
            : tx('errorGeneric', 'Something went wrong. Please try again.'),
        );
        setData(EMPTY_DATA);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [cacheKey, requestFilters, tx]);

  return {
    ...data,
    loading,
    error,
    requestFilters,
  };
}
