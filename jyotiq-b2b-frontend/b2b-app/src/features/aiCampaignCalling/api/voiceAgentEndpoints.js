import { voiceAgentRequest } from './voiceAgentClient.js';

/**
 * @param {Record<string, string|number|boolean|null|undefined>} params
 */
function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (typeof value === 'boolean') {
      if (value) q.set(key, 'true');
      return;
    }
    q.set(key, String(value));
  });
  const qs = q.toString();
  return qs ? `?${qs}` : '';
}

/**
 * GET /api/v1/grovit/followup-jobs
 * @param {{
 *   campaignId?: string|number,
 *   status?: string,
 *   whatsappStatus?: string,
 *   limit?: number,
 *   skip?: number,
 *   includeResults?: boolean,
 * }} [params]
 * @param {AbortSignal} [signal]
 */
export async function listFollowupJobs(params = {}, signal) {
  const qs = buildQuery({
    campaignId: params.campaignId,
    status: params.status,
    whatsappStatus: params.whatsappStatus,
    limit: params.limit,
    skip: params.skip,
    includeResults: params.includeResults ? true : undefined,
  });
  const data = await voiceAgentRequest(`/api/v1/grovit/followup-jobs${qs}`, { signal });
  return {
    jobs: Array.isArray(data?.jobs) ? data.jobs : [],
    total: Number(data?.total) || 0,
    limit: Number(data?.limit) || 50,
    skip: Number(data?.skip) || 0,
  };
}

/**
 * POST /api/v1/grovit/followup-jobs
 * @param {Record<string, unknown>} body
 * @param {AbortSignal} [signal]
 */
export async function createFollowupJob(body, signal) {
  return voiceAgentRequest('/api/v1/grovit/followup-jobs', {
    method: 'POST',
    body,
    signal,
  });
}

/**
 * GET /api/v1/grovit/followup-jobs/:jobId
 * Optional: ?includeResults=true
 * @param {string} jobId
 * @param {{ signal?: AbortSignal, includeResults?: boolean }|AbortSignal} [optionsOrSignal]
 */
export async function getFollowupJob(jobId, optionsOrSignal = {}) {
  const options = optionsOrSignal instanceof AbortSignal
    ? { signal: optionsOrSignal }
    : (optionsOrSignal || {});
  const qs = buildQuery({
    includeResults: options.includeResults ? true : undefined,
  });
  return voiceAgentRequest(
    `/api/v1/grovit/followup-jobs/${encodeURIComponent(jobId)}${qs}`,
    { signal: options.signal },
  );
}

/**
 * GET /api/v1/grovit/followup-jobs/:jobId/results
 * @param {string} jobId
 * @param {AbortSignal} [signal]
 */
export async function getFollowupJobResults(jobId, signal) {
  return voiceAgentRequest(
    `/api/v1/grovit/followup-jobs/${encodeURIComponent(jobId)}/results`,
    { signal },
  );
}
