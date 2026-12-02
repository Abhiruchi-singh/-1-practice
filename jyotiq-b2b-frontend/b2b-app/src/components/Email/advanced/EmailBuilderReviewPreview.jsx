import React, { useMemo } from 'react';
import { useLanguage } from '../../../i18n';
import {
  getPreviewSenderEmail,
  getPreviewSenderLabel,
} from '../create/applyEmailMergeFields';
import EmailBuilderBodyIframe from './EmailBuilderBodyIframe';
import CanvasDeviceToggle from './CanvasDeviceToggle';
import {
  EmailBuilderToolbarRow,
  getDesignToolbarStats,
} from './EmailBuilderToolbar';

function InboxMessageHeader({ templateName, subject, previewEmptyLabel, compact = false }) {
  const fromLabel = getPreviewSenderLabel(templateName);
  const fromEmail = getPreviewSenderEmail(templateName);
  const displaySubject = subject?.trim() || previewEmptyLabel;

  return (
    <div className={`shrink-0 border-b border-[#e9edef] bg-white ${compact ? 'px-3 py-2.5' : 'px-4 py-3.5'}`}>
      <h1
        className={`font-semibold leading-snug text-[#111b21] ${
          compact ? 'text-[14px]' : 'text-[16px]'
        }`}
      >
        {displaySubject}
      </h1>
      <div className={`mt-2 flex items-center gap-2.5 ${compact ? 'mt-1.5' : ''}`}>
        <div
          className={`flex shrink-0 items-center justify-center rounded-md border border-[#bfdbfe] bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] font-bold text-[#1e40af] ${
            compact ? 'h-7 w-7 text-[10px]' : 'h-8 w-8 text-[11px]'
          }`}
        >
          {fromLabel.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold text-[#111b21] ${compact ? 'text-[11px]' : 'text-[12px]'}`}>
            {fromLabel}
          </p>
          <p className={`truncate text-[#64748b] ${compact ? 'text-[9px]' : 'text-[10px]'}`}>
            {fromEmail}
          </p>
        </div>
        <span className="shrink-0 text-[9px] font-medium text-[#94a3b8]">Just now</span>
      </div>
    </div>
  );
}

function DesktopFlatPreview({ templateName, subject, bodyHtml, previewEmptyLabel }) {
  return (
    <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-sm">
      <InboxMessageHeader
        templateName={templateName}
        subject={subject}
        previewEmptyLabel={previewEmptyLabel}
      />
      <div className="bg-[#f8fafc] p-1">
        <EmailBuilderBodyIframe html={bodyHtml} minHeight={400} />
      </div>
    </div>
  );
}

function MobileFlatPreview({ templateName, subject, bodyHtml, previewEmptyLabel }) {
  return (
    <div className="mx-auto w-full max-w-[375px] overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-sm">
      <InboxMessageHeader
        templateName={templateName}
        subject={subject}
        previewEmptyLabel={previewEmptyLabel}
        compact
      />
      <div className="bg-[#f8fafc] p-1">
        <EmailBuilderBodyIframe html={bodyHtml} minHeight={320} />
      </div>
    </div>
  );
}

export default function EmailBuilderReviewPreview({
  design,
  device,
  onDeviceChange,
  templateName,
  subject,
  bodyHtml,
}) {
  const { t } = useLanguage();
  const previewEmptyLabel = t('email.previewEmptySubject');
  const isDesktop = device !== 'mobile';

  const toolbarStats = useMemo(
    () => getDesignToolbarStats(design, device, t),
    [design, device, t],
  );

  const previewProps = {
    templateName,
    subject,
    bodyHtml,
    previewEmptyLabel,
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f0f2f5]">
      <EmailBuilderToolbarRow
        stats={toolbarStats}
        statsLead={t('email.advancedBuilder.reviewPreviewTitle')}
        statsAriaLabel={t('email.advancedBuilder.canvasDesignDetails')}
        controls={<CanvasDeviceToggle device={device} onDeviceChange={onDeviceChange} variant="flat" />}
      />

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar px-4 py-6 md:px-8">
        {isDesktop ? (
          <DesktopFlatPreview {...previewProps} />
        ) : (
          <MobileFlatPreview {...previewProps} />
        )}
      </div>
    </div>
  );
}
