import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchCampaignAnalyticsV2 } from '../services/campaignAnalyticsApi.js';
import {
  buildAnalyticsCacheKey,
  buildAnalyticsDateParams,
} from '../utils/analyticsPayload.js';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';

const cache = new Map();

/**
 * Fetch a single reportType with shared filters + optional refresh invalidation.
 */
export function useCampaignAnalytics(reportType, { enabled = true } = {}) {
  const { filterMode, customRange, channel, templateId, refreshKey, tx } =
    useAnalyticsContext();

  const [data, setData] = useState(null);
  const [asOf, setAsOf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const dateParams = useMemo(
    () => buildAnalyticsDateParams(filterMode, customRange),
    [filterMode, customRange],
  );

  const requestFilters = useMemo(
    () => ({
      ...dateParams,
      channel: channel || null,
      templateId: templateId || null,
    }),
    [dateParams, channel, templateId],
  );

  const cacheKey = useMemo(
    () => `${buildAnalyticsCacheKey(reportType, requestFilters)}|${refreshKey}`,
    [reportType, requestFilters, refreshKey],
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    if (cache.has(cacheKey)) {
      const cached = cache.get(cacheKey);
      if (cached && typeof cached === 'object' && 'data' in cached) {
        setData(cached.data);
        setAsOf(cached.asOf);
      } else {
        setData(cached);
        setAsOf(null);
      }
      setError(null);
      setLoading(false);
      return undefined;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    fetchCampaignAnalyticsV2({
      reportType,
      ...requestFilters,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        const extractedAsOf = res?.asOf || res?.data?.asOf || (Array.isArray(res?.data) && res?.data?.asOf) || null;
        cache.set(cacheKey, { data: res?.data, asOf: extractedAsOf });
        setData(res?.data);
        setAsOf(extractedAsOf);
        setError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const message =
          err.code === 'AUTH'
            ? tx('errorAuth', 'Sign in again to view campaign analytics.')
            : tx('errorGeneric', 'Something went wrong. Please try again.');
        setError(message);
        setData(null);
        setAsOf(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reportType, cacheKey, requestFilters, enabled, tx]);

  return { data, loading, error, requestFilters, asOf };
}

/** Fetch two report types in parallel (Overview tab). */
export function useCampaignAnalyticsPair(reportTypeA, reportTypeB) {
  const a = useCampaignAnalytics(reportTypeA);
  const b = useCampaignAnalytics(reportTypeB);

  return {
    dataA: a.data,
    dataB: b.data,
    loading: a.loading || b.loading,
    error: a.error || b.error,
    asOf: a.asOf || b.asOf || null,
  };
}

/** Clear module cache (e.g. on unmount if needed). */
export function clearAnalyticsCache() {
  cache.clear();
}
