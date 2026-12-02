import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  History,
  Mail,
  CheckCircle,
  Clock,
  FileText,
  Settings,
} from 'lucide-react';
import { listEmailLogs, parseEmailLogsResponse } from '../../services/emailLogsService';
import {
  listEmailTemplates,
  getTemplateId,
  getTemplateName,
  normalizeEmailTemplateList,
} from '../../services/emailService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper, StatCard } from '../ui';
import { useLanguage } from '../../i18n';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };
const PAGE_SIZE = 50;

function fillI18nTemplate(str, vars) {
  if (!str) return '';
  return String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

const LOG_STATUS_KEYS = {
  sent: 'emailLogs.statusSent',
  delivered: 'emailLogs.statusDelivered',
  failed: 'emailLogs.statusFailed',
  pending: 'emailLogs.statusPending',
  bounced: 'emailLogs.statusBounced',
  opened: 'emailLogs.statusOpened',
  clicked: 'emailLogs.statusClicked',
};

function translateLogStatus(t, status, statusRaw) {
  const s = (status || '').toLowerCase();
  const k = LOG_STATUS_KEYS[s];
  if (k) return t(k);
  return statusRaw || status || '—';
}

const EmailLogs = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [hoveredError, setHoveredError] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const templateById = useMemo(() => {
    const map = new Map();
    templates.forEach((tpl) => {
      const id = getTemplateId(tpl);
      if (id != null) map.set(String(id), tpl);
    });
    return map;
  }, [templates]);

  const resolveTemplateLabel = useCallback(
    (log) => {
      const id = log.templateId;
      if (id == null) return '—';
      const tpl = templateById.get(String(id));
      if (tpl) return getTemplateName(tpl);
      return fillI18nTemplate(t('emailLogs.templateIdLabel'), { id: String(id) });
    },
    [templateById, t],
  );

  const fetchLogs = async (currentPage = 1) => {
    try {
      setLoading(true);
      setFetchError('');
      const offset = (currentPage - 1) * PAGE_SIZE;
      const res = await listEmailLogs({ limit: PAGE_SIZE, offset });
      const { logs: newLogs } = parseEmailLogsResponse(res);
      setLogs(newLogs);
      setHasMore(newLogs.length >= PAGE_SIZE);
    } catch (error) {
      console.error('Error fetching email logs:', error);
      setFetchError(error?.message || t('emailLogs.loadError'));
      setLogs([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await listEmailTemplates();
      setTemplates(normalizeEmailTemplateList(res));
    } catch (err) {
      console.error('Error fetching email templates:', err);
    }
  };

  useEffect(() => {
    fetchLogs(page);
  }, [page]);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleMouseMove = (e) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return t('emailLogs.datePlaceholder');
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
      case 'opened':
      case 'clicked':
        return { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]', dot: 'bg-[#1d4ed8]' };
      case 'failed':
      case 'bounced':
        return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100', dot: 'bg-rose-600' };
      case 'pending':
        return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', dot: 'bg-amber-500' };
      default:
        return { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]', dot: 'bg-[#8696a0]' };
    }
  };

  const isSuccessStatus = (status) => {
    const s = (status || '').toLowerCase();
    return s === 'sent' || s === 'delivered' || s === 'opened' || s === 'clicked';
  };

  const isFailedLog = (log) => {
    const s = (log.status || '').toLowerCase();
    return s === 'failed' || s === 'bounced' || Boolean(log.error);
  };

  const stats = useMemo(() => {
    const total = logs.length;
    const sent = logs.filter((l) => isSuccessStatus(l.status)).length;
    const failed = logs.filter((l) => isFailedLog(l)).length;
    const pending = logs.filter((l) => (l.status || '').toLowerCase() === 'pending').length;

    return [
      {
        label: t('emailLogs.statTotalProcessed'),
        value: total,
        icon: History,
        accent: 'brand',
        onClick: () => setStatusFilter('ALL'),
        active: statusFilter === 'ALL',
        hint: total === 0 ? t('emailLogs.statHintNoLogs') : '',
      },
      {
        label: t('emailLogs.statSent'),
        value: sent,
        icon: CheckCircle,
        accent: 'teal',
        onClick: () => setStatusFilter('SENT'),
        active: statusFilter === 'SENT',
      },
      {
        label: t('emailLogs.statPending'),
        value: pending,
        icon: Clock,
        accent: 'blue',
        onClick: () => setStatusFilter('PENDING'),
        active: statusFilter === 'PENDING',
      },
      {
        label: t('emailLogs.statFailed'),
        value: failed,
        icon: AlertTriangle,
        accent: 'rose',
        onClick: () => setStatusFilter('FAILED'),
        active: statusFilter === 'FAILED',
        hint: failed > 0 ? t('emailLogs.statHintReviewFailures') : '',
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
    if (!localSearch) return result;
    const q = localSearch.toLowerCase();
    return result.filter((log) => {
      const templateLabel = resolveTemplateLabel(log).toLowerCase();
      return (
        (log.email || '').toLowerCase().includes(q) ||
        (log.name || '').toLowerCase().includes(q) ||
        (log.subject || '').toLowerCase().includes(q) ||
        templateLabel.includes(q) ||
        String(log.templateId ?? '').includes(q) ||
        String(log.id ?? '').includes(q)
      );
    });
  }, [logs, localSearch, statusFilter, resolveTemplateLabel]);

  const paginationText = useMemo(
    () => fillI18nTemplate(t('emailLogs.pagination'), { count: filteredLogs.length, page }),
    [t, filteredLogs.length, page],
  );

  return (
    <PageWrapper
      title={t('emailLogs.pageTitle')}
      subtitle={t('emailLogs.pageSubtitle')}
      icon={History}
      searchQuery={localSearch}
      onSearchChange={setLocalSearch}
      searchPlaceholder={t('emailLogs.searchPlaceholder')}
      headerRight={
        <>
          <ActionBtn
            onClick={() => navigate('/dashboard/email/setup')}
            title={t('email.navSettings')}
          >
            <Settings size={16} />
          </ActionBtn>
          <ActionBtn onClick={() => fetchLogs(page)} title={t('emailLogs.refreshTitle')}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </ActionBtn>
        </>
      }
    >
      <SubPageWrapper innerClassName="space-y-5">
        {fetchError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700">
            {fetchError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <div
              key={i}
              onClick={stat.onClick}
              className={`transition-all ${stat.onClick ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]' : ''}`}
            >
              <StatCard
                label={stat.label}
                value={stat.value}
                icon={stat.icon}
                accent={stat.accent}
              />
              {stat.hint && (
                <p className="mt-1 px-2 text-[10px] font-medium italic text-[#8696a0]">{stat.hint}</p>
              )}
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="overflow-x-auto" onMouseMove={handleMouseMove}>
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colRecipient')}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colSubject')}
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colTemplate')}
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colStatus')}
                  </th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colError')}
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">
                    {t('emailLogs.colSentAt')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" />
                        <p className="text-[12px] font-medium text-[#667781]">{t('emailLogs.loadingLogs')}</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-20 text-center text-[13px] text-[#667781]">
                      {fetchError ? t('emailLogs.emptyAfterError') : t('emailLogs.emptyMessages')}
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const recipientName = log.name || t('emailLogs.unknownRecipient');
                    const recipientEmail = log.email || '—';
                    const subject = log.subject || t('emailLogs.noSubject');
                    const templateLabel = resolveTemplateLabel(log);
                    const status = log.status || '—';
                    const style = getStatusStyle(status);
                    const showError = isFailedLog(log);

                    return (
                      <tr key={log.id} className="group transition-colors hover:bg-[#f8fafc]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]">
                              <Mail size={16} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#111b21]">{recipientName}</p>
                              <p className="truncate text-[11px] font-medium text-[#8696a0]" title={recipientEmail}>
                                {recipientEmail}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 items-start gap-2">
                            <FileText size={14} className="mt-0.5 shrink-0 text-[#8696a0]" />
                            <p className="max-w-[280px] truncate text-[13px] font-medium text-[#111b21]" title={subject}>
                              {subject}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <p className="text-[13px] font-semibold text-[#111b21]">{templateLabel}</p>
                          {log.templateId != null && (
                            <p className="text-[10px] font-medium text-[#8696a0]">
                              {fillI18nTemplate(t('emailLogs.templateIdHint'), { id: log.templateId })}
                            </p>
                          )}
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
                          <p className="text-[12px] font-medium text-[#3b4a54]">{formatDateTime(log.sentAt)}</p>
                          {log.id != null && (
                            <p className="text-[10px] text-[#8696a0]">
                              {fillI18nTemplate(t('emailLogs.logIdHint'), { id: log.id })}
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
      </SubPageWrapper>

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
                <p className="text-[11px] font-bold uppercase tracking-wider">
                  {t('emailLogs.deliveryFailure')}
                </p>
              </div>
            </div>
            <div className="bg-rose-50/50 p-3.5">
              <div>
                <p className="mb-0.5 text-[10px] font-bold uppercase text-rose-800">
                  {t('emailLogs.forensicMessageLabel')}
                </p>
                <p className="text-[11px] font-medium leading-relaxed text-rose-900">
                  {hoveredError.error || t('emailLogs.errorDetailUnavailable')}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-rose-100 bg-rose-50 px-3.5 py-2">
              <span className="truncate text-[9px] font-bold uppercase text-rose-400">{hoveredError.email}</span>
              <span className="text-[9px] font-medium text-rose-400">{formatDateTime(hoveredError.sentAt)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
};

export default EmailLogs;
