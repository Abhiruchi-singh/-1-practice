import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import EmailTourHelpButton from '../../../tour/EmailTourHelpButton.jsx';
import { emailCreateTemplateHelpStep } from '../../../tour/emailCreateTemplateTour.js';
import EmailDesktopMonitorFrame from './EmailDesktopMonitorFrame';
import EmailMobileFrame from './EmailMobileFrame';
import { EmailDesktopPreviewContent, EmailMobilePreviewContent } from './EmailPreviewContent';
import { EMAIL_CREATE_PREVIEW_RAIL_CLASS } from './emailPreviewRailClasses';

const DEVICE_TOGGLE_CLASS = (active) =>
  `flex h-8 items-center justify-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:text-[11px] ${
    active
      ? 'bg-white text-[#1e40af] shadow-sm ring-1 ring-[#bfdbfe]'
      : 'text-[#667781] hover:text-[#111b21] hover:bg-white/60'
  }`;

export default function EmailTemplateLivePreview({
  device,
  onDeviceChange,
  templateName,
  subject,
  bodyHtml,
}) {
  const { t } = useLanguage();
  const emptySubject = t('email.previewEmptySubject');

  const contentProps = {
    templateName,
    subject,
    bodyHtml,
    previewEmptyLabel: emptySubject,
  };

  const isDesktop = device === 'desktop' || device === 'laptop';

  return (
    <aside
      className={EMAIL_CREATE_PREVIEW_RAIL_CLASS}
      aria-label={t('email.previewTitle')}
      data-tour="et-preview"
    >
      <div
        className="flex shrink-0 items-center justify-between gap-2 border-b border-[#e9edef] px-3 py-2.5 sm:gap-3 sm:px-4"
        style={{
          background: 'linear-gradient(to bottom, #f8fafc, #f1f5f9)',
          boxShadow: '0 1px 4px rgba(30,64,175,0.06)',
        }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">
            {t('email.previewTitle')}
          </p>
          <p className="mt-0.5 hidden truncate text-[11px] leading-tight text-[#667781] sm:block">
            {t('email.previewSubtitle')}
          </p>
        </div>

        <EmailTourHelpButton stepKey={emailCreateTemplateHelpStep.PREVIEW} />

        <div
          className="flex shrink-0 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-0.5"
          role="tablist"
          aria-label={t('email.previewDeviceLabel')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={isDesktop}
            className={DEVICE_TOGGLE_CLASS(isDesktop)}
            onClick={() => onDeviceChange('desktop')}
          >
            <Monitor size={14} className="shrink-0" />
            <span>{t('email.previewDesktop')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={device === 'mobile'}
            className={DEVICE_TOGGLE_CLASS(device === 'mobile')}
            onClick={() => onDeviceChange('mobile')}
          >
            <Smartphone size={14} className="shrink-0" />
            <span>{t('email.previewMobile')}</span>
          </button>
        </div>
      </div>

      {/* Scroll from top so Dynamic Island / status bar are never clipped on zoom */}
      <div
        className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain custom-scrollbar ${
          isDesktop ? 'bg-white' : 'bg-[#f0f2f5]'
        }`}
      >
        <div className="flex w-full min-w-0 flex-col items-center px-3 pb-6 pt-4 sm:px-4 sm:pt-5">
          <div
            className={`w-full min-w-0 shrink-0 ${
              isDesktop ? 'max-w-full' : 'max-w-[min(280px,100%)]'
            }`}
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
      </div>

      <p className="shrink-0 border-t border-[#e9edef] bg-[#fafbfc] px-3 py-2 text-center text-[10px] text-[#8696a0]">
        {t('email.previewFooterHint')}
      </p>
    </aside>
  );
}
