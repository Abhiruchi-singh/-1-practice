import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Clock,
  Eye,
  Info,
  Layout,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  Users,
  Zap,
} from 'lucide-react';
import { useToast } from '../../shared/Toast';
import { useLanguage } from '../../../i18n';
import {
  createSmsCampaign,
  getSmsTemplateId,
  getSmsTemplateName,
  getSmsTemplateVariables,
  listSmsTemplates,
  normalizeSmsTemplateList,
  sendSmsWithTemplate,
} from '../../../services/smsService';
import { SMS_ROUTES } from '../constants/routes';
import SmsCampaignAudienceStep from './SmsCampaignAudienceStep';
import SmsCampaignStepper from './SmsCampaignStepper';
import SmsTemplatePreviewModal from '../templates/SmsTemplatePreviewModal';
import {
  SmsCampaignFloatingNav,
  SmsCampaignStepCard,
  smsInputClass,
  smsPrimaryBtnClass,
} from './smsCampaignUi';

const STEP_COUNT = 5;

const formatMessageType = (value) =>
  String(value || 'DLT')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const toApiDateTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const formatSchedulePreview = (scheduleType, scheduledAt) => {
  if (scheduleType === 'instant') return null;
  if (!scheduledAt) return '—';
  const d = new Date(scheduledAt);
  if (Number.isNaN(d.getTime())) return scheduledAt;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function CreateSmsCampaign() {
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [campaignName, setCampaignName] = useState('');
  const [audienceInputMode, setAudienceInputMode] = useState('audience');
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [excelRecipients, setExcelRecipients] = useState([]);
  const [excelFileName, setExcelFileName] = useState('');
  const [scheduleType, setScheduleType] = useState('instant');
  const [scheduledAt, setScheduledAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [testContactName, setTestContactName] = useState('');
  const [testContactNumber, setTestContactNumber] = useState('');
  const [testVariableValues, setTestVariableValues] = useState({});
  const [isTesting, setIsTesting] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const steps = useMemo(
    () => [
      { id: 1, title: t('sms.campaign.stepTemplate'), icon: MessageSquare },
      { id: 2, title: t('sms.campaign.stepRecipients'), icon: Users },
      { id: 3, title: t('sms.campaign.stepSchedule'), icon: Calendar },
      { id: 4, title: t('sms.campaign.stepTest'), icon: Mail },
      { id: 5, title: t('sms.campaign.stepReview'), icon: Send },
    ],
    [t],
  );

  const stepLabel = (n) =>
    t('sms.campaign.stepOf')
      .replace('{current}', String(n))
      .replace('{total}', String(STEP_COUNT));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingTemplates(true);
        const res = await listSmsTemplates();
        if (!cancelled) setTemplates(normalizeSmsTemplateList(res));
      } catch (err) {
        // Get/list: no toast — show empty template picker instead.
        console.error('Error fetching SMS templates:', err);
        if (!cancelled) setTemplates([]);
      } finally {
        if (!cancelled) setLoadingTemplates(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => getSmsTemplateId(tpl) === selectedTemplateId) || null,
    [templates, selectedTemplateId],
  );

  const templateVariableNames = useMemo(
    () => getSmsTemplateVariables(selectedTemplate),
    [selectedTemplate],
  );

  const launchContacts = useMemo(() => {
    const list = audienceInputMode === 'excel' ? excelRecipients : selectedContacts;
    return list.map(({ contact_name, contact_number }) => ({ contact_name, contact_number }));
  }, [audienceInputMode, excelRecipients, selectedContacts]);

  useEffect(() => {
    setTestVariableValues(
      Object.fromEntries(templateVariableNames.map((name) => [name, ''])),
    );
  }, [templateVariableNames, selectedTemplateId]);

  const stepReadiness = useMemo(() => {
    switch (step) {
      case 1:
        return {
          ready: Boolean(selectedTemplateId),
          hint: t('sms.campaign.hintTemplate'),
        };
      case 2:
        return {
          ready: launchContacts.length > 0,
          hint: t('sms.campaign.hintRecipients'),
        };
      case 3:
        return {
          ready: scheduleType === 'instant' || Boolean(scheduledAt),
          hint: t('sms.campaign.hintSchedule'),
        };
      case 4:
        return { ready: true, hint: '' };
      case 5:
        return {
          ready: Boolean(campaignName.trim()),
          hint: t('sms.campaign.hintReview'),
        };
      default:
        return { ready: false, hint: '' };
    }
  }, [step, campaignName, selectedTemplateId, launchContacts.length, scheduleType, scheduledAt, t]);

  const handleStepClick = useCallback(
    (targetStep) => {
      if (targetStep === step) return;
      if (targetStep < step) {
        setStep(targetStep);
        return;
      }
      if (stepReadiness.ready) setStep(targetStep);
    },
    [step, stepReadiness.ready],
  );

  const handleBack = () => {
    if (step === 1) {
      navigate(SMS_ROUTES.campaignList);
      return;
    }
    setStep((s) => Math.max(1, s - 1));
  };

  const handleNext = () => {
    if (!stepReadiness.ready) return;
    setStep((s) => Math.min(STEP_COUNT, s + 1));
  };

  const handleSendTest = async () => {
    const name = testContactName.trim();
    const number = String(testContactNumber).replace(/\D/g, '');

    if (!name || number.length < 10) {
      toast.error(t('sms.send.testRequired'));
      return;
    }
    if (!selectedTemplateId) {
      toast.error(t('sms.send.templateRequired'));
      return;
    }

    const missingVar = templateVariableNames.find(
      (varName) => !String(testVariableValues[varName] ?? '').trim(),
    );
    if (missingVar) {
      toast.error(`${t('sms.send.variableRequiredPrefix')} ${missingVar}`);
      return;
    }

    const variables = Object.fromEntries(
      templateVariableNames.map((varName) => [
        varName,
        String(testVariableValues[varName] ?? '').trim(),
      ]),
    );

    try {
      setIsTesting(true);
      await sendSmsWithTemplate({
        templateId: selectedTemplateId,
        contactName: name,
        contactNumber: number,
        variables,
      });
      toast.success(t('sms.send.success'));
    } catch (err) {
      toast.error(err?.message || t('sms.send.error'));
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async () => {
    if (!campaignName.trim()) {
      toast.error(t('sms.campaign.hintReview'));
      return;
    }
    try {
      setSubmitting(true);
      await createSmsCampaign({
        campaignName: campaignName.trim(),
        templateId: selectedTemplateId,
        scheduleType,
        scheduledAt: scheduleType === 'scheduled' ? toApiDateTime(scheduledAt) : undefined,
        contacts: launchContacts,
      });
      toast.success(t('sms.campaign.createSuccess'));
      navigate(SMS_ROUTES.campaignList);
    } catch (err) {
      toast.error(err?.message || t('sms.campaign.createError'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep1 = () => (
    <SmsCampaignStepCard
      stepLabel={stepLabel(1)}
      title={t('sms.campaign.step1Title')}
      subtitle={t('sms.campaign.step1Subtitle')}
      icon={MessageSquare}
      className="h-full min-h-[min(100%,520px)]"
      noPad
    >
      {loadingTemplates ? (
        <div className="flex items-center justify-center gap-2 px-4 py-16 text-[#667781]">
          <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
          <span className="text-[12px]">{t('sms.campaign.loadingTemplates')}</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="mx-4 my-6 rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-8 text-center text-[12px] text-[#667781]">
          {t('sms.campaign.noTemplates')}
        </div>
      ) : (
        <div className="overflow-hidden">
          <div className="hidden border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2.5 sm:grid sm:grid-cols-[36px_minmax(120px,0.9fr)_100px_minmax(0,1.4fr)_96px] sm:items-center sm:gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">#</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colName')}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colType')}
            </span>
            <span className="sm:pl-4 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colMessage')}
            </span>
            <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colActions')}
            </span>
          </div>

          <div className="divide-y divide-[#f0f2f5]">
            {templates.map((template, index) => {
              const id = getSmsTemplateId(template);
              const name = getSmsTemplateName(template);
              const selected = selectedTemplateId === id;
              const varCount = Array.isArray(template.variables) ? template.variables.length : 0;

              return (
                <div
                  key={id ?? index}
                  className={`group flex flex-col gap-3 px-4 py-3 transition-colors sm:grid sm:grid-cols-[36px_minmax(120px,0.9fr)_100px_minmax(0,1.4fr)_96px] sm:items-center sm:gap-3 ${
                    selected ? 'bg-[#eff6ff]' : 'hover:bg-[#f8fafc]'
                  }`}
                >
                  <span className="hidden text-[11px] font-semibold tabular-nums text-[#94a3b8] sm:block">
                    {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplateId(id)}
                    className="flex min-w-0 items-center gap-2.5 text-left"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        selected
                          ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                          : 'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]'
                      }`}
                    >
                      {selected ? <Check size={15} strokeWidth={3} /> : <Layout size={15} strokeWidth={2.25} />}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-[13px] font-semibold ${
                          selected ? 'text-[#1d4ed8]' : 'text-[#111b21] group-hover:text-[#1d4ed8]'
                        }`}
                      >
                        {name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#8696a0]">
                        {varCount > 0
                          ? `${varCount} ${t('sms.templates.variables').toLowerCase()}`
                          : t('sms.templates.noVariables')}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplateId(id)}
                    title={formatMessageType(template.messageType)}
                    className="hidden min-w-0 max-w-full truncate whitespace-nowrap rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#1e40af] sm:mr-2 sm:inline-block"
                  >
                    {formatMessageType(template.messageType)}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplateId(id)}
                    title={template.message || ''}
                    className="min-w-0 w-full text-left sm:block sm:pl-4"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0] sm:hidden">
                      {t('sms.templates.colMessage')}
                    </span>
                    <span className="mt-1 block min-w-0 overflow-hidden px-0.5 text-[11px] leading-[1.45] text-[#54656f] line-clamp-2 break-words sm:mt-0">
                      {template.message || '—'}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center justify-start sm:justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewTemplate(template);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e9edef] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                    >
                      <Eye size={14} />
                      {t('sms.templates.preview')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </SmsCampaignStepCard>
  );

  const renderStep2 = () => (
    <SmsCampaignAudienceStep
      stepLabel={stepLabel(2)}
      audienceInputMode={audienceInputMode}
      onAudienceInputModeChange={setAudienceInputMode}
      selectedContacts={selectedContacts}
      onSelectedContactsChange={setSelectedContacts}
      excelRecipients={excelRecipients}
      onExcelRecipientsChange={setExcelRecipients}
      excelFileName={excelFileName}
      onExcelFileNameChange={setExcelFileName}
    />
  );

  const renderStep3 = () => (
    <SmsCampaignStepCard
      stepLabel={stepLabel(3)}
      title={t('sms.campaign.step3Title')}
      subtitle={t('sms.campaign.step3Subtitle')}
      icon={Calendar}
      className="h-full min-h-[min(100%,520px)]"
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setScheduleType('instant')}
            className={`rounded-xl border p-4 text-left transition-all ${
              scheduleType === 'instant'
                ? 'border-[#1d4ed8] bg-[#eff6ff]'
                : 'border-[#e9edef] hover:border-[#bfdbfe]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  scheduleType === 'instant' ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#64748b]'
                }`}
              >
                <Zap size={18} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-[#111b21]">{t('sms.campaign.instant')}</p>
                <p className="mt-0.5 text-[11px] text-[#667781]">Deliver as soon as campaign launches</p>
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setScheduleType('scheduled')}
            className={`rounded-xl border p-4 text-left transition-all ${
              scheduleType === 'scheduled'
                ? 'border-[#1d4ed8] bg-[#eff6ff]'
                : 'border-[#e9edef] hover:border-[#bfdbfe]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  scheduleType === 'scheduled' ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#64748b]'
                }`}
              >
                <Clock size={18} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-[#111b21]">{t('sms.campaign.scheduled')}</p>
                <p className="mt-0.5 text-[11px] text-[#667781]">Pick a future date and time</p>
              </div>
            </div>
          </button>
        </div>

        {scheduleType === 'scheduled' && (
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
              {t('sms.campaign.scheduledAt')}
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className={`${smsInputClass} max-w-sm`}
            />
          </div>
        )}
      </div>
    </SmsCampaignStepCard>
  );

  const renderStep4 = () => (
    <SmsCampaignStepCard
      stepLabel={stepLabel(4)}
      badge={t('sms.campaign.optionalBadge')}
      title={t('sms.campaign.step4Title')}
      subtitle={t('sms.campaign.step4Subtitle')}
      icon={Mail}
      className="h-full min-h-[min(100%,520px)]"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
            <Mail size={18} />
          </div>
          <p className="text-[11px] leading-relaxed text-[#1e40af]">{t('sms.send.testExplainer')}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
              {t('sms.campaign.contactName')}
            </label>
            <input
              value={testContactName}
              onChange={(e) => setTestContactName(e.target.value)}
              placeholder={t('sms.send.namePlaceholder')}
              className={smsInputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
              {t('sms.campaign.contactNumber')}
            </label>
            <input
              value={testContactNumber}
              onChange={(e) => setTestContactNumber(e.target.value)}
              placeholder={t('sms.send.numberPlaceholder')}
              className={smsInputClass}
            />
          </div>
        </div>

        {templateVariableNames.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {templateVariableNames.map((varName) => (
              <div key={varName}>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                  {varName}
                </label>
                <input
                  value={testVariableValues[varName] ?? ''}
                  onChange={(e) =>
                    setTestVariableValues((prev) => ({ ...prev, [varName]: e.target.value }))
                  }
                  placeholder={varName}
                  className={smsInputClass}
                />
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleSendTest}
          disabled={isTesting || !testContactName.trim() || !testContactNumber.trim()}
          className={smsPrimaryBtnClass}
        >
          {isTesting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {isTesting ? t('sms.send.sending') : t('sms.send.sendTest')}
        </button>

        <div className="flex items-center gap-2 rounded-lg border border-[#e9edef] bg-[#f7f8fa] p-2.5">
          <Info size={12} className="shrink-0 text-[#8696a0]" />
          <p className="text-[11px] text-[#667781]">{t('sms.send.optional')}</p>
        </div>
      </div>
    </SmsCampaignStepCard>
  );

  const renderStep5 = () => (
    <SmsCampaignStepCard
      stepLabel={stepLabel(5)}
      title={t('sms.campaign.step5Title')}
      subtitle={t('sms.campaign.step5Subtitle')}
      icon={Send}
      className="h-full min-h-[min(100%,520px)]"
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
            {t('sms.campaign.name')}
          </label>
          <input
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
            placeholder={t('sms.campaign.namePlaceholder')}
            className={smsInputClass}
            autoFocus
          />
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e9edef] divide-y divide-[#f0f2f5]">
          <SummaryRow label={t('sms.campaign.template')} value={getSmsTemplateName(selectedTemplate) || '—'} />
          <SummaryRow
            label={t('sms.campaign.recipients')}
            value={t('sms.campaign.contactsCount').replace('{count}', String(launchContacts.length))}
          />
          <SummaryRow
            label={t('sms.campaign.schedule')}
            value={
              scheduleType === 'instant'
                ? t('sms.campaign.instant')
                : formatSchedulePreview(scheduleType, scheduledAt) || '—'
            }
          />
        </div>

        {selectedTemplate && (
          <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#1e40af]">
              {t('sms.campaign.selectedTemplate')}
            </p>
            <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
              {getSmsTemplateName(selectedTemplate)}
            </p>
            <p className="mt-2 line-clamp-4 text-[11px] leading-relaxed text-[#1e3a8a]">
              {selectedTemplate.message}
            </p>
          </div>
        )}
      </div>
    </SmsCampaignStepCard>
  );

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
      <SmsCampaignStepper steps={steps} currentStep={step} onStepClick={handleStepClick} />

      <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-24 custom-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            className="flex h-full min-h-[min(100%,520px)] flex-col"
          >
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
            {step === 5 && renderStep5()}
          </motion.div>
        </AnimatePresence>
      </div>

      <SmsCampaignFloatingNav
        currentStep={step}
        steps={steps}
        onBack={handleBack}
        onNext={handleNext}
        onLaunch={handleSubmit}
        isSubmitting={submitting}
        launchDisabled={submitting || !campaignName.trim()}
        stepReady={stepReadiness.ready}
        stepHint={stepReadiness.hint}
        continueLabel={t('sms.campaign.next')}
        launchLabel={t('sms.campaign.launch')}
        launchingLabel={t('sms.campaign.creating')}
        backLabel={t('sms.campaign.back')}
      />

      <AnimatePresence>
        {previewTemplate && (
          <SmsTemplatePreviewModal
            template={previewTemplate}
            onClose={() => setPreviewTemplate(null)}
            hideActions
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between bg-white px-3 py-2.5">
      <span className="text-[11px] text-[#667781]">{label}</span>
      <span className="max-w-[55%] truncate text-right text-[11px] font-semibold text-[#111b21]">
        {value}
      </span>
    </div>
  );
}
