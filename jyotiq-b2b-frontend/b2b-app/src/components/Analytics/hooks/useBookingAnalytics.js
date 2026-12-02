import { useEffect, useState } from 'react';
import { fetchBookingAnalytics } from '../../../services/analyticsService.js';
import { fetchAnalyticsOverview } from '../../Marketing/AdvancedAnalytics/services/campaignAnalyticsApi.js';
import { mapBookingAnalyticsResponse } from '../utils/mapBookingAnalyticsResponse.js';
import { mapAnalyticsOverview } from '../../Marketing/AdvancedAnalytics/combined/utils/mapAnalyticsOverviewResponse.js';
import { useLanguage } from '../../../i18n';

/**
 * Fetches both the booking-analytics SUMMARY and the marketing channel
 * overview for a date range, in parallel, and maps them into render-ready
 * shapes for the dashboard overview.
 *
 * @param {Object} params
 * @param {string} params.fromDate  ISO date (YYYY-MM-DD).
 * @param {string} params.toDate    ISO date (YYYY-MM-DD).
 * @param {string} [params.currencyCode]
 * @returns {{ bookingOverview, channels, loading, error }}
 */
export function useBookingAnalytics({ fromDate, toDate, currencyCode = 'INR' } = {}) {
  const { t } = useLanguage();
  const [bookingOverview, setBookingOverview] = useState(null);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fromDate || !toDate) return undefined;

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchBookingAnalytics({ fromDate, toDate, currencyCode })
        .then((res) => mapBookingAnalyticsResponse(res, t))
        .catch((err) => {
          // Booking analytics is the primary overview source; surface its error.
          throw err;
        }),
      fetchAnalyticsOverview({ fromDate, toDate })
        .then((res) => mapAnalyticsOverview(res.data))
        .catch(() => {
          // Marketing overview is supplementary — degrade gracefully.
          return [];
        }),
    ])
      .then(([overview, channelCards]) => {
        if (cancelled) return;
        setBookingOverview(overview);
        setChannels(channelCards);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err);
        setBookingOverview(null);
        setChannels([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate, currencyCode, t]);

  return { bookingOverview, channels, loading, error };
}
