import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import emailService from '../../services/emailService';
import { getMetaExampleValueForAttribute } from '../../utils/templateAttributes';
import {
  destroyEmailCreateTemplateTour,
  startFullEmailCreateTemplateTour,
  useEmailCreateTemplateTourAutostart,
} from '../../tour/emailCreateTemplateTour.js';
import { extractEmailVariables } from './emailUtils';
import { isEmailEditorEmpty, normalizeEmailHtml } from './create/emailRichTextUtils';
import EmailCreateTemplateForm from './create/EmailCreateTemplateForm';
import EmailTemplateLivePreview from './create/EmailTemplateLivePreview';
import EmailVariablePickerModal from './create/EmailVariablePickerModal';
import EmailVariableGuideModal from './create/EmailVariableGuideModal';
import EmailFloatingSaveNav from './create/EmailFloatingSaveNav';

const EMAIL_FLOW_STEPS = [{ id: 1 }, { id: 2 }, { id: 3 }];

export default function EmailCreateTemplate() {
  const { t, language } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const et = useCallback((key) => t(`email.createForm.${key}`), [t]);

  const [templateName, setTemplateName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [variablePickerTarget, setVariablePickerTarget] = useState(null);
  const [variableGuideTarget, setVariableGuideTarget] = useState(null);

  const subjectInputRef = useRef(null);
  const bodyEditorRef = useRef(null);

  const variables = useMemo(
    () => extractEmailVariables(subject, bodyHtml),
    [subject, bodyHtml],
  );

  const buildExamplesForVariables = useCallback(
    () =>
      variables.map((varName) =>
        String(getMetaExampleValueForAttribute({ attrKey: varName }) ?? '').trim(),
      ),
    [variables],
  );

  const nameFilled = Boolean(templateName.trim());
  const subjectFilled = Boolean(subject.trim());
  const bodyFilled = !isEmailEditorEmpty(bodyHtml);

  const flowStep = useMemo(() => {
    if (!nameFilled || !subjectFilled) return 1;
    if (!bodyFilled) return 2;
    return 3;
  }, [nameFilled, subjectFilled, bodyFilled]);

  const saveEnabled = nameFilled && subjectFilled && bodyFilled;

  const floatingHint = useMemo(() => {
    if (!nameFilled) return et('hintEnterName');
    if (!subjectFilled) return et('hintEnterSubject');
    if (!bodyFilled) return et('hintWriteBody');
    return '';
  }, [nameFilled, subjectFilled, bodyFilled, et]);

  useEmailCreateTemplateTourAutostart(t, language);

  useEffect(() => {
    destroyEmailCreateTemplateTour();
  }, [language]);

  useEffect(() => () => destroyEmailCreateTemplateTour(), []);

  const openVariablePicker = useCallback((target) => {
    setVariablePickerTarget(target);
  }, []);

  const insertIntoSubject = useCallback(
    (token) => {
      const input = subjectInputRef.current;
      const text = subject;
      const start = input?.selectionStart ?? text.length;
      const end = input?.selectionEnd ?? start;
      const next = text.slice(0, start) + token + text.slice(end);
      setSubject(next);
      requestAnimationFrame(() => {
        if (!input) return;
        input.focus();
        const pos = start + token.length;
        input.setSelectionRange(pos, pos);
      });
    },
    [subject],
  );

  const handleVariableAttributeSelect = useCallback(
    (attr) => {
      const token = String(attr?.placeholder || '').trim();
      if (!token || !variablePickerTarget) return;

      if (variablePickerTarget === 'subject') {
        insertIntoSubject(token);
      } else if (variablePickerTarget === 'body') {
        bodyEditorRef.current?.insertText(token);
      }
    },
    [variablePickerTarget, insertIntoSubject],
  );

  const handleSubmit = useCallback(
    async (e) => {
      e?.preventDefault?.();
      const name = templateName.trim();
      const subj = subject.trim();
      const body = normalizeEmailHtml(bodyHtml);

      if (!name || !subj || !body || isEmailEditorEmpty(body)) {
        toast.error(t('email.validationRequired'));
        return;
      }

      try {
        setSaving(true);
        await emailService.createEmailTemplate({
          templateName: name,
          subject: subj,
          bodyHtml: body,
          variables,
          examples: buildExamplesForVariables(),
        });
        toast.success(t('email.createSuccess'));
        navigate('/dashboard/email/templates');
      } catch (err) {
        toast.error(err?.message || t('email.createError'));
      } finally {
        setSaving(false);
      }
    },
    [
      templateName,
      subject,
      bodyHtml,
      variables,
      buildExamplesForVariables,
      toast,
      t,
      navigate,
    ],
  );

  const triggerSave = useCallback(() => {
    const form = document.getElementById('email-create-template-form');
    if (form?.requestSubmit) {
      form.requestSubmit();
    } else {
      handleSubmit();
    }
  }, [handleSubmit]);

  const startTour = useCallback(() => {
    startFullEmailCreateTemplateTour({ t, language });
  }, [t, language]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto overflow-x-hidden custom-scrollbar xl:flex-row xl:overflow-hidden">
      {/* Content cards — top on mobile, left column on desktop */}
      <div className="relative order-1 flex w-full shrink-0 flex-col bg-[#f0f2f5] xl:order-none xl:min-h-0 xl:min-w-0 xl:flex-1 xl:basis-0 xl:overflow-hidden">
        <div className="flex flex-col p-3 md:p-4 lg:p-5 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overflow-x-hidden xl:pr-4 custom-scrollbar">
          <div className="flex w-full min-w-0 flex-col xl:min-h-full xl:flex-1">
            <EmailCreateTemplateForm
              templateName={templateName}
              onTemplateNameChange={setTemplateName}
              subject={subject}
              onSubjectChange={setSubject}
              subjectInputRef={subjectInputRef}
              bodyHtml={bodyHtml}
              onBodyHtmlChange={setBodyHtml}
              bodyEditorRef={bodyEditorRef}
              saving={saving}
              onSubmit={handleSubmit}
              onOpenVariablePicker={openVariablePicker}
              onOpenVariableGuide={setVariableGuideTarget}
            />
          </div>
        </div>

        <EmailFloatingSaveNav
          flowStep={flowStep}
          steps={EMAIL_FLOW_STEPS}
          onSubmit={triggerSave}
          onShowTip={startTour}
          isSubmitting={saving}
          saveEnabled={saveEnabled}
          hint={floatingHint}
          et={et}
        />
      </div>

      <EmailTemplateLivePreview
        device={previewDevice}
        onDeviceChange={setPreviewDevice}
        templateName={templateName}
        subject={subject}
        bodyHtml={bodyHtml}
      />

      <EmailVariablePickerModal
        isOpen={variablePickerTarget != null}
        target={variablePickerTarget === 'subject' ? 'subject' : 'body'}
        onClose={() => setVariablePickerTarget(null)}
        onSelect={handleVariableAttributeSelect}
      />

      <EmailVariableGuideModal
        isOpen={variableGuideTarget != null}
        variant={variableGuideTarget === 'subject' ? 'subject' : 'body'}
        onClose={() => setVariableGuideTarget(null)}
        onAddVariable={() => {
          const target = variableGuideTarget === 'subject' ? 'subject' : 'body';
          setVariableGuideTarget(null);
          openVariablePicker(target);
        }}
      />
    </div>
  );
}
