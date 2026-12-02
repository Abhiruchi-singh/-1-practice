import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import emailService, { getTemplateId } from '../../services/emailService';
import { getMetaExampleValueForAttribute } from '../../utils/templateAttributes';
import { extractEmailVariables } from './emailUtils';
import {
  isEmailEditorEmpty,
  normalizeEmailHtml,
  sanitizeEmailTemplateHtml,
  shouldUseVisualEmailEditor,
} from './create/emailRichTextUtils';
import EmailCreateTemplateForm from './create/EmailCreateTemplateForm';
import EmailTemplateImageReplacer from './edit/EmailTemplateImageReplacer';
import EmailTemplateColorReplacer from './edit/EmailTemplateColorReplacer';
import { extractTemplateColorSlots, normalizeTemplateColor } from './edit/emailTemplateColors';
import { extractEmailTemplateImages } from './edit/emailTemplateImages';
import { composeWorkingEmailBodyHtml } from './edit/emailTemplateCompose';
import { alignHtmlToStorageFormat } from './edit/emailTemplateDom';
import EmailFloatingSaveNav from './create/EmailFloatingSaveNav';

const EMAIL_FLOW_STEPS = [{ id: 2 }, { id: 3 }];
const EDIT_FORM_ID = 'email-edit-template-form';

function EditPageCenteredState({ children }) {
  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#f0f2f5]">
      <div className="flex min-h-0 w-full flex-1 items-center justify-center px-6 py-10">
        <div className="flex w-full max-w-sm flex-col items-center text-center">{children}</div>
      </div>
    </div>
  );
}

