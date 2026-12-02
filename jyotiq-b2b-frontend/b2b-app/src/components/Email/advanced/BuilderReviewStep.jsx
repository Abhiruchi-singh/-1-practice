import React, { useCallback, useId, useMemo, useState } from 'react';
import { ChevronLeft, ClipboardCheck, Loader2, Save } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { applyEmailMergeFields } from '../create/applyEmailMergeFields';
import { compileEmailHtml } from './compileEmailHtml';
import EmailBuilderReviewPreview from './EmailBuilderReviewPreview';
import {
  BuilderFooterNavBackButton,
  BuilderFooterNavDivider,
  BuilderFooterNavPrimaryButton,
  BuilderFooterNavShell,
  BuilderFooterNavStepper,
} from './BuilderFooterNav';

const inputClass =
  'w-full rounded-lg border bg-[#fafbfc] px-3 py-2.5 text-[13px] text-[#111b21] outline-none transition-colors placeholder:text-[#94a3b8] focus:bg-white focus:ring-2 focus:ring-[#bfdbfe]/50';

const inputErrorClass = 'border-[#fca5a5] focus:border-[#dc2626] focus:ring-[#fecaca]/60';
const inputOkClass = 'border-[#e5e7eb] focus:border-[#1d4ed8]';

function RequiredFieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-center gap-0.5 text-[12px] font-semibold text-[#374151]">
      <span>{children}</span>
      <span className="text-[#dc2626]" aria-hidden>
        *
      </span>
    </label>
  );
}

export default function BuilderReviewStep({
  templateName,
  onTemplateNameChange,
  subject,
  onSubjectChange,
  design,
  variables,
  exampleValues,
  device,
  onDeviceChange,
  onBackToEditor,
  onSave,
  saving,
  isEdit,
}) {
  const { t } = useLanguage();
  const nameId = useId();
  const subjectId = useId();
  const [fieldErrors, setFieldErrors] = useState({ templateName: '', subject: '' });

  const rawPreviewHtml = useMemo(() => compileEmailHtml(design), [design]);

  const previewHtml = useMemo(
    () => applyEmailMergeFields(rawPreviewHtml, variables, exampleValues),
    [rawPreviewHtml, variables, exampleValues],
  );

  const displaySubject = useMemo(
    () => applyEmailMergeFields(subject, variables, exampleValues),
    [subject, variables, exampleValues],
  );

  const saveLabel = isEdit
    ? t('email.advancedBuilder.reviewUpdate')
    : t('email.advancedBuilder.createTemplate');

  const validate = useCallback(() => {
    const errors = {
      templateName: '',
      subject: '',
    };
    if (!templateName.trim()) {
      errors.templateName = t('email.advancedBuilder.reviewErrorTemplateName');
    }
    if (!subject.trim()) {
      errors.subject = t('email.advancedBuilder.reviewErrorSubject');
    }
    setFieldErrors(errors);
    return !errors.templateName && !errors.subject;
  }, [templateName, subject, t]);

  const handleSaveClick = useCallback(() => {
    if (!validate()) return;
    onSave();
  }, [validate, onSave]);

  const handleNameChange = (value) => {
    onTemplateNameChange(value);
    if (fieldErrors.templateName && value.trim()) {
      setFieldErrors((prev) => ({ ...prev, templateName: '' }));
    }
  };

  const handleSubjectChange = (value) => {
    onSubjectChange(value);
    if (fieldErrors.subject && value.trim()) {
      setFieldErrors((prev) => ({ ...prev, subject: '' }));
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f0f2f5]">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <EmailBuilderReviewPreview
            design={design}
            device={device}
            onDeviceChange={onDeviceChange}
            templateName={templateName}
            subject={displaySubject}
            bodyHtml={previewHtml}
          />
        </main>

        <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border-[#e5e7eb] bg-[#f3f4f6]">
          <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar bg-white p-4 sm:p-5">
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
                <ClipboardCheck size={20} strokeWidth={2} aria-hidden />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#111b21]">
                  {t('email.advancedBuilder.reviewTitle')}
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">
                  {t('email.advancedBuilder.reviewSubtitle')}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#94a3b8]">
                {t('email.advancedBuilder.reviewDetailsSection')}
              </p>

              <div>
                <RequiredFieldLabel htmlFor={nameId}>{t('email.fieldTemplateName')}</RequiredFieldLabel>
                <input
                  id={nameId}
                  type="text"
                  className={`${inputClass} ${fieldErrors.templateName ? inputErrorClass : inputOkClass}`}
                  value={templateName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={t('email.placeholderTemplateName')}
                  maxLength={120}
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.templateName)}
                  aria-describedby={fieldErrors.templateName ? `${nameId}-error` : undefined}
                />
                {fieldErrors.templateName ? (
                  <p id={`${nameId}-error`} className="mt-1.5 text-[11px] font-medium text-[#dc2626]">
                    {fieldErrors.templateName}
                  </p>
                ) : null}
              </div>

              <div className="space-y-3 border-t border-[#e5e7eb] pt-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#94a3b8]">
                  {t('email.advancedBuilder.reviewEmailSubjectSection')}
                </p>
                <div>
                  <RequiredFieldLabel htmlFor={subjectId}>
                    {t('email.advancedBuilder.reviewFieldSubject')}
                  </RequiredFieldLabel>
                  <input
                    id={subjectId}
                    type="text"
                    className={`${inputClass} ${fieldErrors.subject ? inputErrorClass : inputOkClass}`}
                    value={subject}
                    onChange={(e) => handleSubjectChange(e.target.value)}
                    placeholder={t('email.advancedBuilder.reviewSubjectPlaceholder')}
                    autoComplete="off"
                    aria-invalid={Boolean(fieldErrors.subject)}
                    aria-describedby={
                      fieldErrors.subject
                        ? `${subjectId}-error ${subjectId}-hint`
                        : `${subjectId}-hint`
                    }
                  />
                  {fieldErrors.subject ? (
                    <p id={`${subjectId}-error`} className="mt-1.5 text-[11px] font-medium text-[#dc2626]">
                      {fieldErrors.subject}
                    </p>
                  ) : null}
                  <p id={`${subjectId}-hint`} className="mt-1.5 text-[11px] leading-relaxed text-[#8696a0]">
                    {t('email.advancedBuilder.reviewSubjectHint')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <BuilderFooterNavShell
            surface="panel"
            aria-label={t('email.advancedBuilder.footerNavLabel')}
          >
            <BuilderFooterNavBackButton onClick={onBackToEditor} disabled={saving}>
              <ChevronLeft size={14} aria-hidden />
              {t('email.advancedBuilder.backToEditor')}
            </BuilderFooterNavBackButton>
            <BuilderFooterNavDivider />
            <BuilderFooterNavStepper
              currentStep={2}
              stepLabels={[
                t('email.advancedBuilder.stepDesign'),
                t('email.advancedBuilder.stepReview'),
              ]}
            />
            <BuilderFooterNavDivider />
            <BuilderFooterNavPrimaryButton onClick={handleSaveClick} disabled={saving}>
              {saving ? (
                <Loader2 size={13} className="animate-spin" aria-hidden />
              ) : (
                <Save size={13} strokeWidth={2.25} aria-hidden />
              )}
              {saving ? t('email.advancedBuilder.saving') : saveLabel}
            </BuilderFooterNavPrimaryButton>
          </BuilderFooterNavShell>
        </aside>
      </div>
    </div>
  );
}
