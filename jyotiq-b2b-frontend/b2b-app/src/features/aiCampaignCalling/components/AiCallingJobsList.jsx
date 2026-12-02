import { CalendarClock, History, Loader2, PhoneCall, RefreshCw } from 'lucide-react';
import { getJobStatusLabel, normalizeJobStatus } from '../mappers/jobStatusHelpers.js';

function formatWhen(value) {
  if (!value) return '—';
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatScheduledAt(value) {
  if (!value) return '';
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function statusPillClass(status) {
  const s = normalizeJobStatus(status);
  if (s === 'completed') return 'bg-[#dcfce7] text-[#166534] ring-[#bbf7d0]';
  if (s === 'failed' || s === 'rejected') return 'bg-[#fee2e2] text-[#991b1b] ring-[#fecaca]';
  if (s === 'running') return 'bg-[#dbeafe] text-[#1e40af] ring-[#93c5fd]';
  if (s === 'pending_approval' || s === 'queued') return 'bg-[#eff6ff] text-[#1e40af] ring-[#bfdbfe]';
  return 'bg-[#f8fafc] text-[#64748b] ring-[#e9edef]';
}

function belongsToCampaign(job, campaignId) {
  if (campaignId == null || campaignId === '') return true;
  const expected = String(campaignId);
  const actual = job?.campaignId ?? job?.campaign_id;
  // Trust list API when the row omits campaignId; only drop explicit mismatches.
  if (actual == null || actual === '') return true;
  return String(actual) === expected;
}

/**
 * Campaign jobs list for the right panel (not a page section).
 * Shows only jobs for the current campaign; never displays raw job IDs.
 */
export default function AiCallingJobsList({
  campaignId,
  jobs = [],
  loading = false,
  onRefresh,
  onOpenJob,
}) {
  const scopedJobs = (Array.isArray(jobs) ? jobs : []).filter((job) =>
    belongsToCampaign(job, campaignId),
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[#667781]">
          {scopedJobs.length > 0
            ? `${scopedJobs.length.toLocaleString()} for this campaign`
            : 'Call jobs for this campaign'}
        </p>
        <button
          type="button"
          onClick={() => onRefresh?.()}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-2.5 text-[11px] font-semibold text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1e40af] disabled:opacity-50"
        >
          {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          Refresh
        </button>
      </div>

      {loading && scopedJobs.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-16 text-[12px] text-[#8696a0]">
          <Loader2 size={14} className="animate-spin text-[#1d4ed8]" />
          Loading jobs…
        </div>
      ) : null}

      {!loading && scopedJobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#eff6ff] to-white text-[#6366f1] shadow-md shadow-[#6366f1]/20">
            <PhoneCall size={24} strokeWidth={2} />
          </div>
          <p className="text-[14px] font-semibold text-[#0f172a]">Call History</p>
          <p className="text-[12px] text-[#64748b]">No call jobs yet for this campaign.</p>
        </div>
      ) : null}

      {scopedJobs.length > 0 ? (
        <ul className="overflow-hidden rounded-xl border border-[#e9edef] divide-y divide-[#f0f2f5]">
          {scopedJobs.map((job) => {
            const jobId = job?.jobId || job?.id;
            const label = getJobStatusLabel(job?.status);
            const counts = job?.counts || {};
            const totalContacts = Number(counts.total) || 0;
            const completed = Number(counts.completed) || 0;
            const scheduledDisplay = formatScheduledAt(job?.scheduledAt);
            return (
              <li key={jobId || `${job?.createdAt}-${job?.whatsappStatus}`}>
                <button
                  type="button"
                  onClick={() => jobId && onOpenJob?.(String(jobId))}
                  disabled={!jobId}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#f8fafc] disabled:cursor-default"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${statusPillClass(job?.status)}`}>
                        {label.short}
                      </span>
                      {job?.whatsappStatus ? (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {String(job.whatsappStatus)}
                        </span>
                      ) : null}
                      {scheduledDisplay ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
                          <CalendarClock size={10} />
                          {scheduledDisplay}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#667781]">
                      {formatWhen(job?.createdAt || job?.updatedAt)}
                      {totalContacts > 0
                        ? ` · ${completed.toLocaleString()}/${totalContacts.toLocaleString()} done`
                        : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-[#1d4ed8]">
                    View
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
