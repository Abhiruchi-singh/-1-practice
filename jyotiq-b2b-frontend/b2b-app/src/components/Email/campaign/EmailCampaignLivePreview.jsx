import React, { useMemo, useState } from 'react';
import { Mail, Monitor, Smartphone } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import EmailDesktopMonitorFrame from '../create/EmailDesktopMonitorFrame';
import EmailMobileFrame from '../create/EmailMobileFrame';
import { EmailDesktopPreviewContent, EmailMobilePreviewContent } from '../create/EmailPreviewContent';
import { applyEmailMergeFields } from '../create/applyEmailMergeFields';
import { buildPreviewMergeValues } from '../emailUtils';
import { getTemplateName, getTemplateSubject } from '../../../services/emailService';
import { EMAIL_CAMPAIGN_PREVIEW_RAIL_CLASS } from '../create/emailPreviewRailClasses';
import EmailCampaignTourHelpButton from '../../../tour/EmailCampaignTourHelpButton.jsx';
import { emailCampaignHelpStep } from '../../../tour/emailCampaignTour.js';

const DEVICE_TOGGLE_CLASS = (active) =>
  `flex h-8 items-center justify-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:text-[11px] ${
    active
      ? 'bg-white text-[#1e40af] shadow-sm ring-1 ring-[#bfdbfe]'
      : 'text-[#667781] hover:text-[#111b21] hover:bg-white/60'
  }`;

export default function EmailCampaignLivePreview({
  template,
  globalVariableNames = [],
  globalVariableValues = {},
  toEmail,
  toName,
  setCurrentStep,
}) {
  const { t } = useLanguage();
  const [device, setDevice] = useState('desktop');

  const exampleValues = useMemo(
    () =>
      buildPreviewMergeValues(globalVariableNames, globalVariableValues, {
        name: toName,
        toName,
      }),
    [globalVariableNames, globalVariableValues, toName],
  );

  const rawSubject = template ? getTemplateSubject(template) : '';
  const rawBody = String(template?.bodyHtml ?? template?.body_html ?? '').trim();

  const subject = useMemo(
    () => applyEmailMergeFields(rawSubject, globalVariableNames, exampleValues),
    [rawSubject, globalVariableNames, exampleValues],
  );

  const bodyHtml = useMemo(
    () => applyEmailMergeFields(rawBody, globalVariableNames, exampleValues),
    [rawBody, globalVariableNames, exampleValues],
  );

  const templateName = template ? getTemplateName(template) : '';
  const hasTemplate = !!template;
  const isDesktop = device === 'desktop';

  const contentProps = {
    templateName,
    subject,
    bodyHtml,
    previewEmptyLabel: t('email.previewEmptySubject'),
    toEmail: String(toEmail || '').trim() || 'customer@example.com',
    toName: String(toName || '').trim() || 'Recipient',
  };

  return (
    <aside className={EMAIL_CAMPAIGN_PREVIEW_RAIL_CLASS} aria-label={t('email.previewTitle')} data-tour="ec-preview">
      <div
        className="flex min-h-[72px] shrink-0 items-center border-b border-[#e9edef] px-4 py-2.5"
        style={{
          background: 'linear-gradient(to bottom, #f8fafc, #f1f5f9)',
          boxShadow: '0 1px 4px rgba(30,64,175,0.06)',
        }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">
            {t('email.campaign.previewTitle', 'Email preview')}
          </p>
          <p className="mt-0.5 truncate text-[11px] leading-tight text-[#667781]">
            {t('email.campaign.previewSubtitle', 'Exactly what your audience will see')}
          </p>
        </div>
        {setCurrentStep ? (
          <EmailCampaignTourHelpButton
            stepKey={emailCampaignHelpStep.PREVIEW}
            setCurrentStep={setCurrentStep}
            className="shrink-0"
          />
        ) : null}
      </div>

      {hasTemplate && (
        <div className="flex shrink-0 items-center justify-end border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2">
          <div
            className="flex rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-0.5"
            role="tablist"
            aria-label={t('email.previewDeviceLabel')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isDesktop}
              className={DEVICE_TOGGLE_CLASS(isDesktop)}
              onClick={() => setDevice('desktop')}
            >
              <Monitor size={14} className="shrink-0" />
              <span>{t('email.previewDesktop')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={device === 'mobile'}
              className={DEVICE_TOGGLE_CLASS(device === 'mobile')}
              onClick={() => setDevice('mobile')}
            >
              <Smartphone size={14} className="shrink-0" />
              <span>{t('email.previewMobile')}</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain custom-scrollbar ${
          hasTemplate ? (isDesktop ? 'bg-white' : 'bg-[#f0f2f5]') : 'flex flex-col items-center justify-center px-4'
        }`}
      >
        {hasTemplate ? (
          <div className="flex w-full min-w-0 flex-col items-center px-3 pb-6 pt-4 sm:px-4 sm:pt-5">
            <div
              className={`w-full min-w-0 shrink-0 ${isDesktop ? 'max-w-full' : 'max-w-[min(280px,100%)]'}`}
            >
              {isDesktop ? (
                <EmailDesktopMonitorFrame fitViewport>
                  <EmailDesktopPreviewContent {...contentProps} />
                </EmailDesktopMonitorFrame>
              ) : (
                <EmailMobileFrame>
                  <EmailMobilePreviewContent {...contentProps} />
                </EmailMobileFrame>
              )}
            </div>
          </div>
        ) : (
          <div className="flex max-w-[240px] flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1d4ed8]">
              <Mail size={24} aria-hidden />
            </div>
            <p className="text-[12px] font-semibold text-[#667781]">
              {t('email.campaign.previewEmpty', 'Select a template in step 1 to preview your email')}
            </p>
          </div>
        )}
      </div>

      {hasTemplate && (
        <p className="shrink-0 border-t border-[#e9edef] bg-[#fafbfc] px-3 py-2 text-center text-[10px] text-[#8696a0]">
          {t('email.previewFooterHint')}
        </p>
      )}
    </aside>
  );
}
