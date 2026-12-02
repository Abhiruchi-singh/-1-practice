import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Loader2, Mail, Monitor, Smartphone } from 'lucide-react';
import {
  getEmailTemplate,
  getTemplateId,
  getTemplateName,
  getTemplateSubject,
  getTemplateVariables,
} from '../../../../services/emailService';
import EmailDesktopMonitorFrame from '../../create/EmailDesktopMonitorFrame';
import EmailMobileFrame from '../../create/EmailMobileFrame';
import {
  EmailDesktopPreviewContent,
  EmailMobilePreviewContent,
} from '../../create/EmailPreviewContent';
import { applyEmailMergeFields } from '../../create/applyEmailMergeFields';
import { buildPreviewMergeValues } from '../../emailUtils';
import EmailBuilderBodyIframe from '../../advanced/EmailBuilderBodyIframe';

const DEVICE_TOGGLE_CLASS = (active) =>
  `flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors ${
    active
      ? 'bg-white text-[#1e40af] shadow-sm ring-1 ring-[#bfdbfe]'
      : 'text-[#667781] hover:bg-white/60 hover:text-[#111b21]'
  }`;

const isFullHtmlDocument = (html) => {
  const trimmed = String(html ?? '').trim();
  return /<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
};

const buildExampleMergeMap = (template, campaignVariables) => {
  const names = getTemplateVariables(template);
  const map = {};

  if (campaignVariables && typeof campaignVariables === 'object' && !Array.isArray(campaignVariables)) {
    Object.entries(campaignVariables).forEach(([key, value]) => {
      if (key) map[key] = String(value ?? '').trim();
    });
  }

  const examples = Array.isArray(template?.examples) ? template.examples : [];
  names.forEach((name, index) => {
    if (map[name]) return;
    const example = examples[index];
    if (example != null && String(example).trim()) {
      map[name] = String(example).trim();
    }
  });

  return { names, map };
};

/**
 * Template preview panel for email campaign detail — loads template by id and
 * shows desktop/mobile inbox-style preview (iframe for full HTML documents).
 */
