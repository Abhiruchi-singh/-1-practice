import React from 'react';
import { ChevronLeft, MoreHorizontal, Star } from 'lucide-react';
import { getPreviewSenderEmail, getPreviewSenderLabel } from './applyEmailMergeFields';
import EmailMobileStatusBar from './EmailMobileStatusBar';

const EMPTY_BODY_PLACEHOLDER = (
  <div className="flex flex-col items-center justify-center py-8 text-center">
    <p className="text-[12px] font-medium text-[#8696a0]">Your email body will appear here</p>
    <p className="mt-1 text-[10px] text-[#aebac1]">Add HTML in the editor to see a live preview</p>
  </div>
);

function EmailBodyHtml({ html, className = '' }) {
  if (!html?.trim()) return EMPTY_BODY_PLACEHOLDER;

  return (
    <div
      className={`email-live-preview-body text-[12px] leading-relaxed text-[#111b21] [&_a]:text-[#1d4ed8] [&_h1]:text-[15px] [&_h1]:font-semibold [&_h2]:text-[14px] [&_h2]:font-semibold [&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:pl-4 ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Desktop webmail-style reading pane (inside monitor screen). */
export function EmailDesktopPreviewContent({
  templateName,
  subject,
  bodyHtml,
  previewEmptyLabel,
  toEmail,
  toName,
}) {
  const fromLabel = getPreviewSenderLabel(templateName);
  const fromEmail = getPreviewSenderEmail(templateName);
  const displaySubject = subject?.trim() || previewEmptyLabel;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#eceff3]">
      {/* Browser chrome */}
      <div className="shrink-0 border-b border-[#d8dee6] bg-gradient-to-b from-[#e8ecf1] to-[#dfe4ea] px-2.5 pt-2 pb-2">
        <div className="mb-2 flex items-center gap-1.5">
          <span className="h-[9px] w-[9px] rounded-full bg-[#ff5f57] shadow-[inset_0_-1px_1px_rgba(0,0,0,0.15)]" />
          <span className="h-[9px] w-[9px] rounded-full bg-[#febc2e] shadow-[inset_0_-1px_1px_rgba(0,0,0,0.12)]" />
          <span className="h-[9px] w-[9px] rounded-full bg-[#28c840] shadow-[inset_0_-1px_1px_rgba(0,0,0,0.12)]" />
        </div>
        <div className="flex h-7 items-center gap-1.5 rounded-lg border border-[#c5cdd8] bg-white px-2.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]">
          <span className="min-w-0 truncate text-[9px] font-medium text-[#475569]">
            <span className="font-semibold text-[#16a34a]">https://</span>
            mail.preview/inbox
          </span>
        </div>
      </div>

      {/* Mail app toolbar */}
      <div className="shrink-0 flex items-center gap-2.5 border-b border-[#e2e8f0] bg-white px-3 py-2 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] text-[11px] font-bold text-[#1e40af] shadow-sm">
          {fromLabel.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-[#111b21]">{fromLabel}</p>
          <p className="truncate text-[9px] text-[#64748b]">{fromEmail}</p>
        </div>
        <span className="shrink-0 rounded-md bg-[#f1f5f9] px-1.5 py-0.5 text-[8px] font-medium text-[#64748b]">
          Just now
        </span>
      </div>

      {/* Message */}
      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar bg-[#f8fafc]">
        <div className="border-b border-[#e9edef] bg-white px-3.5 py-3 shadow-sm">
          <h1 className="text-[14px] font-semibold leading-snug tracking-tight text-[#111b21]">
            {displaySubject}
          </h1>
          <p className="mt-1.5 text-[9px] text-[#64748b]">
            To:{' '}
            <span className="font-medium text-[#334155]">
              {toName ? `${toName} <${toEmail || 'customer@example.com'}>` : toEmail || 'customer@example.com'}
            </span>
          </p>
        </div>
        <div className="mx-2.5 my-2.5 rounded-lg border border-[#e9edef] bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <EmailBodyHtml html={bodyHtml} />
        </div>
      </div>
    </div>
  );
}

/** Mobile mail app reading view (inside phone frame). */
export function EmailMobilePreviewContent({
  templateName,
  subject,
  bodyHtml,
  previewEmptyLabel,
}) {
  const fromLabel = getPreviewSenderLabel(templateName);
  const displaySubject = subject?.trim() || previewEmptyLabel;

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <EmailMobileStatusBar />

      {/* Nav */}
      <div className="shrink-0 flex items-center gap-1 border-b border-[#f0f2f5] px-2 py-1.5">
        <button type="button" className="flex h-7 w-7 items-center justify-center text-[#1d4ed8]" aria-hidden>
          <ChevronLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-[#111b21]">{fromLabel}</p>
        </div>
        <Star size={16} className="shrink-0 text-[#94a3b8]" />
        <MoreHorizontal size={16} className="shrink-0 text-[#94a3b8]" />
      </div>

      {/* Subject + meta */}
      <div className="shrink-0 border-b border-[#f0f2f5] px-3 py-2">
        <h1 className="text-[14px] font-bold leading-snug text-[#111b21]">{displaySubject}</h1>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[11px] font-bold text-[#1e40af]">
            {fromLabel.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[#111b21]">{fromLabel}</p>
            <p className="text-[9px] text-[#64748b]">to me · Just now</p>
          </div>
        </div>
      </div>

      {/* Body — bottom padding clears home indicator */}
      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar px-3 py-3 pb-5">
        <EmailBodyHtml html={bodyHtml} className="text-[11px]" />
      </div>
    </div>
  );
}
