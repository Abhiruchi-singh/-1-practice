import React from 'react';
import { motion } from 'framer-motion';
import { Loader2, Send, Trash2, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { getSmsTemplateId, getSmsTemplateName } from '../../../services/smsService';
import SmsTemplateMessagePreview from './SmsTemplateMessagePreview';

const formatMessageType = (value) =>
  String(value || 'DLT')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function SmsTemplatePreviewModal({
  template,
  onClose,
  onDelete,
  onSend,
  isDeleting = false,
  hideActions = false,
  hideSend = false,
}) {
  const { t } = useLanguage();
  const name = getSmsTemplateName(template);
  const id = getSmsTemplateId(template);
  const variables = Array.isArray(template?.variables) ? template.variables : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-[#111b21]/45 backdrop-blur-sm" aria-hidden />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[min(90vh,720px)] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
      >
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-3.5 pb-3 pt-3.5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>

          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
            {t('sms.templates.preview')}
          </p>
          <h2 className="mt-0.5 pr-9 text-[14px] font-semibold leading-snug text-white">{name}</h2>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {id != null && (
              <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#e0f2fe]">
                {t('sms.templates.idLabel')} {id}
              </span>
            )}
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white/90">
              {formatMessageType(template?.messageType)}
            </span>
          </div>

          {template?.dltTemplateId ? (
            <p className="mt-2 truncate text-[10px] text-white/70">
              {t('sms.templates.dltId')}: {template.dltTemplateId}
            </p>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f8fafc]">
          <div className="flex shrink-0 justify-center px-3 py-4">
            <SmsTemplateMessagePreview template={template} scrollable label={t('sms.templates.message')} />
          </div>

          <div className="shrink-0 space-y-3 border-t border-[#e9edef] bg-white px-3.5 py-3">
            <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#1e40af]">
                {t('sms.templates.variables')}
              </p>
              <p className="mt-1 text-[12px] text-[#1e3a8a]">
                {variables.length
                  ? variables.map((v) => `{{${v}}}`).join(', ')
                  : t('sms.templates.noVariables')}
              </p>
            </div>

            {!hideActions && !hideSend ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSend?.(template)}
                  className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] text-[11px] font-semibold text-white hover:bg-[#1e40af]"
                >
                  <Send size={14} />
                  {t('sms.send.action')}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(template)}
                  disabled={isDeleting}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  title={t('sms.templates.deleteConfirm')}
                >
                  {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              </div>
            ) : !hideActions && hideSend && onDelete ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onDelete?.(template)}
                  disabled={isDeleting}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  title={t('sms.templates.deleteConfirm')}
                >
                  {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
