import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Loader2,
  MessageSquare,
  Phone,
} from 'lucide-react';
import SubPageWrapper from '../../ui/SubPageWrapper';
import { StatCard } from '../../ui';
import { useLanguage } from '../../../i18n';
import {
  getSmsTemplateId,
  getSmsTemplateName,
  listSmsLogs,
  listSmsTemplates,
  normalizeSmsTemplateList,
  parseSmsLogsResponse,
} from '../../../services/smsService';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };
const PAGE_SIZE = 50;

const LOG_STATUS_KEYS = {
  sent: 'sms.logs.statusSent',
  delivered: 'sms.logs.statusDelivered',
  failed: 'sms.logs.statusFailed',
  pending: 'sms.logs.statusPending',
};

function fillI18nTemplate(str, vars) {
  if (!str) return '';
  return String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

function translateLogStatus(t, status, statusRaw) {
  const s = (status || '').toLowerCase();
  const k = LOG_STATUS_KEYS[s];
  if (k) return t(k);
  return statusRaw || status || '—';
}

export default function SmsLogsPage() {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const { searchQuery = '', refreshToken = 0 } = useOutletContext() || {};

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [hoveredError, setHoveredError] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const templateById = useMemo(() => {
    const map = new Map();
    templates.forEach((tpl) => {
      const id = getSmsTemplateId(tpl);
      if (id != null) map.set(String(id), tpl);
    });
    return map;
  }, [templates]);

  const resolveTemplateLabel = useCallback(
    (log) => {
      const id = log.templateId;
      if (id == null) return '—';
      const tpl = templateById.get(String(id));
      if (tpl) return getSmsTemplateName(tpl);
      return fillI18nTemplate(t('sms.logs.templateIdLabel'), { id: String(id) });
    },
    [templateById, t],
  );

  const resolveCampaignLabel = useCallback(
    (log) => {
      const id = log.campaignId;
      if (id == null) return t('sms.logs.noCampaign');
      return fillI18nTemplate(t('sms.logs.campaignIdLabel'), { id: String(id) });
    },
    [t],
  );

  const fetchLogs = useCallback(
    async (currentPage = 1) => {
      try {
        setLoading(true);
        setFetchError('');
        const offset = (currentPage - 1) * PAGE_SIZE;
        const res = await listSmsLogs({ limit: PAGE_SIZE, offset });
        const { logs: newLogs } = parseSmsLogsResponse(res);
        setLogs(newLogs);
        setHasMore(newLogs.length >= PAGE_SIZE);
      } catch (error) {
        console.error('Error fetching SMS logs:', error);
        setFetchError(error?.message || t('sms.logs.loadError'));
        setLogs([]);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    fetchLogs(page);
  }, [page, refreshToken, fetchLogs]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await listSmsTemplates();
        if (!cancelled) setTemplates(normalizeSmsTemplateList(res));
      } catch (err) {
        console.error('Error fetching SMS templates:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const formatDateTime = (dateStr) => {
    if (!dateStr) return t('sms.logs.datePlaceholder');
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return String(dateStr);
    return date.toLocaleString(dateLocale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusStyle = (status) => {
    const s = status?.toLowerCase();
    switch (s) {
      case 'delivered':
      case 'sent':
        return { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]', dot: 'bg-[#1d4ed8]' };
      case 'failed':
        return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100', dot: 'bg-rose-600' };
      case 'pending':
        return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', dot: 'bg-amber-500' };
      default:
        return { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]', dot: 'bg-[#8696a0]' };
    }
  };

  const isSuccessStatus = (status) => {
    const s = (status || '').toLowerCase();
    return s === 'sent' || s === 'delivered';
  };

  const isFailedLog = (log) => {
    const s = (log.status || '').toLowerCase();
    return s === 'failed' || Boolean(log.error);
  };

  const stats = useMemo(() => {
    const total = logs.length;
    const sent = logs.filter((l) => isSuccessStatus(l.status)).length;
    const failed = logs.filter((l) => isFailedLog(l)).length;
    const pending = logs.filter((l) => (l.status || '').toLowerCase() === 'pending').length;

    return [
      {
        label: t('sms.logs.statTotal'),
        value: total,
        icon: History,
        accent: 'brand',
        onClick: () => setStatusFilter('ALL'),
        active: statusFilter === 'ALL',
        hint: total === 0 ? t('sms.logs.statHintNoLogs') : '',
      },
      {
        label: t('sms.logs.statSent'),
        value: sent,
        icon: CheckCircle,
        accent: 'teal',
        onClick: () => setStatusFilter('SENT'),
        active: statusFilter === 'SENT',
      },
      {
        label: t('sms.logs.statPending'),
        value: pending,
        icon: Clock,
        accent: 'blue',
        onClick: () => setStatusFilter('PENDING'),
        active: statusFilter === 'PENDING',
      },
      {
        label: t('sms.logs.statFailed'),
        value: failed,
        icon: AlertTriangle,
        accent: 'rose',
        onClick: () => setStatusFilter('FAILED'),
        active: statusFilter === 'FAILED',
        hint: failed > 0 ? t('sms.logs.statHintReviewFailures') : '',
      },
    ];
  }, [logs, statusFilter, t]);

  const filteredLogs = useMemo(() => {
    let result = logs;
    if (statusFilter === 'SENT') {
      result = result.filter((l) => isSuccessStatus(l.status));
    } else if (statusFilter === 'FAILED') {
      result = result.filter((l) => isFailedLog(l));
    } else if (statusFilter === 'PENDING') {
      result = result.filter((l) => (l.status || '').toLowerCase() === 'pending');
    }

    const q = String(searchQuery || '').toLowerCase().trim();
    if (!q) return result;

    return result.filter((log) => {
      const templateLabel = resolveTemplateLabel(log).toLowerCase();
      const campaignLabel = resolveCampaignLabel(log).toLowerCase();
      return (
        (log.contactName || '').toLowerCase().includes(q) ||
        (log.contactNumber || '').toLowerCase().includes(q) ||
        (log.message || '').toLowerCase().includes(q) ||
        templateLabel.includes(q) ||
        campaignLabel.includes(q) ||
        String(log.templateId ?? '').includes(q) ||
        String(log.campaignId ?? '').includes(q) ||
        String(log.id ?? '').includes(q)
      );
    });
  }, [logs, searchQuery, statusFilter, resolveTemplateLabel, resolveCampaignLabel]);

  const paginationText = useMemo(
    () => fillI18nTemplate(t('sms.logs.pagination'), { count: filteredLogs.length, page }),
    [t, filteredLogs.length, page],
  );

  return (
    <SubPageWrapper innerClassName="space-y-5">
      {fetchError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700">
          {fetchError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            onClick={stat.onClick}
            className={`transition-all ${stat.onClick ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]' : ''}`}
          >
            <StatCard label={stat.label} value={stat.value} icon={stat.icon} accent={stat.accent} />
            {stat.hint ? (
              <p className="mt-1 px-2 text-[10px] font-medium italic text-[#8696a0]">{stat.hint}</p>
            ) : null}
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
        <div className="overflow-x-auto" onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}>
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colRecipient')}
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colMessage')}
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colTemplate')}
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colCampaign')}
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colStatus')}
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colError')}
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">
                  {t('sms.logs.colSentAt')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f2f5]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" />
                      <p className="text-[12px] font-medium text-[#667781]">{t('sms.logs.loading')}</p>
                    </div>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-20 text-center text-[13px] text-[#667781]">
                    {fetchError ? t('sms.logs.emptyAfterError') : t('sms.logs.empty')}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const recipientName = log.contactName || t('sms.logs.unknownRecipient');
                  const recipientNumber = log.contactNumber || '—';
                  const templateLabel = resolveTemplateLabel(log);
                  const campaignLabel = resolveCampaignLabel(log);
                  const status = log.status || '—';
                  const style = getStatusStyle(status);
                  const showError = isFailedLog(log);

                  return (
                    <tr key={log.id ?? `${recipientNumber}-${log.createdAt}`} className="group transition-colors hover:bg-[#f8fafc]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]">
                            <Phone size={16} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#111b21]">{recipientName}</p>
                            <p className="truncate text-[11px] font-medium text-[#8696a0]" title={recipientNumber}>
                              {recipientNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-start gap-2">
                          <MessageSquare size={14} className="mt-0.5 shrink-0 text-[#8696a0]" />
                          <p
                            className="max-w-[280px] line-clamp-2 text-[13px] font-medium leading-relaxed text-[#111b21]"
                            title={log.message || ''}
                          >
                            {log.message || '—'}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <p className="text-[13px] font-semibold text-[#111b21]">{templateLabel}</p>
                        {log.templateId != null && (
                          <p className="text-[10px] font-medium text-[#8696a0]">
                            {fillI18nTemplate(t('sms.logs.templateIdHint'), { id: log.templateId })}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <p className="text-[12px] font-medium text-[#54656f]">{campaignLabel}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-tight ${style.bg} ${style.border} ${style.text}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                            {translateLogStatus(t, status, log.statusRaw)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center">
                          {showError ? (
                            <div
                              className="cursor-help rounded-full p-1 text-rose-600 transition-colors hover:bg-rose-50"
                              onMouseEnter={() => setHoveredError(log)}
                              onMouseLeave={() => setHoveredError(null)}
                            >
                              <AlertTriangle size={16} strokeWidth={2.5} />
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="text-[12px] font-medium text-[#3b4a54]">{formatDateTime(log.createdAt)}</p>
                        {log.id != null && (
                          <p className="text-[10px] text-[#8696a0]">
                            {fillI18nTemplate(t('sms.logs.logIdHint'), { id: log.id })}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#f0f2f5] bg-[#f8fafc] px-6 py-4">
          <p className="text-[12px] font-medium text-[#667781]">{paginationText}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-50"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!hasMore || loading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {hoveredError && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 5 }}
            style={{
              position: 'fixed',
              top: Math.min(mousePos.y + 15, window.innerHeight - 150),
              left: Math.min(mousePos.x + 15, window.innerWidth - 280),
              zIndex: 1001,
            }}
            className="pointer-events-none w-64 overflow-hidden rounded-xl border border-rose-200 bg-white shadow-2xl"
          >
            <div className="bg-rose-600 p-2.5 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} />
                <p className="text-[11px] font-bold uppercase tracking-wider">{t('sms.logs.deliveryFailure')}</p>
              </div>
            </div>
            <div className="bg-rose-50/50 p-3.5">
              <p className="mb-0.5 text-[10px] font-bold uppercase text-rose-800">
                {t('sms.logs.errorMessageLabel')}
              </p>
              <p className="text-[11px] font-medium leading-relaxed text-rose-900">
                {hoveredError.error || t('sms.logs.errorDetailUnavailable')}
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-rose-100 bg-rose-50 px-3.5 py-2">
              <span className="truncate text-[9px] font-bold uppercase text-rose-400">
                {hoveredError.contactNumber}
              </span>
              <span className="text-[9px] font-medium text-rose-400">{formatDateTime(hoveredError.createdAt)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SubPageWrapper>
  );
}