export default function EmailEditTemplate() {
  const { templateId: templateIdParam } = useParams();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const templateId = useMemo(() => {
    const parsed = Number(templateIdParam);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [templateIdParam]);

  const et = useCallback(
    (key) => {
      if (key === 'floatingSave') return t('email.editSave');
      if (key === 'floatingSaving') return t('email.editSaving');
      return t(`email.createForm.${key}`);
    },
    [t],
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [originalBodyHtml, setOriginalBodyHtml] = useState('');
  const [bodyEditorMode, setBodyEditorMode] = useState('rich');
  const [saving, setSaving] = useState(false);
  const [colorSlots, setColorSlots] = useState([]);
  const [colorReplacements, setColorReplacements] = useState({});

  const subjectInputRef = useRef(null);
  const bodyEditorRef = useRef(null);
  const originalBodyHtmlRef = useRef('');

  useEffect(() => {
    if (templateId == null) {
      setLoadError(t('email.loadTemplateError'));
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    const loadTemplate = async () => {
      setLoading(true);
      setLoadError('');

      try {
        const template = await emailService.getEmailTemplate(templateId);
        if (cancelled) return;

        const id = getTemplateId(template);
        if (id == null) {
          throw new Error(t('email.loadTemplateError'));
        }

        setTemplateName(String(template.templateName ?? template.name ?? '').trim());
        setSubject(String(template.subject ?? template.SUBJECT ?? '').trim());
        const html = String(template.bodyHtml ?? template.body_html ?? template.body ?? '').trim();
        originalBodyHtmlRef.current = html;
        setOriginalBodyHtml(html);
        setBodyHtml(html);
        setColorSlots(extractTemplateColorSlots(html).all);
        setColorReplacements({});
        setBodyEditorMode(shouldUseVisualEmailEditor(html) ? 'visual' : 'rich');
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.message || t('email.loadTemplateError'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTemplate();

    return () => {
      cancelled = true;
    };
  }, [templateId, t]);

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
    if (!bodyFilled) return 2;
    return 3;
  }, [bodyFilled]);

  const saveEnabled = nameFilled && subjectFilled && bodyFilled && templateId != null;

  const floatingHint = useMemo(() => {
    if (!bodyFilled) return et('hintWriteBody');
    return '';
  }, [bodyFilled, et]);

  const hasColorChanges = useMemo(
    () => Object.keys(colorReplacements).length > 0,
    [colorReplacements],
  );

  const hasTemplateImages = useMemo(
    () => extractEmailTemplateImages(bodyHtml).length > 0,
    [bodyHtml],
  );

  const showEditToolsPanel = hasTemplateImages || colorSlots.length > 0;

  const recomposeBodyHtml = useCallback(
    (nextColorReplacements) => {
      setBodyHtml((bodyPrev) =>
        alignHtmlToStorageFormat(
          composeWorkingEmailBodyHtml(originalBodyHtml, nextColorReplacements, bodyPrev, {
            mergeTextFromWorking: Boolean(bodyEditorRef.current?.hasBodyChanges?.()),
          }),
          originalBodyHtml,
        ),
      );
    },
    [originalBodyHtml],
  );

  const handleWorkingBodyHtmlChange = useCallback(
    (nextHtml) => {
      setBodyHtml(alignHtmlToStorageFormat(nextHtml, originalBodyHtml));
    },
    [originalBodyHtml],
  );

  const handleColorReplace = useCallback(
    (slot, newColor) => {
      const nextColor = normalizeTemplateColor(newColor) || String(newColor ?? '').trim();
      if (!slot || !nextColor) return;

      setColorReplacements((prev) => {
        const currentColor = prev[slot.id]?.toColor || slot.originalNormalized;
        if (currentColor.toLowerCase() === nextColor.toLowerCase()) return prev;

        const next = {
          ...prev,
          [slot.id]: {
            category: slot.category,
            fromNormalized: slot.originalNormalized,
            toColor: nextColor,
          },
        };

        recomposeBodyHtml(next);
        return next;
      });
    },
    [recomposeBodyHtml],
  );

  const handleResetColors = useCallback(() => {
    if (!hasColorChanges) return;

    setColorReplacements({});
    recomposeBodyHtml({});
    toast.success(t('email.colorResetSuccess'));
  }, [hasColorChanges, recomposeBodyHtml, toast, t]);

  const handleSubmit = useCallback(
    async (e) => {
      e?.preventDefault?.();
      if (templateId == null) {
        toast.error(t('email.loadTemplateError'));
        return;
      }

      const name = templateName.trim();
      const subj = subject.trim();
      const hasTextEdits =
        bodyEditorMode === 'visual' && Boolean(bodyEditorRef.current?.hasBodyChanges?.());

      let workingHtml = bodyHtml;
      if (hasTextEdits) {
        workingHtml = alignHtmlToStorageFormat(
          bodyEditorRef.current?.getHtml?.() ?? bodyHtml,
          originalBodyHtml,
        );
      }

      let body = composeWorkingEmailBodyHtml(originalBodyHtml, colorReplacements, workingHtml, {
        mergeTextFromWorking: hasTextEdits,
      });

      if (bodyEditorMode !== 'visual' && bodyHtml.trim() !== originalBodyHtml.trim()) {
        body = shouldUseVisualEmailEditor(originalBodyHtml)
          ? sanitizeEmailTemplateHtml(body)
          : normalizeEmailHtml(body);
      }

      body = alignHtmlToStorageFormat(body, originalBodyHtml);

      if (!name || !subj || !body || isEmailEditorEmpty(body)) {
        toast.error(t('email.validationRequired'));
        return;
      }

      try {
        setSaving(true);
        await emailService.updateEmailTemplate({
          templateId,
          templateName: name,
          subject: subj,
          bodyHtml: body,
          variables,
          examples: buildExamplesForVariables(),
        });
        toast.success(t('email.editSuccess'));
        navigate('/dashboard/email/templates');
      } catch (err) {
        toast.error(err?.message || t('email.editError'));
      } finally {
        setSaving(false);
      }
    },
    [
      templateId,
      templateName,
      subject,
      bodyHtml,
      originalBodyHtml,
      bodyEditorMode,
      colorReplacements,
      variables,
      buildExamplesForVariables,
      toast,
      t,
      navigate,
    ],
  );

  const triggerSave = useCallback(() => {
    const form = document.getElementById(EDIT_FORM_ID);
    if (form?.requestSubmit) {
      form.requestSubmit();
    } else {
      handleSubmit();
    }
  }, [handleSubmit]);

  if (loading) {
    return (
      <EditPageCenteredState>
        <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
        <p className="mt-3 text-[13px] font-medium text-[#667781]">{t('email.loadingTemplate')}</p>
      </EditPageCenteredState>
    );
  }

  if (loadError) {
    return (
      <EditPageCenteredState>
        <p className="text-[13px] text-[#54656f]">{loadError}</p>
        <button
          type="button"
          onClick={() => navigate('/dashboard/email/templates')}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e9edef] bg-white px-4 text-[12px] font-semibold text-[#54656f] hover:bg-[#f0f2f5]"
        >
          <ArrowLeft size={14} />
          {t('email.backToTemplates')}
        </button>
      </EditPageCenteredState>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f0f2f5]">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden custom-scrollbar p-3 md:p-4 lg:p-5">
        <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-start xl:gap-4">
          <div className="min-w-0 flex-1">
            <EmailCreateTemplateForm
              formId={EDIT_FORM_ID}
              bodyEditorMode={bodyEditorMode}
              showVariableControls={false}
              hideDetailsSection
              bodyStorageReferenceHtml={originalBodyHtml}
              templateName={templateName}
              onTemplateNameChange={setTemplateName}
              subject={subject}
              onSubjectChange={setSubject}
              subjectInputRef={subjectInputRef}
              bodyHtml={bodyHtml}
              onBodyHtmlChange={handleWorkingBodyHtmlChange}
              bodyEditorRef={bodyEditorRef}
              saving={saving}
              onSubmit={handleSubmit}
              onBack={() => navigate('/dashboard/email/templates')}
              backLabel={t('email.backToTemplates')}
              headerBadge={templateId}
            />
          </div>

          {showEditToolsPanel ? (
            <aside
              className="flex w-full shrink-0 flex-col gap-3 xl:sticky xl:top-3 xl:w-[min(100%,380px)] xl:max-w-[380px] xl:max-h-[calc(100vh-7.5rem)] xl:overflow-y-auto xl:overflow-x-hidden xl:custom-scrollbar"
              aria-label={t('email.editToolsPanel')}
            >
              <EmailTemplateImageReplacer
                bodyHtml={bodyHtml}
                onBodyHtmlChange={handleWorkingBodyHtmlChange}
                disabled={saving}
                compact
              />
              <EmailTemplateColorReplacer
                colorSlots={colorSlots}
                colorReplacements={colorReplacements}
                hasColorChanges={hasColorChanges}
                disabled={saving}
                compact
                onColorReplace={handleColorReplace}
                onResetColors={handleResetColors}
              />
            </aside>
          ) : null}
        </div>
      </div>

      <EmailFloatingSaveNav
        flowStep={flowStep}
        steps={EMAIL_FLOW_STEPS}
        onSubmit={triggerSave}
        isSubmitting={saving}
        saveEnabled={saveEnabled}
        hint={floatingHint}
        et={et}
      />
    </div>
  );
}
