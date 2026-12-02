import { useEffect, useState } from 'react';
import { fetchAnalyticsOverview } from '../../services/campaignAnalyticsApi.js';
import { mapAnalyticsOverview } from '../utils/mapAnalyticsOverviewResponse.js';

/**
 * Fetches the getAnalyticsOverview response (per-channel aggregate counts
 * for WhatsApp / SMS / Email) and maps it into render-ready channel cards.
 *
 * Re-fetches whenever the date range changes.
 */
export function useAnalyticsOverview({ fromDate, toDate }) {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fromDate || !toDate) return undefined;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchAnalyticsOverview({ fromDate, toDate })
      .then((data) => {
        if (cancelled) return;
        setChannels(mapAnalyticsOverview(data.data));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err);
        setChannels([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [fromDate, toDate]);

  return { channels, loading, error };
}
