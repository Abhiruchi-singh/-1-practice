import React from 'react';
import { motion } from 'framer-motion';
import { X, MessageSquare, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n';
import WhatsAppTemplateMessagePreview, {
  findCampaignTemplate,
} from './WhatsAppTemplateMessagePreview';

function fillI18n(str, vars = {}) {
  return Object.entries(vars).reduce(
    (out, [k, v]) => out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? '')),
    String(str ?? ''),
  );
}

const TEMPLATE_STATUS_KEYS = {
  APPROVED: 'whatsappCampaigns.templateStatusApproved',
  REJECTED: 'whatsappCampaigns.templateStatusRejected',
  PENDING: 'whatsappCampaigns.templateStatusPending',
  PAUSED: 'whatsappCampaigns.templateStatusPaused',
  DISABLED: 'whatsappCampaigns.templateStatusDisabled',
};

const StatusBadge = ({ status, t }) => {
  const approved = status === 'APPROVED';
  const statusKey = TEMPLATE_STATUS_KEYS[String(status || '').toUpperCase()];
  const label = statusKey ? t(statusKey) : status || '—';
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
        approved
          ? 'bg-white/20 text-white ring-1 ring-white/25'
          : 'border border-amber-200/60 bg-amber-400/20 text-amber-100'
      }`}
    >
      {label}
    </span>
  );
};

const CampaignTemplatePreviewModal = ({ campaign, templates = [], onClose, loading = false }) => {
  const { t } = useLanguage();
  const template = findCampaignTemplate(templates, campaign);
  const templateName = template?.name || campaign?.template_id || '—';
  const idSuffix = String(template?.id || campaign?.template_meta_id || '')
    .slice(-8)
    .toUpperCase();
  const category = template?.category
    ? String(template.category).toUpperCase() === 'MARKETING'
      ? t('whatsappCampaigns.categoryMarketing')
      : template.category
    : t('whatsappCampaigns.categoryMarketing');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-template-preview-title"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-[#111b21]/45 backdrop-blur-sm" aria-hidden />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[min(90vh,680px)] w-full max-w-[360px] flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
      >
        {/* Header — compact, high-contrast text */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-3.5 pb-3 pt-3.5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label={t('whatsappCampaigns.close')}
          >
            <X size={18} />
          </button>

          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
            {t('whatsappLogs.templatePreviewHeading')}
          </p>
          <h2
            id="campaign-template-preview-title"
            className="mt-0.5 pr-9 text-[14px] font-semibold leading-snug text-white"
            title={campaign?.campaign_name}
          >
            {campaign?.campaign_name}
          </h2>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="text-[10px] font-medium text-white/60">{t('whatsappCampaigns.templateLabel')}</span>
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#e0f2fe]">
              {templateName}
            </span>
            {campaign?.channel ? (
              <>
                <span className="text-[10px] text-white/40">·</span>
                <span className="text-[10px] text-white/75">{campaign.channel}</span>
              </>
            ) : null}
          </div>

          {template ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={template.status} t={t} />
              <span className="text-[10px] text-white/70">{category}</span>
              <span className="text-[10px] text-white/40">·</span>
              <span className="text-[10px] text-white/70">{template.language || '—'}</span>
              {idSuffix ? (
                <>
                  <span className="text-[10px] text-white/40">·</span>
                  <span className="text-[10px] text-white/70">
                    {fillI18n(t('whatsappCampaigns.templateIdPrefix'), { id: idSuffix })}
                  </span>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Preview — inner scroll for long messages; header stays fixed */}
        <div className="flex min-h-0 flex-1 justify-center overflow-hidden bg-[#f8fafc] px-3 py-3">
          {loading ? (
            <div className="flex min-h-[160px] flex-col items-center justify-center py-8">
              <Loader2 className="mb-2 h-7 w-7 animate-spin text-[#1d4ed8]" />
              <p className="text-[12px] font-medium text-[#667781]">{t('whatsappCampaigns.loadingPreview')}</p>
            </div>
          ) : template ? (
            <WhatsAppTemplateMessagePreview
              template={template}
              campaign={campaign}
              scrollable
            />
          ) : (
            <div className="flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-[#e9edef] bg-white px-4 py-8 text-center">
              <MessageSquare size={24} className="mb-2 text-[#d1d7db]" />
              <p className="text-[12px] font-semibold text-[#111b21]">
                {t('whatsappLogs.templateContentUnavailable')}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#8696a0]">{templateName}</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CampaignTemplatePreviewModal;