export default function EmailCampaignTemplatePreviewPanel({
  templateId,
  campaignVariables,
  ct,
  previewEmptyLabel,
}) {
  const [device, setDevice] = useState('desktop');
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(Boolean(templateId));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!templateId) return undefined;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;

      (async () => {
        setLoading(true);
        setError('');
        setTemplate(null);
        try {
          const loaded = await getEmailTemplate(templateId);
          if (cancelled) return;
          setTemplate(loaded);
        } catch (err) {
          if (cancelled) return;
          setTemplate(null);
          setError(
            err?.message ||
              ct('templateLoadError', 'Failed to load the email template'),
          );
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [templateId, ct]);

  const { names: variableNames, map: globalVariableValues } = useMemo(
    () => (template ? buildExampleMergeMap(template, campaignVariables) : { names: [], map: {} }),
    [template, campaignVariables],
  );

  const rawSubject = template ? getTemplateSubject(template) : '';
  const rawBody = String(template?.bodyHtml ?? template?.body_html ?? template?.body ?? '').trim();

  const subject = useMemo(
    () => applyEmailMergeFields(rawSubject, variableNames, buildPreviewMergeValues(variableNames, globalVariableValues, { name: 'Recipient' })),
    [rawSubject, variableNames, globalVariableValues],
  );

  const bodyHtml = useMemo(
    () => applyEmailMergeFields(rawBody, variableNames, buildPreviewMergeValues(variableNames, globalVariableValues, { name: 'Recipient' })),
    [rawBody, variableNames, globalVariableValues],
  );

  const templateName = template ? getTemplateName(template) : '';
  const resolvedTemplateId = template ? getTemplateId(template) : templateId;
  const useIframe = isFullHtmlDocument(rawBody);
  const isDesktop = device === 'desktop';

  if (!templateId) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f0f2f5] text-[#8696a0]">
          <Mail size={22} aria-hidden />
        </div>
        <p className="text-[13px] font-semibold text-[#111b21]">
          {ct('templateMissing', 'No template linked')}
        </p>
        <p className="mt-1 max-w-sm text-[12px] text-[#667781]">
          {ct(
            'templateMissingSubtitle',
            'This campaign does not have a template id, so a preview cannot be shown.',
          )}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
        <p className="mt-3 text-[12px] font-medium text-[#667781]">
          {ct('templateLoading', 'Loading template…')}
        </p>
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <FileText size={22} aria-hidden />
        </div>
        <p className="text-[13px] font-semibold text-[#111b21]">
          {ct('templateUnavailable', 'Template unavailable')}
        </p>
        <p className="mt-1 max-w-sm text-[12px] text-[#667781]">
          {error || ct('templateUnavailableSubtitle', 'Could not load this template for preview.')}
        </p>
        <p className="mt-2 text-[11px] font-medium text-[#8696a0]">
          {ct('template', 'Template')}: {templateId}
        </p>
      </div>
    );
  }

  const contentProps = {
    templateName,
    subject,
    bodyHtml,
    previewEmptyLabel:
      previewEmptyLabel || ct('previewEmptySubject', 'No subject'),
    toEmail: 'customer@example.com',
    toName: 'Recipient',
  };

  return (
    <div className="space-y-4 pt-4 sm:pt-5">
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {ct('templateUsed', 'Template used')}
            </p>
            <p className="mt-1 truncate text-[15px] font-semibold text-[#111b21]">
              {templateName}
            </p>
            <p className="mt-1 text-[12px] text-[#667781]">
              <span className="font-medium text-[#8696a0]">{ct('templateId', 'Template ID')}:</span>{' '}
              <span className="font-semibold text-[#111b21]">{resolvedTemplateId ?? '—'}</span>
            </p>
            <p className="mt-1 line-clamp-2 text-[12px] text-[#3b4a54]">
              <span className="font-medium text-[#8696a0]">{ct('templateSubject', 'Subject')}:</span>{' '}
              {subject || previewEmptyLabel || '—'}
            </p>
          </div>

          <div
            className="flex shrink-0 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-0.5 self-start"
            role="tablist"
            aria-label={ct('previewDeviceLabel', 'Preview device')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isDesktop}
              className={DEVICE_TOGGLE_CLASS(isDesktop)}
              onClick={() => setDevice('desktop')}
            >
              <Monitor size={14} className="shrink-0" />
              <span>{ct('previewDesktop', 'Desktop')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isDesktop}
              className={DEVICE_TOGGLE_CLASS(!isDesktop)}
              onClick={() => setDevice('mobile')}
            >
              <Smartphone size={14} className="shrink-0" />
              <span>{ct('previewMobile', 'Mobile')}</span>
            </button>
          </div>
        </div>

        {variableNames.length > 0 ? (
          <div className="mt-3 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-[#1e40af]">
              {ct('templateVariables', 'Variables')}
            </p>
            <p className="mt-1 text-[11px] text-[#1e3a8a]">
              {variableNames.map((v) => `{{${v}}}`).join(', ')}
            </p>
          </div>
        ) : null}
      </div>

      <div
        className={`overflow-hidden rounded-xl border border-[#e9edef] ${
          isDesktop ? 'bg-white' : 'bg-[#f0f2f5]'
        }`}
      >
        <div className="flex w-full min-w-0 flex-col items-center px-3 pb-5 pt-4 sm:px-5 sm:pt-5">
          {useIframe ? (
            <div
              className={`w-full min-w-0 overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm ${
                isDesktop ? 'max-w-3xl' : 'max-w-[min(360px,100%)]'
              }`}
            >
              <div className="border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2">
                <p className="truncate text-[12px] font-semibold text-[#111b21]">
                  {subject || previewEmptyLabel || '—'}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[#8696a0]">
                  {templateName}
                </p>
              </div>
              <div className="bg-white p-2 sm:p-3">
                <EmailBuilderBodyIframe
                  html={bodyHtml}
                  title={templateName || 'Email template preview'}
                  minHeight={isDesktop ? 360 : 420}
                />
              </div>
            </div>
          ) : (
            <div
              className={`w-full min-w-0 shrink-0 ${
                isDesktop ? 'max-w-3xl' : 'max-w-[min(280px,100%)]'
              }`}
            >
              {isDesktop ? (
                <EmailDesktopMonitorFrame fitViewport={false}>
                  <div className="h-[min(520px,70vh)]">
                    <EmailDesktopPreviewContent {...contentProps} />
                  </div>
                </EmailDesktopMonitorFrame>
              ) : (
                <EmailMobileFrame>
                  <EmailMobilePreviewContent {...contentProps} />
                </EmailMobileFrame>
              )}
            </div>
          )}
        </div>

        <p className="border-t border-[#e9edef] bg-[#fafbfc] px-3 py-2 text-center text-[10px] text-[#8696a0]">
          {ct(
            'templatePreviewHint',
            'Preview uses sample merge values — live sends use each recipient’s data.',
          )}
        </p>
      </div>
    </div>
  );
}
