import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { History, PhoneCall } from 'lucide-react';
import { getStoredBusiness } from '../../../utils/authSessionStorage.js';
import { buildOfferOneLinerFromCampaignMessage } from '../mappers/buildOfferOneLinerFromCampaignMessage.js';
import { mapCampaignLogsToCallContacts } from '../mappers/mapCampaignLogsToCallContacts.js';
import { useFollowupJobsList } from '../hooks/useFollowupJobsList.js';
import AiCallingEntryButton from './AiCallingEntryButton.jsx';
import AiCallingPanel from './AiCallingPanel.jsx';

/** @typedef {'compose' | 'jobs' | 'detail'} PanelMode */

function resolveDefaultBrandName() {
  try {
    const business = getStoredBusiness();
    // Match AppTopNav org label: tenant_name is the organization name users see.
    const name =
      business?.tenant_name
      || business?.tenantName
      || business?.legal_name
      || business?.legalName
      || business?.organization_name
      || business?.organizationName
      || business?.business_name
      || business?.businessName
      || business?.brand_name
      || business?.brandName
      || business?.name
      || '';
    return typeof name === 'string' ? name.trim().slice(0, 80) : '';
  } catch {
    return '';
  }
}

/**
 * Isolated AI Calling UI for campaign status contacts.
 * Assumes caller already passed the allowlist gate (AiCallingMount).
 */
export default function AiCallingFeature({
  campaignId,
  campaignName = '',
  templateId = '',
  whatsappStatus = 'SENT',
  filteredLogs = [],
  messageTemplate = null,
  campaign = null,
}) {
  const [open, setOpen] = useState(false);
  /** @type {[PanelMode, Function]} */
  const [panelMode, setPanelMode] = useState('compose');
  const [focusedJobId, setFocusedJobId] = useState(null);

  const contactPreview = useMemo(
    () => mapCampaignLogsToCallContacts(filteredLogs),
    [filteredLogs],
  );
  const defaultBrandName = useMemo(() => resolveDefaultBrandName(), []);
  const defaultOfferOneLiner = useMemo(
    () => buildOfferOneLinerFromCampaignMessage(messageTemplate, campaign),
    [messageTemplate, campaign],
  );

  const {
    jobs,
    total,
    loading: jobsLoading,
    refresh: refreshJobs,
  } = useFollowupJobsList(campaignId);

  const hasRecentJobs = (total > 0) || (jobs?.length > 0);

  const openCompose = useCallback(() => {
    setPanelMode('compose');
    setFocusedJobId(null);
    setOpen(true);
  }, []);

  const openRecentCalls = useCallback(() => {
    setPanelMode('jobs');
    setFocusedJobId(null);
    setOpen(true);
    refreshJobs({ silent: true });
  }, [refreshJobs]);

  const openJobDetail = useCallback((jobId) => {
    setFocusedJobId(String(jobId));
    setPanelMode('detail');
    setOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setFocusedJobId(null);
    setPanelMode('compose');
    refreshJobs({ silent: true });
  }, [refreshJobs]);

  const handleBackToJobs = useCallback(() => {
    setFocusedJobId(null);
    setPanelMode('jobs');
    refreshJobs({ silent: true });
  }, [refreshJobs]);

  const handleComposeNew = useCallback(() => {
    setFocusedJobId(null);
    setPanelMode('compose');
  }, []);

  const handleJobCreated = useCallback(() => {
    // Stay in compose view (no Back); only list→detail uses Back.
    refreshJobs({ silent: true });
  }, [refreshJobs]);

  return (
    <>
      <div className="mb-3 mt-3 overflow-hidden rounded-xl border border-[#93c5fd]/70 bg-gradient-to-r from-[#eff6ff] via-white to-[#eff6ff]/80 shadow-sm sm:mt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 sm:px-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#93c5fd]/60 bg-white text-[#1d4ed8] shadow-sm">
              <PhoneCall size={16} strokeWidth={2.25} aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold tracking-tight text-[#1e40af]">
                AI follow-up calling
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#667781]">
                Place AI follow-up calls for contacts in the current status filter
                {contactPreview.contacts.length > 0
                  ? ` · ${contactPreview.contacts.length.toLocaleString()} ready`
                  : ''}
                . Results appear here once ready.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {hasRecentJobs ? (
              <button
                type="button"
                onClick={openRecentCalls}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#93c5fd] bg-white px-3 text-[11px] font-semibold text-[#1e40af] transition-colors hover:bg-[#eff6ff] sm:text-[12px]"
              >
                <History size={14} strokeWidth={2.25} className="shrink-0" aria-hidden />
                <span className="truncate">Recent calls</span>
                <span className="rounded-md bg-[#dbeafe] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#1e40af]">
                  {(total || jobs.length).toLocaleString()}
                </span>
              </button>
            ) : null}
            <AiCallingEntryButton
              contactCount={contactPreview.contacts.length}
              onClick={openCompose}
            />
          </div>
        </div>
      </div>

      {typeof document !== 'undefined'
        ? createPortal(
          <AiCallingPanel
            open={open}
            panelMode={panelMode}
            onClose={handleClose}
            campaignId={campaignId}
            campaignName={campaignName}
            templateId={templateId}
            whatsappStatus={whatsappStatus}
            filteredLogs={filteredLogs}
            defaultBrandName={defaultBrandName}
            defaultOfferOneLiner={defaultOfferOneLiner}
            existingJobId={panelMode === 'detail' ? focusedJobId : null}
            jobs={jobs}
            jobsLoading={jobsLoading}
            onRefreshJobs={() => refreshJobs()}
            onOpenJob={openJobDetail}
            onBackToJobs={handleBackToJobs}
            onJobCreated={handleJobCreated}
            onComposeNew={handleComposeNew}
          />,
          document.body,
        )
        : null}
    </>
  );
}
