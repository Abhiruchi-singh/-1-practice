import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { emailCreateTemplateHelpStep } from '../../../tour/emailCreateTemplateTour.js';
import EmailSection from '../EmailSection';
import EmailRichTextEditor from './EmailRichTextEditor';
import EmailTemplateVisualEditor from './EmailTemplateVisualEditor';
import EmailVariableActionButtons from './EmailVariableActionButtons';

const inputClass =
  'w-full h-9 px-2.5 bg-[#f0f2f5] border border-transparent rounded-lg text-[12px] text-[#111b21] outline-none focus:border-[#1d4ed8] focus:bg-white transition-colors';
const labelClass = 'text-[12px] font-medium text-[#54656f]';

export default function EmailCreateTemplateForm({
  templateName,
  onTemplateNameChange,
  subject,
  onSubjectChange,
  subjectInputRef,
  bodyHtml,
  onBodyHtmlChange,
  bodyEditorRef,
  saving,
  onSubmit,
  onOpenVariablePicker,
  onOpenVariableGuide,
  formId = 'email-create-template-form',
  bodyEditorMode = 'rich',
  showVariableControls = true,
  bodyStorageReferenceHtml,
  hideDetailsSection = false,
  onBack,
  backLabel,
  headerBadge,
}) {
  const { t } = useLanguage();
  const isVisualMode = bodyEditorMode === 'visual';
  const bodyHint = isVisualMode ? t('email.sectionBodyVisualHint') : t('email.sectionBodyHint');
  const isEditHeader = Boolean(onBack);

  const bodySectionTitle = isEditHeader
    ? `${t('email.sectionBody')} · ${templateName || t('email.fieldTemplateName')}`
    : t('email.sectionBody');

  const bodySectionSubtitle = isEditHeader
    ? [subject, bodyHint].filter(Boolean).join(' · ')
    : bodyHint;

  const bodyHeaderPrefix = isEditHeader ? (
    <button
      type="button"
      onClick={onBack}
      aria-label={backLabel || t('email.backToTemplates')}
      title={backLabel || t('email.backToTemplates')}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/95 bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
    >
      <ArrowLeft size={18} strokeWidth={2} aria-hidden />
    </button>
  ) : null;

  const bodyHeaderSuffix =
    isEditHeader && headerBadge != null ? (
      <span className="shrink-0 rounded-full border border-[#bfdbfe] bg-[#dbeafe] px-3 py-1.5 text-[10px] font-black tabular-nums text-[#1e40af] whitespace-nowrap sm:ml-auto">
        #{headerBadge}
      </span>
    ) : null;

  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="flex w-full min-w-0 flex-col gap-3 pb-24 xl:min-h-full xl:flex-1"
    >
      {!hideDetailsSection ? (
        <EmailSection
          title={t('email.sectionDetails')}
          subtitle={t('email.sectionDetailsHint')}
          tourStepKey={emailCreateTemplateHelpStep.DETAILS}
          dataTour="et-details"
          className="shrink-0"
        >
          <div className="space-y-3">
            <div>
              <label className={labelClass} htmlFor="email-template-name">
                {t('email.fieldTemplateName')}
              </label>
              <input
                id="email-template-name"
                type="text"
                value={templateName}
                onChange={(e) => onTemplateNameChange(e.target.value)}
                placeholder={t('email.placeholderTemplateName')}
                className={`${inputClass} mt-1`}
                maxLength={120}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="email-subject">
                {t('email.fieldSubject')}
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="email-subject"
                  ref={subjectInputRef}
                  type="text"
                  value={subject}
                  onChange={(e) => onSubjectChange(e.target.value)}
                  placeholder={t('email.placeholderSubject')}
                  className={`${inputClass} min-w-0 flex-1`}
                />
                {showVariableControls ? (
                  <EmailVariableActionButtons
                    className="shrink-0 sm:justify-end"
                    guideLabelKey="subjectHowToUseVariable"
                    onOpenGuide={() => onOpenVariableGuide?.('subject')}
                    onAddVariable={() => onOpenVariablePicker?.('subject')}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </EmailSection>
      ) : null}

      <EmailSection
        title={bodySectionTitle}
        subtitle={bodySectionSubtitle}
        headerPrefix={bodyHeaderPrefix}
        headerSuffix={bodyHeaderSuffix}
        tourStepKey={isEditHeader ? undefined : emailCreateTemplateHelpStep.BODY}
        dataTour="et-body"
        fillHeight
      >
        {isVisualMode ? (
          <EmailTemplateVisualEditor
            ref={bodyEditorRef}
            id="email-body-visual"
            value={bodyHtml}
            onChange={onBodyHtmlChange}
            storageReferenceHtml={bodyStorageReferenceHtml}
            fillAvailableHeight
            onAddVariable={
              showVariableControls ? () => onOpenVariablePicker?.('body') : undefined
            }
            onOpenVariableGuide={
              showVariableControls ? () => onOpenVariableGuide?.('body') : undefined
            }
          />
        ) : (
          <EmailRichTextEditor
            ref={bodyEditorRef}
            id="email-body"
            value={bodyHtml}
            onChange={onBodyHtmlChange}
            placeholder={t('email.placeholderBody')}
            fillAvailableHeight
            onAddVariable={
              showVariableControls ? () => onOpenVariablePicker?.('body') : undefined
            }
            onOpenVariableGuide={
              showVariableControls ? () => onOpenVariableGuide?.('body') : undefined
            }
          />
        )}
      </EmailSection>
    </form>
  );
}
