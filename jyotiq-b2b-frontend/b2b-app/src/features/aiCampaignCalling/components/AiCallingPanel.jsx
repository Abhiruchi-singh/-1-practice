import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock3,
  History,
  Loader2,
  PhoneCall,
  RefreshCw,
  Sparkles,
  X,
  XCircle,
  Check,
} from 'lucide-react';
import CustomDropdown from './CustomDropdown.jsx';
import { VOICE_AGENT_NAME } from '../access/voiceAgentHardcode.js';
import { useAiCallingSession } from '../hooks/useAiCallingSession.js';
import {
  getJobStatusLabel,
  isNoValidNumbersJob,
  isTerminalJobStatus,
  JOB_STATUS,
  normalizeJobStatus,
  resolveRejectReason,
} from '../mappers/jobStatusHelpers.js';
import {
  CTA_PRESETS,
  PRODUCT_BENEFIT_PRESETS,
  SPECIAL_DEMANDS_PRESETS,
} from '../mappers/formFieldPresets.js';
import AiCallingJobsList from './AiCallingJobsList.jsx';
import PresetOrCustomField from './PresetOrCustomField.jsx';
import ScheduleDateTimePicker from './ScheduleDateTimePicker.jsx';

function FieldLabel({ children, required = false }) {
  return (
    <label className="mb-2 block text-[13px] font-semibold text-[#334155]">
      {children}
      {required ? <span className="text-[#dc2626] ml-1">*</span> : null}
    </label>
  );
}

function TextInput({ className = '', ...props }) {
  return (
    <input
      {...props}
      className={`h-12 w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 text-[14px] text-[#0f172a] outline-none transition-all duration-200 shadow-sm placeholder:text-[#94a3b8] focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md font-medium ${className}`}
    />
  );
}

function TextSelect({ className = '', children, ...props }) {
  return (
    <div className="relative group">
      <select
        {...props}
        className={`h-12 w-full appearance-none rounded-xl border-2 border-[#e2e8f0] bg-white px-4 pr-12 text-[14px] text-[#0f172a] outline-none transition-all duration-200 shadow-sm focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md cursor-pointer font-medium ${className}`}
      >
        {children}
      </select>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
        <ChevronDown 
          size={18} 
          className="text-[#64748b] group-hover:text-[#6366f1] transition-colors duration-200" 
        />
      </div>
    </div>
  );
}

function TextTextarea({ className = '', ...props }) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3.5 text-[14px] leading-relaxed text-[#0f172a] outline-none transition-all duration-200 shadow-sm placeholder:text-[#94a3b8] focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md resize-none font-medium ${className}`}
    />
  );
}

function SliderInput({ label, value, onChange, min, max, step = 1, unit = '' }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 h-2 rounded-full appearance-none bg-[#e2e8f0] cursor-pointer accent-[#6366f1] hover:accent-[#4f46e5] transition-all"
        />
        <span className="text-[14px] font-semibold text-[#0f172a] min-w-[3rem] text-right">
          {value}{unit}
        </span>
      </div>
    </div>
  );
}

function MetaChip({ label, value }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-[11px] font-medium text-[#64748b]">
      <span className="text-[#94a3b8]">{label}</span>
      <span className="tabular-nums font-semibold text-[#0f172a]">{value}</span>
    </span>
  );
}

