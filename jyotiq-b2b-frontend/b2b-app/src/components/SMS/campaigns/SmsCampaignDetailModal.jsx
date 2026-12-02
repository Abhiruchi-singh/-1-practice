import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  Clock,
  Loader2,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  extractSmsCampaignPayload,
  getSmsCampaign,
  getSmsCampaignId,
  getSmsCampaignRecipients,
  normalizeSmsCampaignRecord,
  normalizeSmsCampaignRecipients,
} from '../../../services/smsService';
import { useLanguage } from '../../../i18n';

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusStyle = (status) => {
  const s = String(status || '').toLowerCase();
  if (['running', 'started', 'sending', 'active'].includes(s)) {
    return {
      bg: 'bg-[#dbeafe]',
      border: 'border-[#93c5fd]',
      text: 'text-[#1e40af]',
      icon: PlayCircle,
    };
  }
  if (['completed', 'sent', 'done'].includes(s)) {
    return {
      bg: 'bg-[#e8f4fb]',
      border: 'border-[#d7ecf7]',
      text: 'text-[#1565c0]',
      icon: CheckCircle,
    };
  }
  if (['failed', 'stopped', 'error'].includes(s)) {
    return {
      bg: 'bg-rose-50',
      border: 'border-rose-100',
      text: 'text-rose-600',
      icon: XCircle,
    };
  }
  if (['queued', 'scheduled', 'pending'].includes(s)) {
    return {
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      text: 'text-amber-700',
      icon: PauseCircle,
    };
  }
  return {
    bg: 'bg-[#f0f2f5]',
    border: 'border-[#e9edef]',
    text: 'text-[#667781]',
    icon: Clock,
  };
};

const getRecipientStatusStyle = (status) => {
  const s = String(status || '').toLowerCase();
  if (['sent', 'delivered', 'completed', 'done'].includes(s)) {
    return 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]';
  }
  if (['failed', 'error'].includes(s)) {
    return 'bg-rose-50 text-rose-600 border-rose-100';
  }
  if (['pending', 'queued', 'scheduled'].includes(s)) {
    return 'bg-amber-50 text-amber-700 border-amber-100';
  }
  return 'bg-[#f0f2f5] text-[#667781] border-[#e9edef]';
};

