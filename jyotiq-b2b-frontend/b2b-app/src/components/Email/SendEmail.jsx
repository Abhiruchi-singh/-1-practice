import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SubPageWrapper from '../ui/SubPageWrapper';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import { getMetaExampleValueForAttribute } from '../../utils/templateAttributes';
import {
  destroyEmailSendTour,
  emailSendTourT,
  startFullEmailSendTour,
  useEmailSendTourAutostart,
} from '../../tour/emailSendTour.js';
import emailService, {
  getTemplateId,
  getTemplateSubject,
  getTemplateVariables,
  normalizeEmailTemplateList,
} from '../../services/emailService';
import { buildVariablesObject } from './emailUtils';
import EmailSection from './EmailSection';
import EmailSendMergeFields from './EmailSendMergeFields';
import EmailTemplatePickerList from './send/EmailTemplatePickerList';
import EmailFloatingSendNav from './send/EmailFloatingSendNav';

const inputClass =
  'w-full h-10 px-3 bg-[#f0f2f5] border border-transparent rounded-lg text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:bg-white';
const labelClass = 'text-[12px] font-medium text-[#54656f]';

export default function SendEmail() {
  const { t, language } = useLanguage();
  const toast = useToast();
  const location = useLocation();
  const preselectedId = location.state?.templateId;
  const preselectedToEmail = location.state?.toEmail;
  const preselectedToName = location.state?.toName;

  const [templates, setTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [templateId, setTemplateId] = useState(preselectedId != null ? String(preselectedId) : '');
  const [toEmail, setToEmail] = useState('');
  const [toName, setToName] = useState('');
  const [variableValues, setVariableValues] = useState({});
  const [sending, setSending] = useState(false);

  const loadTemplates = useCallback(async () => {
    try {
      setLoadingTemplates(true);
      const res = await emailService.listEmailTemplates();
      setTemplates(normalizeEmailTemplateList(res));
    } catch (err) {
      toast.error(err?.message || t('email.loadError'));
      setTemplates([]);
    } finally {
      setLoadingTemplates(false);
    }
  }, [toast, t]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (preselectedId != null) {
      setTemplateId(String(preselectedId));
    }
  }, [preselectedId]);

  useEffect(() => {
    if (preselectedToEmail) {
      setToEmail(String(preselectedToEmail).trim());
    }
    if (preselectedToName) {
      setToName(String(preselectedToName).trim());
    }
  }, [preselectedToEmail, preselectedToName]);

  useEmailSendTourAutostart(t, language);

  useEffect(() => {
    destroyEmailSendTour();
  }, [language]);

  useEffect(() => () => destroyEmailSendTour(), []);

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => String(getTemplateId(tpl)) === String(templateId)),
    [templates, templateId],
  );

  const variableNames = useMemo(
    () => getTemplateVariables(selectedTemplate),
    [selectedTemplate],
  );

  const selectedSubject = useMemo(
    () => getTemplateSubject(selectedTemplate),
    [selectedTemplate],
  );

  const mergeFieldsComplete = useMemo(
    () =>
      variableNames.length === 0 ||
      variableNames.every((name) => String(variableValues[name] ?? '').trim().length > 0),
    [variableNames, variableValues],
  );

  const flowStep = useMemo(() => {
    if (!toName.trim() || !toEmail.trim()) return 1;
    if (!templateId) return 2;
    return 3;
  }, [toName, toEmail, templateId]);

  useEffect(() => {
    if (!selectedTemplate || !variableNames.length) {
      setVariableValues({});
      return;
    }

    const examples = Array.isArray(selectedTemplate.examples) ? selectedTemplate.examples : [];
    const initial = {};
    variableNames.forEach((name, i) => {
      const fromExample =
        examples[i] != null && String(examples[i]).trim()
          ? String(examples[i]).trim()
          : getMetaExampleValueForAttribute({ attrKey: name });
      initial[name] = fromExample;
    });
    setVariableValues(initial);
  }, [selectedTemplate, variableNames]);

  const handleTemplateChange = (nextId) => {
    setTemplateId(nextId);
    setVariableValues({});
  };

  const handleVariableChange = (name, value) => {
    setVariableValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const id = templateId ? Number(templateId) : null;
    const email = toEmail.trim();
    const name = toName.trim();

    if (!id || !email || !name) {
      toast.error(t('email.sendValidationRequired'));
      return;
    }

    for (const varName of variableNames) {
      if (!String(variableValues[varName] ?? '').trim()) {
        toast.error(t('email.sendValidationVariables'));
        return;
      }
    }

    try {
      setSending(true);
      await emailService.sendEmailWithTemplate({
        templateId: id,
        toEmail: email,
        toName: name,
        variables: buildVariablesObject(variableNames, variableValues),
      });
      toast.success(t('email.sendSuccess'));
      setToEmail('');
      setToName('');
      if (selectedTemplate && variableNames.length) {
        const reset = {};
        variableNames.forEach((varName, i) => {
          const examples = Array.isArray(selectedTemplate.examples) ? selectedTemplate.examples : [];
          reset[varName] =
            examples[i] != null && String(examples[i]).trim()
              ? String(examples[i]).trim()
              : getMetaExampleValueForAttribute({ attrKey: varName });
        });
        setVariableValues(reset);
      } else {
        setVariableValues({});
      }
    } catch (err) {
      toast.error(err?.message || t('email.sendError'));
    } finally {
      setSending(false);
    }
  };

  const sendEnabled = useMemo(() => {
    if (sending || loadingTemplates || templates.length === 0 || !templateId) return false;
    if (!toName.trim() || !toEmail.trim()) return false;
    return mergeFieldsComplete;
  }, [
    sending,
    loadingTemplates,
    templates.length,
    templateId,
    toName,
    toEmail,
    mergeFieldsComplete,
  ]);

  const floatingHint = useMemo(() => {
    if (sendEnabled || sending) return '';
    if (loadingTemplates) return t('email.loadingTemplates');
    if (!templates.length) return t('email.emptySubtitle');
    if (!toName.trim() || !toEmail.trim()) return t('email.sendHintRecipient');
    if (!templateId) return t('email.sendHintTemplate');
    if (!mergeFieldsComplete) return t('email.sendHintMerge');
    return '';
  }, [
    sendEnabled,
    sending,
    loadingTemplates,
    templates.length,
    templateId,
    toName,
    toEmail,
    mergeFieldsComplete,
    t,
  ]);

  const startTour = useCallback(() => {
    startFullEmailSendTour({ t, language });
  }, [t, language]);

  return (
    <>
      <SubPageWrapper maxWidth="none" className="flex flex-1 min-h-0 flex-col overflow-hidden">
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden custom-scrollbar"
        >
          <div className="flex w-full min-w-0 flex-col gap-3 px-3 py-3 pb-24 md:px-4 md:py-4 md:pb-28 lg:px-5 lg:py-5">
            <EmailSection
              title={t('email.sectionRecipient')}
              subtitle={t('email.sectionRecipientHint')}
              dataTour="es-recipient"
              tourStepKey="recipient"
              tourVariant="send"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-1 lg:col-span-2">
                  <label className={labelClass} htmlFor="send-to-name">
                    {t('email.fieldToName')}
                  </label>
                  <input
                    id="send-to-name"
                    type="text"
                    value={toName}
                    onChange={(e) => setToName(e.target.value)}
                    placeholder={t('email.placeholderToName')}
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
                <div className="sm:col-span-1 lg:col-span-2">
                  <label className={labelClass} htmlFor="send-to-email">
                    {t('email.fieldToEmail')}
                  </label>
                  <input
                    id="send-to-email"
                    type="email"
                    value={toEmail}
                    onChange={(e) => setToEmail(e.target.value)}
                    placeholder={t('email.placeholderToEmail')}
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
              </div>
            </EmailSection>

            <EmailSection
              title={t('email.sectionTemplate')}
              subtitle={t('email.sendTemplateListHint')}
              dataTour="es-template"
              tourStepKey="template"
              tourVariant="send"
            >
              <EmailTemplatePickerList
                templates={templates}
                selectedId={templateId}
                onSelect={handleTemplateChange}
                loading={loadingTemplates}
              />
            </EmailSection>

            {variableNames.length > 0 && (
              <EmailSection
                title={t('email.sectionMergeFields')}
                subtitle={t('email.sectionMergeFieldsHint')}
                dataTour="es-merge"
                tourStepKey="merge"
                tourVariant="send"
              >
                <EmailSendMergeFields
                  variableNames={variableNames}
                  values={variableValues}
                  onChange={handleVariableChange}
                  subject={selectedSubject}
                  showSubjectPreview
                />
              </EmailSection>
            )}
          </div>
        </form>
      </SubPageWrapper>

      <EmailFloatingSendNav
        flowStep={flowStep}
        onSend={handleSubmit}
        onShowTip={startTour}
        sendEnabled={sendEnabled}
        isSubmitting={sending}
        hint={floatingHint}
        sendLabel={t('email.sendNow')}
        sendingLabel={t('email.createForm.floatingSending')}
        tipLabel={emailSendTourT(t, 'floatingTip', language)}
      />
    </>
  );
}