function CountsStrip({ counts }) {
  if (!counts || typeof counts !== 'object') return null;
  const items = [
    ['Total', counts.total, 'neutral'],
    ['Pending', counts.pending, 'neutral'],
    ['Dialing', counts.dialing, 'blue'],
    ['In progress', counts.inProgress, 'blue'],
    ['Placed', counts.placed, 'blue'],
    ['Completed', counts.completed, 'green'],
    ['No answer', counts.noAnswer, 'neutral'],
    ['Busy', counts.busy, 'neutral'],
    ['Rejected', counts.rejected, 'red'],
    ['Failed', counts.failed, 'red'],
    ['Call failed', counts.callFailed, 'red'],
  ];
  const toneClass = {
    blue: 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af]',
    green: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]',
    red: 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]',
    neutral: 'border-[#e9edef] bg-white text-[#3b4a54]',
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map(([label, value, tone]) => (
        <span
          key={label}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${toneClass[tone]}`}
        >
          <span className="opacity-70">{label}</span>
          <span className="tabular-nums">{Number(value) || 0}</span>
        </span>
      ))}
    </div>
  );
}

/** Format an ISO 8601 scheduledAt for display in job detail / list. */
function formatScheduledAt(value) {
  if (!value) return '';
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function statusTone(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'placed') return 'bg-[#dcfce7] text-[#166534] ring-1 ring-[#bbf7d0]';
  if (s === 'failed' || s === 'rejected' || s === 'callfailed' || s === 'no-answer') {
    return 'bg-[#fee2e2] text-[#991b1b] ring-1 ring-[#fecaca]';
  }
  if (s === 'running' || s === 'dialing' || s === 'in-progress' || s === 'ringing') {
    return 'bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]';
  }
  if (s === 'queued' || s === 'pending' || s === 'busy') {
    return 'bg-[#f1f5f9] text-[#475569] ring-1 ring-[#e2e8f0]';
  }
  return 'bg-[#f8fafc] text-[#667781] ring-1 ring-[#e9edef]';
}

function jobStatusTone(status) {
  const s = normalizeJobStatus(status);
  if (s === JOB_STATUS.COMPLETED) return 'bg-[#dcfce7] text-[#166534] ring-1 ring-[#bbf7d0]';
  if (s === JOB_STATUS.FAILED || s === JOB_STATUS.REJECTED) {
    return 'bg-[#fee2e2] text-[#991b1b] ring-1 ring-[#fecaca]';
  }
  if (s === JOB_STATUS.RUNNING) return 'bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]';
  if (s === JOB_STATUS.PENDING_APPROVAL) {
    return 'bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]';
  }
  if (s === JOB_STATUS.QUEUED) return 'bg-[#eff6ff] text-[#1e40af] ring-1 ring-[#bfdbfe]';
  return 'bg-[#f8fafc] text-[#667781] ring-1 ring-[#e9edef]';
}

/** Per-contact itemStatus / callStatus (raw values). */
function StatusBadge({ value }) {
  if (!value) return <span className="text-[11px] text-[#8696a0]">—</span>;
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusTone(value)}`}>
      {String(value).replace(/-/g, ' ')}
    </span>
  );
}