export default function SmsCampaignDetailModal({ campaignId, campaignSummary, onClose }) {
  const { t } = useLanguage();
  const id = campaignId ?? getSmsCampaignId(campaignSummary);
  const summaryRef = useRef(campaignSummary);
  summaryRef.current = campaignSummary;

  const [detail, setDetail] = useState(() => normalizeSmsCampaignRecord(campaignSummary));
  const [recipients, setRecipients] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingRecipients, setLoadingRecipients] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return undefined;

    let cancelled = false;

    const load = async () => {
      setError('');
      setLoadingDetail(true);
      setLoadingRecipients(true);
      setDetail(normalizeSmsCampaignRecord(summaryRef.current));

      try {
        const res = await getSmsCampaign(id);
        if (cancelled) return;
        const payload = extractSmsCampaignPayload(res);
        const normalized = normalizeSmsCampaignRecord(payload);
        if (getSmsCampaignId(normalized)) setDetail(normalized);
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || t('sms.campaign.loadDetailError'));
        }
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }

      try {
        const res = await getSmsCampaignRecipients({ campaignId: id, limit: 100, offset: 0 });
        if (!cancelled) setRecipients(normalizeSmsCampaignRecipients(res));
      } catch {
        if (!cancelled) setRecipients([]);
      } finally {
        if (!cancelled) setLoadingRecipients(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  const row = detail || normalizeSmsCampaignRecord(campaignSummary);
  const statusStyle = getStatusStyle(row?.status);
  const StatusIcon = statusStyle.icon;

  const stats = useMemo(
    () => [
      { label: t('sms.campaign.totalRecipients'), value: row?.totalRecipients ?? 0 },
      { label: t('sms.campaign.sentCount'), value: row?.sentCount ?? 0, accent: 'text-[#1e40af]' },
      {
        label: t('sms.campaign.failedCount'),
        value: row?.failedCount ?? 0,
        accent: Number(row?.failedCount) > 0 ? 'text-rose-600' : 'text-[#111b21]',
      },
    ],
    [row, t],
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-[#111b21]/45 backdrop-blur-sm"
        aria-hidden
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sms-campaign-detail-title"
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[min(92vh,820px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
      >
        {/* Header */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-4 py-4 text-white sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>

          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
            {t('sms.campaign.detailSubtitle')}
          </p>
          <h2
            id="sms-campaign-detail-title"
            className="mt-1 pr-10 text-[16px] font-semibold leading-snug text-white sm:text-[17px]"
          >
            {row?.campaignName || t('sms.campaign.detailTitle')}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyle.bg} ${statusStyle.border} ${statusStyle.text}`}
            >
              <StatusIcon size={13} />
              {row?.status || '—'}
            </span>
            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-[#e0f2fe]">
              {t('sms.templates.idLabel')} {id}
            </span>
            {loadingDetail && <Loader2 size={14} className="animate-spin text-[#bfdbfe]" />}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-scroll overscroll-contain bg-[#f0f2f5] modal-scrollbar">
          <div className="space-y-4 p-4 sm:p-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
                {error}
              </div>
            )}

            {/* KPI strip */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#e9edef] bg-white px-3 py-3 text-center shadow-sm"
                >
                  <p className={`text-[18px] font-bold tabular-nums leading-none ${stat.accent || 'text-[#111b21]'}`}>
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-[10px] font-medium leading-snug text-[#667781]">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Meta grid */}
            <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm">
              <div className="border-b border-[#f0f2f5] bg-[#fafbfc] px-4 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8696a0]">
                  Campaign details
                </p>
              </div>
              <div className="grid gap-px bg-[#f0f2f5] sm:grid-cols-2">
                <MetaRow label={t('sms.campaign.template')} value={row?.templateName || row?.templateId || '—'} />
                <MetaRow
                  label={t('sms.campaign.scheduleType')}
                  value={row?.scheduleType || '—'}
                  capitalize
                />
                <MetaRow label={t('sms.campaign.scheduledAtLabel')} value={formatDateTime(row?.scheduledAt)} />
                <MetaRow label={t('sms.campaign.createdAt')} value={formatDateTime(row?.createdAt)} />
                {row?.dltTemplateId ? (
                  <MetaRow
                    label={t('sms.templates.dltId')}
                    value={row.dltTemplateId}
                    className="sm:col-span-2"
                  />
                ) : null}
              </div>
            </div>

            {/* Message */}
            {row?.message ? (
              <div className="overflow-hidden rounded-xl border border-[#bfdbfe] bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#dbeafe] bg-[#eff6ff] px-4 py-2.5">
                  <MessageSquare size={15} className="text-[#1d4ed8]" />
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1e40af]">
                    {t('sms.templates.message')}
                  </p>
                </div>
                <p className="whitespace-pre-wrap px-4 py-3.5 text-[13px] leading-relaxed text-[#334155]">
                  {row.message}
                </p>
              </div>
            ) : null}

            {/* Recipients */}
            <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#f0f2f5] bg-[#fafbfc] px-4 py-3">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-[#1d4ed8]" />
                  <p className="text-[13px] font-semibold text-[#111b21]">
                    {t('sms.campaign.recipientsTitle')}
                  </p>
                  <span className="rounded-full bg-[#dbeafe] px-2 py-0.5 text-[10px] font-semibold text-[#1e40af]">
                    {recipients.length}
                  </span>
                </div>
                {loadingRecipients && <Loader2 size={16} className="animate-spin text-[#1d4ed8]" />}
              </div>

              {loadingRecipients ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12">
                  <Loader2 size={24} className="animate-spin text-[#1d4ed8]" />
                  <p className="text-[12px] font-medium text-[#667781]">Loading recipients…</p>
                </div>
              ) : recipients.length === 0 ? (
                <p className="px-4 py-10 text-center text-[12px] text-[#667781]">
                  {t('sms.campaign.noRecipients')}
                </p>
              ) : (
                <div className="max-h-[min(40vh,320px)] overflow-x-auto overflow-y-scroll overscroll-contain modal-scrollbar">
                  <table className="w-full min-w-[640px] text-left text-[12px]">
                    <thead className="sticky top-0 z-[1] bg-[#f8fafc] shadow-[0_1px_0_#e9edef]">
                      <tr>
                        <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {t('sms.campaign.contactNameCol')}
                        </th>
                        <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {t('sms.campaign.contactNumberCol')}
                        </th>
                        <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {t('sms.campaign.deliveryStatus')}
                        </th>
                        <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {t('sms.campaign.errorMessage')}
                        </th>
                        <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                          {t('sms.campaign.sentAt')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f2f5]">
                      {recipients.map((recipient, idx) => (
                        <tr
                          key={recipient.id ?? `${recipient.contactNumber}-${idx}`}
                          className="transition-colors hover:bg-[#f8fafc]"
                        >
                          <td className="px-4 py-2.5 font-medium text-[#111b21]">
                            {recipient.contactName || '—'}
                          </td>
                          <td className="px-4 py-2.5 font-medium tabular-nums text-[#3b4a54]">
                            {recipient.contactNumber || '—'}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${getRecipientStatusStyle(recipient.status)}`}
                            >
                              {recipient.status || '—'}
                            </span>
                          </td>
                          <td className="max-w-[180px] truncate px-4 py-2.5 text-[#667781]" title={recipient.errorMessage || ''}>
                            {recipient.errorMessage || '—'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-[#8696a0]">
                            {formatDateTime(recipient.sentAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#e9edef] bg-white px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e9edef] bg-white px-4 text-[12px] font-semibold text-[#111b21] transition-colors hover:bg-[#f0f2f5]"
          >
            {t('common.close')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function MetaRow({ label, value, capitalize = false, className = '' }) {
  return (
    <div className={`bg-white px-4 py-3 ${className}`.trim()}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">{label}</p>
      <p
        className={`mt-1 text-[13px] font-semibold text-[#111b21] ${capitalize ? 'capitalize' : ''}`}
        title={String(value)}
      >
        {value}
      </p>
    </div>
  );
}
