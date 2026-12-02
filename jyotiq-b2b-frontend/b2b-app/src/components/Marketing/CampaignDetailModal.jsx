import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  X,
  Loader2,
  FileSpreadsheet,
  Send,
  CheckCircle2,
  Eye,
  RefreshCw,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import marketingService from '../../services/marketingService';
import { useLanguage } from '../../i18n';
import { buildClientChatOpenUrl } from '../ClientChat/routes';
import { normalizeContactPhone } from '../ClientChat/utils/contactHelpers';
import WhatsAppTemplateMessagePreview, {
  findCampaignTemplate,
} from './WhatsAppTemplateMessagePreview';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

const STATUS_LABEL_KEYS = {
  running: 'whatsappLogs.statusRunning',
  started: 'whatsappLogs.statusStarted',
  completed: 'whatsappLogs.statusCompleted',
  delivered: 'whatsappLogs.statusDelivered',
  accepted: 'whatsappLogs.statusAccepted',
  failed: 'whatsappLogs.statusFailed',
  stopped: 'whatsappLogs.statusStopped',
  draft: 'whatsappLogs.statusDraft',
  pending: 'whatsappLogs.statusPending',
  sent: 'whatsappLogs.statusSent',
  read: 'whatsappLogs.statusRead',
};

const StatusPill = ({ status, compact = false, t }) => {
  const s = status?.toLowerCase();
  let style = { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]' };
  if (s === 'running' || s === 'started') style = { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]' };
  else if (s === 'completed' || s === 'delivered' || s === 'accepted') style = { bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', border: 'border-[#d7ecf7]' };
  else if (s === 'failed' || s === 'stopped') style = { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100' };
  const key = STATUS_LABEL_KEYS[s];
  const label = key ? t(key) : status;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${style.bg} ${style.border} ${style.text} ${compact ? 'scale-90 origin-left' : ''}`}>
      {label}
    </span>
  );
};

export const getCampaignId = (campaign) =>
  campaign?.id ?? campaign?.campaign_id ?? campaign?.campaignId ?? null;

const resolveLogContactPhone = (log) =>
  normalizeContactPhone(log?.contact ?? log?.phone ?? log?.mobile ?? '');

const resolveLogContactId = (log) =>
  log?.contact_id ?? log?.contactId ?? log?.member_id ?? log?.id ?? null;

const CampaignDetailModal = ({ campaign, templates = [], onClose, onCampaignUpdated }) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const [campaignData, setCampaignData] = useState(campaign);
  const [drillDownLogs, setDrillDownLogs] = useState([]);
  const [drillDownLoading, setDrillDownLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredDrillDownError, setHoveredDrillDownError] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const campaignId = getCampaignId(campaignData);

  useEffect(() => {
    setCampaignData(campaign);
  }, [campaign]);

  const loadLogs = useCallback(async (showFullLoader = true) => {
    if (!campaignId) {
      setDrillDownLogs([]);
      setDrillDownLoading(false);
      return;
    }
    try {
      if (showFullLoader) setDrillDownLoading(true);
      const res = await marketingService.getWhatsappLogs(campaignId);
      const list = res?.data || res?.response?.data || res?.response || (Array.isArray(res) ? res : []);
      setDrillDownLogs(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Error fetching campaign recipient logs:', error);
      setDrillDownLogs([]);
    } finally {
      if (showFullLoader) setDrillDownLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    loadLogs(true);
  }, [loadLogs]);

  const handleRefresh = async () => {
    if (!campaignId || refreshing) return;
    setRefreshing(true);
    try {
      const [campaignRes, logsRes] = await Promise.all([
        marketingService.getCampaigns(),
        marketingService.getWhatsappLogs(campaignId),
      ]);

      const campaignList = campaignRes?.data || [];
      const updated = campaignList.find((c) => getCampaignId(c) === campaignId);
      if (updated) {
        setCampaignData(updated);
        onCampaignUpdated?.(updated);
      }

      const list = logsRes?.data || logsRes?.response?.data || logsRes?.response || (Array.isArray(logsRes) ? logsRes : []);
      setDrillDownLogs(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Error refreshing campaign details:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString(dateLocale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const matchedTemplate = findCampaignTemplate(templates, campaignData);

  const handleOpenRecipientChat = (log) => {
    const phone = resolveLogContactPhone(log);
    const contactId = resolveLogContactId(log);
    const name = log?.contact_name || log?.name || '';

    if (!phone && contactId == null) return;

    onClose();
    navigate(
      buildClientChatOpenUrl({
        contact: phone || undefined,
        contactId: contactId ?? undefined,
        name: name || undefined,
      }),
    );
  };

  const totalSent = campaignData.sent ?? campaignData.total_sent;

  const statItems = [
    { label: t('whatsappLogs.colTotalSent'), value: totalSent ?? '—', icon: Send },
    { label: t('whatsappLogs.colDelivered'), value: campaignData.delivered ?? '—', icon: CheckCircle2 },
    { label: t('whatsappLogs.colRead'), value: campaignData.read ?? '—', icon: Eye },
    { label: t('whatsappLogs.colFailed'), value: campaignData.failed ?? '—', icon: AlertTriangle },
  ];

  const isLoading = drillDownLoading && !refreshing;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-[#111b21]/45 backdrop-blur-sm"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex h-[min(90vh,800px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white">
          <div className="flex items-start justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]/60">
                <Megaphone size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-[16px] font-bold text-[#111b21]">
                    {campaignData.campaign_name}
                  </h3>
                  <StatusPill status={campaignData.status} t={t} />
                </div>
                <p className="mt-1 text-[12px] text-[#667781]">
                  {t('whatsappLogs.forensicLogSubtitle')}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#8696a0]">
                  <span className="font-medium text-[#3b4a54]">{campaignData.template_id}</span>
                  <span className="text-[#d1d7db]">·</span>
                  <span>{formatDateTime(campaignData.campaign_start)}</span>
                  <span className="text-[#d1d7db]">→</span>
                  <span>{formatDateTime(campaignData.campaign_end)}</span>
                  {campaignData.excel_url ? (
                    <>
                      <span className="text-[#d1d7db]">·</span>
                      <a
                        href={campaignData.excel_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1e40af] hover:underline"
                      >
                        <FileSpreadsheet size={12} />
                        Download report
                      </a>
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                title={t('whatsappLogs.refreshDataTitle')}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#667781] transition-colors hover:bg-[#f0f2f5] hover:text-[#1e40af] disabled:opacity-50"
                aria-label={t('whatsappLogs.refreshDataTitle')}
              >
                <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#667781] transition-colors hover:bg-[#f0f2f5]"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-2 gap-2 border-t border-[#f0f2f5] bg-[#f8fafc]/80 px-5 py-3 sm:grid-cols-4">
            {statItems.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#e9edef] bg-white px-3 py-2.5 shadow-sm"
              >
                <p className="text-[10px] font-medium text-[#8696a0]">{item.label}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#111b21]">
                  <item.icon size={14} className="text-[#1d4ed8]" />
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex shrink-0 flex-col items-center border-b border-[#f0f2f5] bg-[#f8fafc] px-4 py-4 lg:w-[340px] lg:border-b-0 lg:border-r lg:overflow-y-auto">
            <WhatsAppTemplateMessagePreview
              template={matchedTemplate}
              campaign={campaignData}
              label={t('whatsappLogs.messagePreview')}
            />
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] p-4"
            onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
          >
            {isLoading ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-xl border border-[#e9edef] bg-white">
                <Loader2 className="mb-3 h-9 w-9 animate-spin text-[#1d4ed8]" />
                <p className="text-[13px] font-medium text-[#667781]">{t('whatsappLogs.loadingRecipients')}</p>
              </div>
            ) : drillDownLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e9edef] bg-white py-14">
                <Send size={26} className="mb-3 text-[#d1d7db]" />
                <p className="text-[13px] font-medium text-[#667781]">
                  {t('whatsappLogs.noRecipientLogsYet')}
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-[#e9edef] bg-[#f8fafc] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Send size={14} className="text-[#1d4ed8]" />
                    <p className="text-[12px] font-semibold text-[#111b21]">
                      {drillDownLogs.length} {t('whatsappLogs.colRecipient').toLowerCase()}
                    </p>
                  </div>
                  {refreshing ? (
                    <span className="flex items-center gap-1.5 text-[11px] text-[#8696a0]">
                      <Loader2 size={12} className="animate-spin text-[#1d4ed8]" />
                      Updating…
                    </span>
                  ) : null}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-left">
                    <thead>
                      <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                        <th className="px-4 py-2.5 text-[11px] font-semibold text-[#8696a0]">
                          {t('whatsappLogs.colRecipient')}
                        </th>
                        <th className="px-4 py-2.5 text-[11px] font-semibold text-[#8696a0]">
                          {t('whatsappLogs.colStatus')}
                        </th>
                        <th className="w-12 px-3 py-2.5 text-center text-[11px] font-semibold text-[#8696a0]">
                          {t('whatsappLogs.colInfo')}
                        </th>
                        {/* <th className="hidden px-4 py-2.5 text-[11px] font-semibold text-[#8696a0] md:table-cell">
                          {t('whatsappLogs.colTemplate')}
                        </th> */}
                        <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-[#8696a0]">
                          {t('whatsappLogs.colTimestamp')}
                        </th>
                        <th className="w-16 px-3 py-2.5 text-center text-[11px] font-semibold text-[#8696a0]">
                          {t('whatsappLogs.colChat')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f2f5]">
                      {drillDownLogs.map((log, idx) => {
                        const rName = log.contact_name || log.name || t('whatsappLogs.unknownRecipient');
                        const rPhone = log.contact || log.phone || '---';
                        const isFailed = log.status === 'failed' || log.state === 'failed';
                        const canOpenChat = Boolean(resolveLogContactPhone(log) || resolveLogContactId(log));

                        return (
                          <tr key={idx} className="transition-colors hover:bg-[#f8fafc]">
                            <td className="px-4 py-2.5">
                              <div className="flex flex-col">
                                <span className="text-[13px] font-semibold text-[#111b21]">{rName}</span>
                                <span className="text-[11px] font-medium text-[#8696a0]">{rPhone}</span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusPill status={log.status || log.state} compact t={t} />
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              {isFailed && (
                                <div
                                  className="flex cursor-help justify-center rounded-full p-1 text-rose-600 transition-colors hover:bg-rose-50"
                                  onMouseEnter={() => setHoveredDrillDownError(log)}
                                  onMouseLeave={() => setHoveredDrillDownError(null)}
                                >
                                  <AlertTriangle size={14} strokeWidth={2.5} />
                                </div>
                              )}
                            </td>
                            {/* <td className="hidden px-4 py-2.5 md:table-cell">
                              <span className="text-[12px] font-medium text-[#111b21]">
                                {log.template_name || '---'}
                              </span>
                            </td> */}
                            <td className="px-4 py-2.5 text-right">
                              <p className="text-[11px] font-medium text-[#8696a0]">
                                {new Date(log.indate || log.timestamp).toLocaleString(dateLocale)}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => handleOpenRecipientChat(log)}
                                disabled={!canOpenChat}
                                title={t('whatsappLogs.openChatTitle')}
                                aria-label={t('whatsappLogs.openChatTitle')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#1d4ed8] transition-colors hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:text-[#d1d7db] disabled:hover:bg-transparent"
                              >
                                <MessageSquare size={15} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {hoveredDrillDownError && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 5 }}
            style={{
              position: 'fixed',
              top: Math.min(mousePos.y + 15, window.innerHeight - 150),
              left: Math.min(mousePos.x + 15, window.innerWidth - 280),
              zIndex: 1200,
            }}
            className="pointer-events-none w-64 overflow-hidden rounded-xl border border-rose-200 bg-white shadow-2xl"
          >
            <div className="bg-rose-600 p-2.5 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} />
                <p className="text-[11px] font-bold uppercase tracking-wider">
                  {t('whatsappLogs.deliveryFailure')}
                </p>
              </div>
            </div>
            <div className="bg-rose-50/50 p-3.5">
              <p className="mb-0.5 text-[10px] font-bold uppercase text-rose-800">
                {t('whatsappLogs.errorCodeLabel')}
              </p>
              <code className="rounded bg-rose-100/50 px-1.5 py-0.5 text-[11px] font-mono font-bold text-rose-600">
                {hoveredDrillDownError.error_code || t('whatsappLogs.errUnknown')}
              </code>
              <p className="mb-0.5 mt-2 text-[10px] font-bold uppercase text-rose-800">
                {t('whatsappLogs.forensicMessageLabel')}
              </p>
              <p className="text-[11px] font-medium leading-relaxed text-rose-900">
                {hoveredDrillDownError.error || t('whatsappLogs.gatewayErrorUnavailable')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CampaignDetailModal;
