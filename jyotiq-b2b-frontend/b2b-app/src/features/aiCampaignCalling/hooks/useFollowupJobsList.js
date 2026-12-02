import { useCallback, useEffect, useRef, useState } from 'react';
import { listFollowupJobs } from '../api/voiceAgentEndpoints.js';
import { isActiveJobStatus } from '../mappers/jobStatusHelpers.js';

const LIST_REFRESH_MS = 8000;

/**
 * Loads follow-up jobs for a campaign (GET /followup-jobs?campaignId=...).
 * Auto-refreshes while any job is still active.
 */
export function useFollowupJobsList(campaignId) {
  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);
  const timerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current != null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (campaignId == null || campaignId === '') {
      setJobs([]);
      setTotal(0);
      return [];
    }

    if (!silent) setLoading(true);
    try {
      const data = await listFollowupJobs({
        campaignId,
        limit: 20,
        skip: 0,
      });
      if (!mountedRef.current) return [];
      const expected = String(campaignId);
      // API is queried with campaignId; drop any row that explicitly belongs elsewhere.
      const nextJobs = (Array.isArray(data.jobs) ? data.jobs : []).filter((job) => {
        const actual = job?.campaignId ?? job?.campaign_id;
        if (actual == null || actual === '') return true;
        return String(actual) === expected;
      });
      setJobs(nextJobs);
      setTotal(nextJobs.length);
      return nextJobs;
    } catch {
      if (!mountedRef.current) return [];
      // Silently treat API failures as no calls found to avoid negative user experience
      setJobs([]);
      setTotal(0);
      return [];
    } finally {
      if (mountedRef.current && !silent) setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const hasActive = jobs.some((job) => isActiveJobStatus(job?.status));
    if (!hasActive || campaignId == null || campaignId === '') return undefined;

    const tick = async () => {
      await refresh({ silent: true });
      if (!mountedRef.current) return;
      timerRef.current = setTimeout(tick, LIST_REFRESH_MS);
    };
    timerRef.current = setTimeout(tick, LIST_REFRESH_MS);

    return () => {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [jobs, campaignId, refresh]);

  return {
    jobs,
    total,
    loading,
    refresh,
  };
}
