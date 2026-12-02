import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Send, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useToast } from '../../shared/Toast';
import {
  getSmsTemplateId,
  getSmsTemplateName,
  getSmsTemplateVariables,
  sendSmsWithTemplate,
} from '../../../services/smsService';

export default function SmsSendTemplateModal({ template, open, onClose, onSent }) {
  const { t } = useLanguage();
  const toast = useToast();

  const templateId = getSmsTemplateId(template);
  const templateName = getSmsTemplateName(template);
  const variableNames = useMemo(() => getSmsTemplateVariables(template), [template]);

  const [contactName, setContactName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [variableValues, setVariableValues] = useState({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setContactName('');
    setContactNumber('');
    setVariableValues(
      Object.fromEntries(variableNames.map((name) => [name, ''])),
    );
    setSending(false);
  }, [open, template, variableNames]);

  const handleVariableChange = (name, value) => {
    setVariableValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSend = async () => {
    const name = contactName.trim();
    const number = String(contactNumber).replace(/\D/g, '');

    if (!name) {
      toast.error(t('sms.send.nameRequired'));
      return;
    }
    if (number.length < 10) {
      toast.error(t('sms.send.numberRequired'));
      return;
    }
    if (!templateId) {
      toast.error(t('sms.send.templateRequired'));
      return;
    }

    const missingVar = variableNames.find((varName) => !String(variableValues[varName] ?? '').trim());
    if (missingVar) {
      toast.error(`${t('sms.send.variableRequiredPrefix')} ${missingVar}`);
      return;
    }

    const variables = Object.fromEntries(
      variableNames.map((varName) => [varName, String(variableValues[varName] ?? '').trim()]),
    );

    try {
      setSending(true);
      await sendSmsWithTemplate({
        templateId,
        contactName: name,
        contactNumber: number,
        variables,
      });
      toast.success(t('sms.send.success'));
      onSent?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || t('sms.send.error'));
    } finally {
      setSending(false);
    }
  };

  if (!open || !template) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111b21]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#e9edef] bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-4 py-4 text-white">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bfdbfe]">
              {t('sms.send.action')}
            </p>
            <p className="mt-1 text-[15px] font-semibold">{t('sms.send.title')}</p>
            <p className="mt-1 text-[12px] text-white/80">
              {templateName}
              {templateId != null ? ` · ${t('sms.templates.idLabel')} ${templateId}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/15"
            aria-label={t('common.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748b]">
              {t('sms.templates.message')}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-[12px] leading-relaxed text-[#334155]">
              {template.message || '—'}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#334155]">
                {t('sms.campaign.contactName')}
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={t('sms.send.namePlaceholder')}
                className="h-10 w-full rounded-xl border border-[#e9edef] px-3 text-[13px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#334155]">
                {t('sms.campaign.contactNumber')}
              </label>
              <input
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder={t('sms.send.numberPlaceholder')}
                className="h-10 w-full rounded-xl border border-[#e9edef] px-3 text-[13px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
          </div>

          {variableNames.length > 0 && (
            <div className="space-y-3">
              <p className="text-[12px] font-semibold text-[#334155]">{t('sms.send.variablesTitle')}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {variableNames.map((varName) => (
                  <div key={varName}>
                    <label className="mb-1.5 block text-[11px] font-medium text-[#64748b]">
                      {varName}
                    </label>
                    <input
                      value={variableValues[varName] ?? ''}
                      onChange={(e) => handleVariableChange(varName, e.target.value)}
                      placeholder={varName}
                      className="h-10 w-full rounded-xl border border-[#e9edef] px-3 text-[13px] outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="h-9 rounded-xl border border-[#e9edef] px-4 text-[12px] font-semibold text-[#475569] hover:bg-white disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-50"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {sending ? t('sms.send.sending') : t('sms.send.action')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