/** Job-level status using getJobStatusLabel. */
function JobStatusBadge({ status }) {
  const label = getJobStatusLabel(status);
  if (!status && !label.short) return <span className="text-[11px] text-[#8696a0]">—</span>;
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${jobStatusTone(status)}`}
      title={label.detail}
    >
      {label.short}
    </span>
  );
}

function PollIndicator({ jobStatus }) {
  const s = normalizeJobStatus(jobStatus);
  if (isTerminalJobStatus(s)) return null;

  if (s === JOB_STATUS.PENDING_APPROVAL) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
        <Clock3 size={11} />
        Results coming soon
      </span>
    );
  }

  if (s === JOB_STATUS.QUEUED) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
        <RefreshCw size={11} className="animate-spin" />
        Updating…
      </span>
    );
  }

  if (s === JOB_STATUS.RUNNING) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
        <Loader2 size={11} className="animate-spin" />
        Calling…
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
      <RefreshCw size={11} className="animate-spin" />
      Live updating
    </span>
  );
}

function EmptyResultsCopy({ jobStatus }) {
  const s = normalizeJobStatus(jobStatus);

  if (s === JOB_STATUS.PENDING_APPROVAL) {
    return (
      <div className="inline-flex items-center gap-2 text-[12px] text-[#8696a0]">
        <Clock3 size={14} className="text-[#1d4ed8]" />
        Call scheduled — results will show here shortly
      </div>
    );
  }

  if (s === JOB_STATUS.QUEUED) {
    return (
      <div className="inline-flex items-center gap-2 text-[12px] text-[#8696a0]">
        <CheckCircle2 size={14} className="text-[#1d4ed8]" />
        In queue — dialing will begin shortly
      </div>
    );
  }

  if (s === JOB_STATUS.REJECTED) {
    return (
      <div className="inline-flex items-center gap-2 text-[12px] text-[#8696a0]">
        <XCircle size={14} className="text-[#dc2626]" />
        No call results for this job
      </div>
    );
  }

  if (s === JOB_STATUS.RUNNING) {
    return (
      <div className="inline-flex items-center gap-2 text-[12px]">
        <Loader2 size={14} className="animate-spin text-[#1d4ed8]" />
        Collecting call results…
      </div>
    );
  }

  if (s === JOB_STATUS.FAILED || s === JOB_STATUS.COMPLETED) {
    return <span className="text-[12px] text-[#8696a0]">No per-contact results yet</span>;
  }

  return (
    <div className="inline-flex items-center gap-2 text-[12px]">
      <Loader2 size={14} className="animate-spin text-[#1d4ed8]" />
      Waiting for dial results…
    </div>
  );
}

/**
 * Config + live/final results panel. Owns its session hook while open.
 * Modes: compose (place call) | jobs (campaign list) | detail (from list → Back).
 */
export default function AiCallingPanel({
  open,
  panelMode = 'compose',
  onClose,
  campaignId,
  campaignName,
  templateId,
  whatsappStatus,
  filteredLogs,
  defaultBrandName,
  defaultOfferOneLiner,
  existingJobId = null,
  jobs = [],
  jobsLoading = false,
  onRefreshJobs,
  onOpenJob,
  onBackToJobs,
  onJobCreated,
  onComposeNew,
}) {
  const [activeTab, setActiveTab] = useState('newCall');
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  
  const isJobsMode = panelMode === 'jobs';
  const isDetailMode = panelMode === 'detail';
  const isComposeMode = panelMode === 'compose';

  const session = useAiCallingSession({
    campaignId,
    campaignName,
    templateId,
    whatsappStatus,
    filteredLogs,
    defaultBrandName,
    defaultOfferOneLiner,
    open: open && !isJobsMode,
    existingJobId: isDetailMode ? existingJobId : null,
    onJobCreated,
  });

  const {
    form,
    updateForm,
    formError,
    starting,
    job,
    resultsPayload,
    pollError,
    jobLoading,
    jobLoadError,
    contactPreview,
    startCalling,
    resetSession,
    offerAutofilled,
    clippedDefaultOffer,
    languageOptions,
    voiceGenderOptions,
    toneOptions,
    callModeOptions,
  } = session;

  const handleClose = useCallback(() => {
    resetSession();
    setShowSuccessMessage(false);
    setShowLoader(false);
    onClose?.();
  }, [onClose, resetSession]);

  const handleComposeNew = useCallback(() => {
    resetSession();
    setShowSuccessMessage(false);
    setShowLoader(false);
    onComposeNew?.();
  }, [onComposeNew, resetSession]);

  const handleBackToJobs = useCallback(() => {
    resetSession();
    onBackToJobs?.();
  }, [onBackToJobs, resetSession]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setShowSuccessMessage(false);
    setShowLoader(false);
    if (tab === 'callHistory') {
      onBackToJobs?.();
    } else {
      onComposeNew?.();
    }
  }, [onBackToJobs, onComposeNew]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (isDetailMode) handleBackToJobs();
        else handleClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isDetailMode, handleClose, handleBackToJobs]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      setShowSuccessMessage(false);
      setShowLoader(false);
    };
  }, [open]);

  useEffect(() => {
    if (isJobsMode) {
      setActiveTab('callHistory');
    } else if (isComposeMode) {
      setActiveTab('newCall');
    }
  }, [isJobsMode, isComposeMode]);

  const jobStatus = normalizeJobStatus(job?.status || resultsPayload?.status);
  const jobLabel = getJobStatusLabel(jobStatus);
  const rejectReason = resolveRejectReason(job);
  const noValidNumbers = isNoValidNumbersJob(job);
  const results = Array.isArray(resultsPayload?.results) ? resultsPayload.results : [];
  const counts = resultsPayload?.counts || job?.counts;
  const offerLen = String(form.offerOneLiner || '').trim().length;
  const scheduledAtDisplay = formatScheduledAt(job?.scheduledAt);

  const headerTitle = isJobsMode
    ? 'Recent calls'
    : isDetailMode
      ? 'Call details'
      : 'AI Agent Call';
  const headerSubtitle = isJobsMode
    ? 'Call jobs for this campaign'
    : isDetailMode
      ? 'Live status and per-contact results'
      : 'Configure and place outbound AI calls without leaving GrovIT';
  const ariaLabel = isJobsMode
    ? 'Recent AI call jobs'
    : isDetailMode
      ? 'AI call job details'
      : 'AI Agent Call';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-stretch justify-end bg-[#0f172a]/50 p-0 backdrop-blur-[2px] sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ x: 48, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 28, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="flex h-full w-full max-w-xl flex-col overflow-hidden border border-[#bfdbfe]/40 bg-white shadow-2xl shadow-[#1d4ed8]/10 sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="relative border-b border-[#e2e8f0] bg-white px-4 pb-0 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  {isDetailMode ? (
                    <button
                      type="button"
                      onClick={handleBackToJobs}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#e2e8f0] bg-[#f8fafc] text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0f172a]"
                      aria-label="Back to recent calls"
                    >
                      <ArrowLeft size={16} strokeWidth={2} aria-hidden />
                    </button>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366f1] to-[#0076c0] text-white shadow-md shadow-[#6366f1]/20">
                      {isJobsMode
                        ? <History size={18} strokeWidth={2} aria-hidden />
                        : <PhoneCall size={18} strokeWidth={2} aria-hidden />}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-bold tracking-tight text-[#0f172a]">
                      AI Agent Call
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#64748b]">
                      Configure and place outbound AI calls
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] transition-colors hover:border-[#cbd5e1] hover:bg-[#f8fafc] hover:text-[#0f172a]"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              {!isDetailMode ? (
                <div className="mt-4 flex gap-1 border-b border-[#e2e8f0]">
                  <button
                    type="button"
                    onClick={() => handleTabChange('newCall')}
                    className={`relative px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                      activeTab === 'newCall' || isComposeMode
                        ? 'text-[#6366f1]'
                        : 'text-[#64748b] hover:text-[#0f172a]'
                    }`}
                  >
                    New Call
                    {(activeTab === 'newCall' || isComposeMode) && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6366f1]"
                        initial={false}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange('callHistory')}
                    className={`relative px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                      activeTab === 'callHistory' || isJobsMode
                        ? 'text-[#6366f1]'
                        : 'text-[#64748b] hover:text-[#0f172a]'
                    }`}
                  >
                    Call History
                    {(activeTab === 'callHistory' || isJobsMode) && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6366f1]"
                        initial={false}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </button>
                </div>
              ) : null}
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {!isJobsMode && !isDetailMode ? (
                <div className="rounded-xl border border-[#e2e8f0] bg-gradient-to-r from-[#f8fafc] to-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366f1] to-[#0076c0] text-white shadow-md shadow-[#6366f1]/20">
                      <PhoneCall size={18} strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#64748b]">
                        This call will include
                      </p>
                      <p className="text-[16px] font-bold text-[#0f172a]">
                        {contactPreview.contacts.length.toLocaleString()} contacts
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {isJobsMode ? (
                <AiCallingJobsList
                  campaignId={campaignId}
                  jobs={jobs}
                  loading={jobsLoading}
                  onRefresh={onRefreshJobs}
                  onOpenJob={onOpenJob}
                />
              ) : null}



              {!isJobsMode && (contactPreview.skippedNoPhone > 0 || contactPreview.skippedDuplicate > 0) ? (
                <p className="text-[11px] text-[#8696a0]">
                  {contactPreview.skippedNoPhone > 0
                    ? `Skipped ${contactPreview.skippedNoPhone.toLocaleString()} row(s) without a phone number.`
                    : ''}
                  {contactPreview.skippedNoPhone > 0 && contactPreview.skippedDuplicate > 0 ? ' ' : ''}
                  {contactPreview.skippedDuplicate > 0
                    ? `Skipped ${contactPreview.skippedDuplicate.toLocaleString()} duplicate phone(s).`
                    : ''}
                </p>
              ) : null}

              {!isJobsMode && jobLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-[12px] text-[#667781]">
                  <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
                  Loading call job…
                </div>
              ) : null}

              {!isJobsMode && !jobLoading && jobLoadError ? (
                <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-3 text-[12px] text-[#b91c1c]">
                  {jobLoadError}
                </div>
              ) : null}

              {!isJobsMode && !jobLoading && !jobLoadError && !job ? (
                <div className="space-y-5">
                  <AnimatePresence>
                    {showLoader ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center gap-4 py-12 text-center"
                      >
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#eff6ff] to-white text-[#6366f1] shadow-xl shadow-[#6366f1]/20">
                          <Loader2 size={24} className="animate-spin" strokeWidth={2.5} />
                        </div>
                        <div>
                          <h3 className="text-[16px] font-semibold text-[#0f172a]">Submitting Call Request</h3>
                          <p className="mt-2 text-[13px] text-[#64748b]">
                            Please wait while we process your request...
                          </p>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                  <AnimatePresence>
                    {showSuccessMessage ? (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="flex flex-col items-center justify-center gap-4 py-12 text-center"
                      >
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#dcfce7] to-[#bbf7d0] text-[#166534] shadow-xl shadow-[#166534]/20">
                          <Check size={32} strokeWidth={3} />
                        </div>
                        <div>
                          <h3 className="text-[18px] font-bold text-[#0f172a]">Call Request Submitted Successfully</h3>
                          <p className="mt-2 text-[14px] text-[#64748b]">
                            Your AI call request has been submitted and will be processed shortly.
                          </p>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                  {!showSuccessMessage && !showLoader && (
                    <>
                      <div>
                        <div className="flex items-center gap-2">
                          <FieldLabel required>Context for call</FieldLabel>
                          <Brain size={16} className="text-[#6366f1]" />
                        </div>
                        <TextTextarea
                          rows={3}
                          maxLength={120}
                          value={form.offerOneLiner}
                          onChange={(e) => updateForm({ offerOneLiner: e.target.value })}
                          placeholder="e.g. JYOTIQ pe pehli chat free"
                        />
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <p className={`text-[12px] ${offerLen < 3 || offerLen > 120 ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                            {offerLen}/120 characters (min 3)
                            {offerAutofilled ? (
                              <span className="ml-2 rounded-full bg-[#dbeafe] px-2 py-0.5 text-[11px] font-medium text-[#1e40af]">
                                Auto-filled from campaign
                              </span>
                            ) : null}
                          </p>
                        </div>
                        {!form.offerOneLiner && !clippedDefaultOffer ? (
                          <p className="mt-1.5 text-[12px] text-[#94a3b8]">
                            No template body found to auto-fill — type a custom message.
                          </p>
                        ) : null}
                      </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="space-y-6">
                      <div>
                        <FieldLabel>Voice gender</FieldLabel>
                        <div className="flex gap-3">
                          {voiceGenderOptions.map((opt) => (
                            <label
                              key={opt.value}
                              className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 p-3 transition-all duration-200 ${
                                form.voiceGender === opt.value
                                  ? 'border-[#6366f1] bg-gradient-to-br from-[#eff6ff] to-white shadow-md shadow-[#6366f1]/15'
                                  : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1] hover:shadow-sm'
                              }`}
                            >
                              <input
                                type="radio"
                                name="voiceGender"
                                value={opt.value}
                                checked={form.voiceGender === opt.value}
                                onChange={(e) => updateForm({ voiceGender: e.target.value })}
                                className="sr-only"
                              />
                              <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
                                form.voiceGender === opt.value
                                  ? 'border-[#6366f1] bg-[#6366f1] shadow-sm'
                                  : 'border-[#cbd5e1] bg-white'
                              }`}>
                                {form.voiceGender === opt.value && (
                                  <div className="h-2.5 w-2.5 rounded-full bg-white" />
                                )}
                              </div>
                              <span className={`text-[14px] font-semibold ${
                                form.voiceGender === opt.value
                                  ? 'text-[#0f172a]'
                                  : 'text-[#64748b]'
                              }`}>
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <FieldLabel>Language</FieldLabel>
                        <div className="grid grid-cols-1 gap-2.5">
                          {languageOptions.map((opt) => (
                            <label
                              key={opt.value}
                              className={`relative flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-all duration-200 ${
                                form.languagePreference === opt.value
                                  ? 'border-[#6366f1] bg-gradient-to-br from-[#eff6ff] to-white shadow-md shadow-[#6366f1]/15'
                                  : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1] hover:shadow-sm'
                              }`}
                            >
                              <input
                                type="radio"
                                name="language"
                                value={opt.value}
                                checked={form.languagePreference === opt.value}
                                onChange={(e) => updateForm({ languagePreference: e.target.value })}
                                className="sr-only"
                              />
                              <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
                                form.languagePreference === opt.value
                                  ? 'border-[#6366f1] bg-[#6366f1] shadow-sm'
                                  : 'border-[#cbd5e1] bg-white'
                              }`}>
                                {form.languagePreference === opt.value && (
                                  <div className="h-2.5 w-2.5 rounded-full bg-white" />
                                )}
                              </div>
                              <span className={`text-[14px] font-semibold ${
                                form.languagePreference === opt.value
                                  ? 'text-[#0f172a]'
                                  : 'text-[#64748b]'
                              }`}>
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <FieldLabel>Tone</FieldLabel>
                      <div className="grid grid-cols-1 gap-2.5">
                        {toneOptions.map((opt) => (
                          <label
                            key={opt.value}
                            className={`relative flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-all duration-200 ${
                              form.tone === opt.value
                                ? 'border-[#6366f1] bg-gradient-to-br from-[#eff6ff] to-white shadow-md shadow-[#6366f1]/15'
                                : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1] hover:shadow-sm'
                            }`}
                          >
                            <input
                              type="radio"
                              name="tone"
                              value={opt.value}
                              checked={form.tone === opt.value}
                              onChange={(e) => updateForm({ tone: e.target.value })}
                              className="sr-only"
                            />
                            <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
                              form.tone === opt.value
                                ? 'border-[#6366f1] bg-[#6366f1] shadow-sm'
                                : 'border-[#cbd5e1] bg-white'
                            }`}>
                              {form.tone === opt.value && (
                                <div className="h-2.5 w-2.5 rounded-full bg-white" />
                              )}
                            </div>
                            <span className={`text-[14px] font-semibold ${
                              form.tone === opt.value
                                ? 'text-[#0f172a]'
                                : 'text-[#64748b]'
                            }`}>
                              {opt.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <PresetOrCustomField
                    label="Product benefit"
                    presetKey="productBenefitPreset"
                    valueKey="productBenefit"
                    presets={PRODUCT_BENEFIT_PRESETS}
                    form={form}
                    updateForm={updateForm}
                    placeholder="What value should the agent highlight?"
                    maxLength={160}
                    selectPlaceholder="Select a product benefit"
                  />

                  <PresetOrCustomField
                    label="Special demands"
                    presetKey="specialDemandsPreset"
                    valueKey="specialDemands"
                    presets={SPECIAL_DEMANDS_PRESETS}
                    form={form}
                    updateForm={updateForm}
                    placeholder="Be polite; do not push price"
                    maxLength={500}
                    rows={2}
                    selectPlaceholder="Select special demands"
                  />

                  {/* Optional scheduling — defer dialing until a future time. */}
                  <div className="rounded-xl border-2 border-[#e2e8f0] bg-white p-4 transition-all duration-200 hover:border-[#cbd5e1] hover:shadow-sm">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={form.scheduleEnabled}
                        onChange={(e) => updateForm({ scheduleEnabled: e.target.checked })}
                        className="h-5 w-5 shrink-0 rounded border-[#cbd5e1] text-[#6366f1] accent-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/20"
                      />
                      <span className="flex items-center gap-2 text-[14px] font-semibold text-[#0f172a]">
                        <CalendarClock size={16} className="text-[#6366f1]" />
                        Schedule for later
                      </span>
                    </label>
                    <p className="mt-2 pl-8 text-[12px] leading-relaxed text-[#64748b]">
                      Optional. If set to a future time, dialing starts after console approval
                      at the chosen time. Leave off to start immediately.
                    </p>

                    {form.scheduleEnabled ? (
                      <ScheduleDateTimePicker
                        date={form.scheduleDate}
                        time={form.scheduleTime}
                        onChange={updateForm}
                      />
                    ) : null}
                  </div>

                  {formError ? (
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[13px] text-[#64748b]">
                      {formError}
                    </div>
                  ) : null}
                    </>
                  )}
                </div>
              ) : !isJobsMode && !jobLoading && !jobLoadError && job ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#e2e8f0] bg-gradient-to-r from-[#f8fafc] to-white px-4 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748b]">
                          Job Status
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <JobStatusBadge status={jobStatus} />
                          <PollIndicator jobStatus={jobStatus} />
                        </div>
                        {jobLabel.detail ? (
                          <p className="mt-2 text-[12px] text-[#64748b]">{jobLabel.detail}</p>
                        ) : null}
                        {scheduledAtDisplay ? (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1d4ed8]">
                            <CalendarClock size={13} />
                            Dialing scheduled for {scheduledAtDisplay}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {jobStatus === JOB_STATUS.PENDING_APPROVAL ? (
                    <div className="flex gap-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-[13px] text-[#1e40af]">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold">Call scheduled</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#3b82f6]">
                          {scheduledAtDisplay
                            ? `Your AI follow-up call is scheduled. Dialing will start at ${scheduledAtDisplay} after console approval. We'll share the results here soon.`
                            : `Your AI follow-up call is scheduled. We'll share the results here soon.`}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {jobStatus === JOB_STATUS.REJECTED ? (
                    <div className="flex gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[13px] text-[#64748b]">
                      <XCircle size={18} className="mt-0.5 shrink-0 text-[#64748b]" />
                      <div>
                        <p className="font-semibold text-[#0f172a]">Call not placed</p>
                        <p className="mt-1 text-[12px] leading-relaxed">
                          {rejectReason || 'This call could not be placed. You can try again with a new job.'}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {noValidNumbers ? (
                    <div className="flex gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[13px] text-[#475569]">
                      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#64748b]" />
                      <p className="font-semibold">No valid numbers to call</p>
                    </div>
                  ) : null}

                  <CountsStrip counts={counts} />

                  {Array.isArray(job?.rejectedContacts) && job.rejectedContacts.length > 0 ? (
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[13px] text-[#64748b]">
                      <p className="font-semibold text-[#0f172a]">
                        {job.rejectedContacts.length} contact(s) rejected at start
                      </p>
                      <ul className="mt-2 max-h-24 space-y-1.5 overflow-y-auto text-[12px]">
                        {job.rejectedContacts.map((row, idx) => (
                          <li key={`${row.phone}-${idx}`}>
                            {row.name || row.phone}: {row.error || 'Rejected'}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {pollError ? (
                    <p className="text-[13px] text-[#64748b]">{pollError}</p>
                  ) : null}

                  {job?.error && jobStatus !== JOB_STATUS.REJECTED ? (
                    <p className="text-[13px] text-[#64748b]">
                      {typeof job.error === 'string' ? job.error : job.error?.message || 'Job failed'}
                    </p>
                  ) : null}

                  <div className="overflow-hidden rounded-xl border border-[#e2e8f0] shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
                      <p className="text-[13px] font-semibold text-[#0f172a]">Per-contact results</p>
                      <span className="text-[11px] font-medium tabular-nums text-[#64748b]">
                        {results.length.toLocaleString()} row(s)
                      </span>
                    </div>
                    <div className="max-h-72 overflow-auto">
                      <table className="w-full min-w-[500px] text-left text-[13px]">
                        <thead>
                          <tr className="border-b border-[#f0f2f5] bg-[#f8fafc] text-[11px] uppercase tracking-wide text-[#64748b]">
                            <th className="px-4 py-3 font-semibold">Contact</th>
                            <th className="px-4 py-3 font-semibold">Item</th>
                            <th className="px-4 py-3 font-semibold">Call</th>
                            <th className="px-4 py-3 font-semibold">Error</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f2f5]">
                          {results.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-10 text-center text-[#94a3b8]">
                                <EmptyResultsCopy jobStatus={jobStatus} />
                              </td>
                            </tr>
                          ) : (
                            results.map((row, idx) => (
                              <tr
                                key={`${row.externalId || row.phone}-${idx}`}
                                className="transition-colors hover:bg-[#f8fafc]"
                              >
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-[#0f172a]">{row.name || '—'}</p>
                                  <p className="text-[12px] text-[#64748b]">
                                    {row.phone || row.phoneRaw || '—'}
                                  </p>
                                </td>
                                <td className="px-4 py-3"><StatusBadge value={row.itemStatus} /></td>
                                <td className="px-4 py-3"><StatusBadge value={row.callStatus} /></td>
                                <td className="max-w-[140px] truncate px-4 py-3 text-[12px] text-[#991b1b]">
                                  {row.error || '—'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3.5 sm:px-5">
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-10 items-center rounded-lg border border-[#e2e8f0] bg-white px-4 text-[13px] font-semibold text-[#64748b] transition-colors hover:border-[#cbd5e1] hover:bg-[#f8fafc] hover:text-[#0f172a]"
              >
                Close
              </button>

              {isJobsMode ? (
                <button
                  type="button"
                  onClick={handleComposeNew}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#6366f1] bg-gradient-to-r from-[#6366f1] to-[#0076c0] px-4 text-[13px] font-semibold text-white shadow-md shadow-[#6366f1]/20 transition-all hover:shadow-lg hover:shadow-[#6366f1]/30"
                >
                  <PhoneCall size={16} />
                  New Call
                </button>
              ) : null}

              {isComposeMode && !jobLoading && !job && !jobLoadError && !showSuccessMessage && !showLoader ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowLoader(true);
                    startCalling();
                    setTimeout(() => {
                      setShowLoader(false);
                      setShowSuccessMessage(true);
                    }, 3000);
                  }}
                  disabled={starting || contactPreview.contacts.length < 1}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#6366f1] bg-gradient-to-r from-[#6366f1] to-[#0076c0] px-4 text-[13px] font-semibold text-white shadow-md shadow-[#6366f1]/20 transition-all hover:shadow-lg hover:shadow-[#6366f1]/30 disabled:cursor-not-allowed disabled:border-[#cbd5e1] disabled:bg-[#94a3b8] disabled:shadow-none"
                >
                  {starting ? <Loader2 size={16} className="animate-spin" /> : <PhoneCall size={16} />}
                  Place call · {contactPreview.contacts.length.toLocaleString()}
                </button>
              ) : null}

              {(isComposeMode || isDetailMode) && job ? (
                <button
                  type="button"
                  onClick={handleComposeNew}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#6366f1] bg-gradient-to-r from-[#6366f1] to-[#0076c0] px-4 text-[13px] font-semibold text-white shadow-md shadow-[#6366f1]/20 transition-all hover:shadow-lg hover:shadow-[#6366f1]/30"
                >
                  <PhoneCall size={16} />
                  New Call
                </button>
              ) : null}
            </footer>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
