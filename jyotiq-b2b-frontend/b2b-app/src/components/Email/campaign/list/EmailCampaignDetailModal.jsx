import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Loader2,
  Mail,
  Users,
  Calendar,
  FileText,
  Ban,
  Trash2,
} from 'lucide-react';
import {
  getEmailCampaign,
  getEmailCampaignRecipients,
  normalizeEmailCampaignRecord,
  normalizeEmailCampaignRecipients,
  extractEmailCampaignPayload,
  getEmailCampaignId,
} from '../../../../services/emailCampaignService';
import { useLanguage } from '../../../../i18n';

const RECIPIENTS_PAGE_SIZE = 100;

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

const EmailCampaignDetailModal = ({
  campaignId,
  campaignSummary,
  onClose,
  onRequestCancel,
  onRequestDelete,
}) => {
  const { t } = useLanguage();
  const ct = (key, fallback) => t(`email.campaignList.${key}`, fallback);

  const id = campaignId ?? getEmailCampaignId(campaignSummary);
  const summaryRef = useRef(campaignSummary);
  summaryRef.current = campaignSummary;

  const [detail, setDetail] = useState(() =>
    normalizeEmailCampaignRecord(campaignSummary),
  );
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
      setDetail(normalizeEmailCampaignRecord(summaryRef.current));

      try {
        const res = await getEmailCampaign(id);
        if (cancelled) return;
        const payload = extractEmailCampaignPayload(res);
        const normalized = normalizeEmailCampaignRecord(payload);
        if (getEmailCampaignId(normalized)) {
          setDetail(normalized);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              t('email.campaignList.loadDetailError', 'Failed to load campaign details'),
          );
        }
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }

      try {
        const res = await getEmailCampaignRecipients({
          campaignId: id,
          limit: RECIPIENTS_PAGE_SIZE,
          offset: 0,
        });
        if (!cancelled) {
          setRecipients(normalizeEmailCampaignRecipients(res));
        }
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

  const row = detail || normalizeEmailCampaignRecord(campaignSummary);
  const statusLower = String(row?.status || '').toLowerCase();
  const canCancel =
    !['completed', 'cancelled', 'canceled', 'failed', 'deleted'].includes(statusLower);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        className="absolute inset-0 bg-[#111b21]/50 backdrop-blur-sm"
        aria-hidden
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#e9edef] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#e9edef] bg-[#f8fafc] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1e40af]">
              <Mail size={20} />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-[#111b21]">
                {row?.campaignName || ct('detailTitle', 'Campaign details')}
              </p>
              <p className="text-[11px] font-medium text-[#8696a0]">
                {ct('detailSubtitle', 'Email campaign')} · ID {id}
                {loadingDetail && (
                  <Loader2 size={12} className="ml-1 inline animate-spin text-[#1d4ed8]" />
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#667781] hover:bg-[#f0f2f5]"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <p className="rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
              <p className="text-[10px] font-medium text-[#8696a0]">{ct('status', 'Status')}</p>
              <p className="mt-1 text-[13px] font-semibold text-[#111b21]">{row?.status || '—'}</p>
            </div>
            <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
              <p className="text-[10px] font-medium text-[#8696a0]">
                {ct('template', 'Template ID')}
              </p>
              <p className="mt-1 truncate text-[13px] font-semibold text-[#111b21]">
                {row?.templateId ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
              <p className="flex items-center gap-1 text-[10px] font-medium text-[#8696a0]">
                <Calendar size={12} />
                {ct('scheduled', 'Scheduled')}
              </p>
              <p className="mt-1 text-[12px] font-medium text-[#3b4a54]">
                {formatDateTime(row?.scheduledAt || row?.createdAt)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
              <p className="flex items-center gap-1 text-[10px] font-medium text-[#8696a0]">
                <Users size={12} />
                {ct('recipients', 'Recipients')}
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
                {row?.recipientCount ?? (loadingRecipients ? '…' : recipients.length) ?? '—'}
              </p>
            </div>
            {row?.scheduleType && (
              <div className="col-span-2 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3">
                <p className="text-[10px] font-medium text-[#8696a0]">
                  {ct('scheduleType', 'Schedule type')}
                </p>
                <p className="mt-1 text-[12px] font-medium capitalize text-[#111b21]">
                  {row.scheduleType}
                </p>
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <FileText size={16} className="text-[#1d4ed8]" />
              <p className="text-[13px] font-semibold text-[#111b21]">
                {ct('recipientList', 'Recipient list')}
              </p>
            </div>
            {loadingRecipients ? (
              <div className="flex justify-center py-6">
                <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
              </div>
            ) : recipients.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d1d7db] py-8 text-center text-[12px] text-[#667781]">
                {ct('noRecipients', 'No recipients returned')}
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-xl border border-[#e9edef]">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                      <th className="px-3 py-2 font-semibold text-[#8696a0]">Email</th>
                      <th className="px-3 py-2 font-semibold text-[#8696a0]">Name</th>
                      <th className="px-3 py-2 font-semibold text-[#8696a0]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f2f5]">
                    {recipients.map((r, idx) => (
                      <tr key={r.id ?? r.email ?? idx} className="hover:bg-[#f8fafc]">
                        <td className="px-3 py-2 font-medium text-[#111b21]">{r.email || '—'}</td>
                        <td className="px-3 py-2 text-[#3b4a54]">{r.name || '—'}</td>
                        <td className="px-3 py-2 text-[#667781]">{r.status || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e9edef] bg-[#f8fafc] px-5 py-4">
          {canCancel && onRequestCancel && (
            <button
              type="button"
              onClick={() => onRequestCancel(row)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] font-semibold text-amber-800 transition-colors hover:bg-amber-100"
            >
              <Ban size={14} />
              {ct('cancelCampaign', 'Cancel campaign')}
            </button>
          )}
          {onRequestDelete && (
            <button
              type="button"
              onClick={() => onRequestDelete(row)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100"
              title={ct('deleteCampaign', 'Delete')}
              aria-label={ct('deleteCampaign', 'Delete')}
            >
              <Trash2 size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#e9edef] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#111b21] hover:bg-[#f0f2f5]"
          >
            {t('common.close')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default EmailCampaignDetailModal;
