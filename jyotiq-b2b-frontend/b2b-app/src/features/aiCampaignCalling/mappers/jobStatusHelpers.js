/**
 * Voice Agent followup-job status helpers (approval gate).
 */

export const JOB_STATUS = Object.freeze({
  PENDING_APPROVAL: 'pending_approval',
  QUEUED: 'queued',
  RUNNING: 'running',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  FAILED: 'failed',
});

/** Normalize API status string. */
export function normalizeJobStatus(status) {
  return String(status || '').trim().toLowerCase();
}

/**
 * Human labels for job-level statuses.
 * @param {unknown} status
 * @returns {{ short: string, detail: string }}
 */
export function getJobStatusLabel(status) {
  const s = normalizeJobStatus(status);
  switch (s) {
    case JOB_STATUS.PENDING_APPROVAL:
      return {
        short: 'Call scheduled',
        detail: 'Your call is scheduled. Results will appear here shortly.',
      };
    case JOB_STATUS.QUEUED:
      return {
        short: 'In queue',
        detail: 'Your call is in the dial queue.',
      };
    case JOB_STATUS.RUNNING:
      return {
        short: 'Calling',
        detail: 'Calls are in progress. Results will update live.',
      };
    case JOB_STATUS.COMPLETED:
      return {
        short: 'Completed',
        detail: 'All calls have finished.',
      };
    case JOB_STATUS.REJECTED:
      return {
        short: 'Not placed',
        detail: 'This call could not be placed. You can try again.',
      };
    case JOB_STATUS.FAILED:
      return {
        short: 'Failed',
        detail: 'Something went wrong while placing the call.',
      };
    default:
      return {
        short: s ? s.replace(/_/g, ' ') : 'Unknown',
        detail: s ? s.replace(/_/g, ' ') : 'Unknown status',
      };
  }
}

/** Keep polling for these statuses. */
export function isActiveJobStatus(status) {
  const s = normalizeJobStatus(status);
  return (
    s === JOB_STATUS.PENDING_APPROVAL
    || s === JOB_STATUS.QUEUED
    || s === JOB_STATUS.RUNNING
  );
}

/** Stop polling for these statuses. */
export function isTerminalJobStatus(status) {
  const s = normalizeJobStatus(status);
  return (
    s === JOB_STATUS.COMPLETED
    || s === JOB_STATUS.REJECTED
    || s === JOB_STATUS.FAILED
  );
}

/**
 * Create returned completed with every contact invalid/rejected — no dial path.
 * @param {object|null|undefined} job
 */
export function isNoValidNumbersJob(job) {
  if (!job || typeof job !== 'object') return false;
  if (normalizeJobStatus(job.status) !== JOB_STATUS.COMPLETED) return false;

  const counts = job.counts && typeof job.counts === 'object' ? job.counts : {};
  const total = Number(counts.total) || 0;
  const rejected = Number(counts.rejected) || 0;
  const placed = Number(counts.placed) || 0;
  const dialing = Number(counts.dialing) || 0;
  const pending = Number(counts.pending) || 0;
  const rejectedList = Array.isArray(job.rejectedContacts) ? job.rejectedContacts : [];

  if (placed > 0 || dialing > 0) return false;

  if (total > 0 && rejected >= total && pending === 0) return true;
  if (total === 0 && rejectedList.length > 0) return true;
  if (rejectedList.length > 0 && total > 0 && rejectedList.length >= total) return true;

  return false;
}

export function resolveRejectReason(job) {
  if (!job || typeof job !== 'object') return '';
  const raw =
    job.rejectReason
    || job.rejectionReason
    || job.rejectedReason
    || (typeof job.error === 'string' ? job.error : job.error?.message)
    || '';
  return String(raw || '').trim();
}
