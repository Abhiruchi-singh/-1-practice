import React, { useEffect, useState, useMemo } from 'react';
import { describeMetaError } from '../../utils/metaErrorLabels';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  History,
  Layout,
  Eye,
  X,
  CheckCircle,
  Filter,
} from 'lucide-react';
import marketingService from '../../services/marketingService';
import MessageLogDateRangePicker from './MessageLogDateRangePicker';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper, StatCard } from '../ui';
import { useLanguage } from '../../i18n';
import {
  downloadWhatsappMessageLogExcel,
  hasBackendExcelUrl,
} from '../../utils/whatsappCampaignLogsExcel';
import excelIconSrc from '../../assets/microsoft-excel.svg';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

function fillI18nTemplate(str, vars) {
  if (!str) return '';
  return String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

const MSG_STATUS_KEYS = {
  delivered: 'whatsappMessages.statusDelivered',
  accepted: 'whatsappMessages.statusAccepted',
  read: 'whatsappMessages.statusRead',
  failed: 'whatsappMessages.statusFailed',
  sent: 'whatsappMessages.statusSent',
  skipped: 'whatsappLogs.statusSkipped',
  excluded: 'whatsappLogs.statusSkipped',
};

function translateMessageStatus(t, status) {
  const s = (status || '').toLowerCase();
  const k = MSG_STATUS_KEYS[s];
  return k ? t(k) : (status || '');
}

const LogFilterSelect = ({ label, value, onChange, options, className = '' }) => (
  <div className={`min-w-[140px] space-y-1 ${className}`}>
    <label className="px-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">{label}</label>
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-[#e9edef] bg-[#f8fafc] px-3 pr-8 text-[12px] font-medium text-[#111b21] transition-colors hover:bg-[#f0f2f5] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]" />
    </div>
  </div>
);

const MessageLogs = () => {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  
  const getDefaultDates = () => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 30);
    return {
      from: from.toISOString().split('T')[0],
      to: to.toISOString().split('T')[0]
    };
  };

  const [dates, setDates] = useState(getDefaultDates());
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [offset] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [hoveredTemplate, setHoveredTemplate] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [hoveredError, setHoveredError] = useState(null);
  const [exportingLogId, setExportingLogId] = useState(null);
  const [funnelStats, setFunnelStats] = useState(null);

  const getLogId = (log) => log?.id ?? log?.message_id ?? null;

  const buildExportLabels = () => ({
    recipientName: t('whatsappMessages.colRecipient'),
    phone: t('whatsappMessages.exportColPhone'),
    template: t('whatsappMessages.colTemplate'),
    category: t('whatsappMessages.colCategory'),
    status: t('whatsappMessages.colStatus'),
    errorCode: t('whatsappMessages.errorCodeLabel'),
    errorMessage: t('whatsappMessages.forensicMessageLabel'),
    sentAt: t('whatsappMessages.colSentAt'),
    messageId: t('whatsappMessages.exportColMessageId'),
    auditId: t('whatsappMessages.auditIdLabel').replace(/:$/, ''),
    unknownRecipient: t('whatsappMessages.unknownRecipient'),
  });

  const handleExportMessageLog = async (log, event) => {
    event?.stopPropagation?.();

    if (hasBackendExcelUrl(log)) {
      window.open(log.excel_url, '_blank', 'noopener,noreferrer');
      return;
    }

    const logId = getLogId(log);
    setExportingLogId(logId);
    try {
      downloadWhatsappMessageLogExcel(log, {
        dateLocale,
        labels: buildExportLabels(),
      });
    } catch (error) {
      console.error('Error exporting message log:', error);
      alert(t('whatsappMessages.exportFailed'));
    } finally {
      setExportingLogId(null);
    }
  };

  const hasActiveFilters = statusFilter !== 'ALL' || categoryFilter !== 'ALL' || Boolean(localSearch);

  const clearAllFilters = () => {
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setLocalSearch('');
  };

  const fetchLogs = async (currentPage = 1) => {
    try {
      setLoading(true);
      const res = await marketingService.getAllWhatsappLogs(dates.from, dates.to, currentPage, offset);
      const newLogs = res?.data || res?.response?.data || res?.response || (Array.isArray(res) ? res : []);
      setLogs(newLogs);
      setHasMore(newLogs.length >= offset);
    } catch (error) {
      console.error("Error fetching logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await marketingService.getTemplates();
      setTemplates(res?.response?.data || []);
    } catch (err) {
      console.error("Error fetching templates:", err);
    }
  };

  // Fetch all campaigns, then call getCampaignFunnelAnalytics for each
  // and aggregate the counts into a single KPI summary.
  const fetchFunnelStats = async () => {
    try {
      const res = await marketingService.getCampaigns();
      const list = res?.data || res?.response?.data || res?.response || (Array.isArray(res) ? res : []);
      if (!list.length) {
        setFunnelStats(null);
        return;
      }

      const results = await Promise.allSettled(
        list.map((c) => {
          const cid = c.campaign_id || c.campaignId || c.id;
          return cid ? marketingService.getCampaignFunnelAnalytics(cid) : Promise.reject(new Error('no id'));
        })
      );

      let uploaded = 0, sent = 0, delivered = 0, read = 0, failed = 0, responded = 0;
      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value?.responseCode === '00' && result.value?.data?.counts) {
          const c = result.value.data.counts;
          uploaded += Number(c.uploaded) || 0;
          sent += Number(c.sent) || 0;
          delivered += Number(c.delivered) || 0;
          read += Number(c.read) || 0;
          failed += Number(c.failed) || 0;
          responded += Number(c.responded) || 0;
        }
      });

      setFunnelStats({ uploaded, sent, delivered, read, failed, responded });
    } catch (error) {
      console.error("Error fetching funnel stats:", error);
      setFunnelStats(null);
    }
  };

  useEffect(() => {
    fetchLogs(page);
    fetchTemplates();
    fetchFunnelStats();
  }, [page, dates.from, dates.to]);

  const handleMouseMove = (e) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return t('whatsappMessages.datePlaceholder');
    const date = new Date(dateStr);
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
      case 'accepted':
        return { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]', dot: 'bg-[#1d4ed8]' };
      case 'read':
        return { bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', border: 'border-[#d7ecf7]', dot: 'bg-[#0369a1]' };
      case 'failed':
        return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100', dot: 'bg-rose-600' };
      case 'skipped':
      case 'excluded':
        return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', dot: 'bg-amber-500' };
      default:
        return { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]', dot: 'bg-[#8696a0]' };
    }
  };

  const stats = useMemo(() => {
    // Use aggregated funnel analytics data for KPI cards when available;
    // fall back to page-level log counts.
    const total = funnelStats ? funnelStats.uploaded : logs.length;
    const delivered = funnelStats ? funnelStats.delivered
      : logs.filter(l => (l.status || '').toLowerCase() === 'delivered' || (l.status || '').toLowerCase() === 'accepted').length;
    const read = funnelStats ? funnelStats.read
      : logs.filter(l => (l.status || '').toLowerCase() === 'read').length;
    const failed = funnelStats ? funnelStats.failed
      : logs.filter(l => (l.status || '').toLowerCase() === 'failed').length;

    const readRate = delivered > 0 ? Math.round((read / delivered) * 100) : 0;

    return [
      {
        label: t('whatsappMessages.statTotalProcessed'),
        value: total.toLocaleString(dateLocale),
        icon: History,
        accent: 'brand',
        onClick: () => setStatusFilter('ALL'),
        active: statusFilter === 'ALL',
        hint: total === 0 ? t('whatsappMessages.statHintNoLogs') : '',
      },
      {
        label: t('whatsappMessages.statDelivered'),
        value: delivered.toLocaleString(dateLocale),
        icon: CheckCircle,
        accent: 'teal',
        onClick: () => setStatusFilter('DELIVERED'),
        active: statusFilter === 'DELIVERED',
      },
      {
        label: t('whatsappMessages.statReadRate'),
        value: `${readRate}%`,
        icon: Eye,
        accent: 'blue',
      },
      {
        label: t('whatsappMessages.statFailed'),
        value: failed.toLocaleString(dateLocale),
        icon: AlertTriangle,
        accent: 'rose',
        onClick: () => setStatusFilter('FAILED'),
        active: statusFilter === 'FAILED',
        hint: failed > 0 ? t('whatsappMessages.statHintReviewFailures') : '',
      },
    ];
  }, [logs, statusFilter, t, funnelStats, dateLocale]);

  const statusFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: t('whatsappMessages.filterStatusAll') },
      { value: 'DELIVERED', label: t('whatsappMessages.filterStatusDelivered') },
      { value: 'READ', label: t('whatsappMessages.filterStatusRead') },
      { value: 'FAILED', label: t('whatsappMessages.filterStatusFailed') },
    ],
    [t]
  );

  const categoryFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: t('whatsappMessages.filterCategoryAll') },
      { value: 'CAMPAIGN', label: t('whatsappMessages.filterCategoryCampaign') },
      { value: 'MESSAGE', label: t('whatsappMessages.filterCategoryMessage') },
    ],
    [t]
  );

  const filteredLogs = useMemo(() => {
    let result = logs;

    if (statusFilter === 'DELIVERED') {
      result = result.filter((l) => {
        const s = (l.status || '').toLowerCase();
        return s === 'delivered' || s === 'accepted';
      });
    } else if (statusFilter === 'READ') {
      result = result.filter((l) => (l.status || '').toLowerCase() === 'read');
    } else if (statusFilter === 'FAILED') {
      result = result.filter((l) => (l.status || '').toLowerCase() === 'failed');
    }

    if (categoryFilter !== 'ALL') {
      result = result.filter((l) => (l.category || '').toUpperCase() === categoryFilter);
    }

    if (!localSearch) return result;

    const query = localSearch.toLowerCase();
    return result.filter((log) =>
      (log.contact || '').toLowerCase().includes(query) ||
      (log.contact_name || '').toLowerCase().includes(query) ||
      (log.template_name || '').toLowerCase().includes(query)
    );
  }, [logs, localSearch, statusFilter, categoryFilter]);

  const paginationText = useMemo(
    () => fillI18nTemplate(t('whatsappMessages.pagination'), { count: filteredLogs.length, page }),
    [t, filteredLogs.length, page]
  );

  // Build a page-number list for the pagination control.
  // Since the API doesn't return a total count, we show pages around the
  // current page. If hasMore is true we always include a "next" hint.
  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxVisible = 5;
    if (hasMore) {
      // Show current page and a few ahead (capped) since we know there are more
      const last = page + 2;
      for (let p = 1; p <= last; p++) pages.push(p);
      if (last < page + 2) {
        pages.push('...');
      }
      pages.push('...');
    } else {
      // Last page reached — show a window around current page
      const start = Math.max(1, page - 2);
      const end = page;
      if (start > 1) {
        pages.push(1);
        if (start > 2) pages.push('...');
      }
      for (let p = start; p <= end; p++) pages.push(p);
    }
    // De-duplicate and cap to maxVisible+2 (including ellipsis)
    const deduped = [];
    pages.forEach((p) => {
      if (deduped[deduped.length - 1] !== p) deduped.push(p);
    });
    return deduped.slice(0, maxVisible + 2);
  }, [page, hasMore]);

  const handleDateRangeChange = ({ from: nextFrom, to: nextTo }) => {
    setDates({ from: nextFrom, to: nextTo });
    setPage(1);
  };

  return (
    <PageWrapper
      title={t('whatsappMessages.pageTitle')}
      subtitle={t('whatsappMessages.pageSubtitle')}
      icon={History}
      searchQuery={localSearch}
      onSearchChange={setLocalSearch}
      searchPlaceholder={t('whatsappMessages.searchPlaceholder')}
      headerRight={
        <ActionBtn onClick={() => fetchLogs(page)} title={t('whatsappMessages.refreshTitle')}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </ActionBtn>
      }
    >
      <SubPageWrapper innerClassName="space-y-5">
        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <div
              key={i}
              onClick={stat.onClick}
              className={`cursor-pointer transition-all ${stat.onClick ? 'hover:scale-[1.02] active:scale-[0.98]' : ''}`}
            >
              <StatCard
                label={stat.label}
                value={stat.value}
                icon={stat.icon}
                accent={stat.accent}
              />
              {stat.hint && (
                <p className="mt-1 px-2 text-[10px] font-medium text-[#8696a0] italic">{stat.hint}</p>
              )}
            </div>
          ))}
        </div>

        {/* Logs Table */}
        <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#f0f2f5] bg-[#f8fafc] px-4 py-3">
            <div className="min-w-[200px] space-y-1">
              <label className="px-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                {t('whatsappMessages.filterDateLabel')}
              </label>
              <MessageLogDateRangePicker
                from={dates.from}
                to={dates.to}
                onRangeChange={handleDateRangeChange}
                dateLocale={dateLocale}
                ariaLabel={t('whatsappMessages.dateRangePickerAria')}
                labelTabFrom={t('whatsappMessages.dateTabFrom')}
                labelTabTo={t('whatsappMessages.dateTabTo')}
                labelPrevMonth={t('whatsappMessages.prevMonth')}
                labelNextMonth={t('whatsappMessages.nextMonth')}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="px-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                {t('whatsappMessages.filterStatusLabel')}
              </label>
              <div
                role="tablist"
                aria-label={t('whatsappMessages.filterStatusLabel')}
                className="flex h-9 min-w-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-[#e9edef] bg-white p-1 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="mr-0.5 inline-flex items-center border-r border-[#e9edef] px-2 pr-2 text-[#8696a0]">
                  <Filter size={12} strokeWidth={2.3} aria-hidden />
                </div>
                {statusFilterOptions.map((option) => {
                  const isActive = statusFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(option.value)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/30 ${
                        isActive
                          ? 'bg-[#1d4ed8] text-white shadow-sm'
                          : 'text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <LogFilterSelect
              label={t('whatsappMessages.filterCategoryLabel')}
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categoryFilterOptions}
            />
            {hasActiveFilters && (
              <>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mb-0.5 flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#bfdbfe] bg-[#dbeafe]/90 px-3 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#bfdbfe] hover:text-[#1e3a8a]"
                >
                  <X size={12} strokeWidth={2.5} />
                  {t('whatsappMessages.clearFilter')}
                </button>
                <p className="pb-1 text-[11px] font-medium text-[#667781]">
                  {fillI18nTemplate(t('whatsappMessages.filterResults'), {
                    filtered: filteredLogs.length,
                    total: logs.length,
                  })}
                </p>
              </>
            )}
          </div>
          <div className="overflow-x-auto" onMouseMove={handleMouseMove}>
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colRecipient')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colTemplate')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colCategory')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colStatus')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colError')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colSentAt')}</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{t('whatsappMessages.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" />
                        <p className="text-[12px] font-medium text-[#667781]">{t('whatsappMessages.loadingLogs')}</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-20 text-center text-[13px] text-[#667781]">
                      {t('whatsappMessages.emptyMessages')}
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log, idx) => {
                    const recipientName = log.contact_name || log.name || t('whatsappMessages.unknownRecipient');
                    const recipientPhone = log.contact || log.phone || '---';
                    const templateName = log.template_name || log.templateName || '---';
                    const category = log.message_category || log.category || 'MARKETING';
                    const status = log.status || log.state || 'sent';
                    const style = getStatusStyle(status);
                    const isFailed = status?.toLowerCase() === 'failed';
                    
                    return (
                      <tr key={log.id || idx} className="hover:bg-[#f8fafc] transition-colors group">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[13px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                              {recipientName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#111b21]">{recipientName}</p>
                              <p className="text-[11px] font-medium text-[#8696a0]">{recipientPhone}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-[13px] font-semibold text-[#111b21]">{templateName}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center justify-center rounded-md bg-[#f0f2f5] px-2 py-0.5 text-[10px] font-bold uppercase text-[#667781]">
                            {category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-tight ${style.bg} ${style.border} ${style.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                                {translateMessageStatus(t, status)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center">
                            {isFailed ? (
                                <div 
                                  className="text-rose-600 cursor-help p-1 rounded-full hover:bg-rose-50 transition-colors"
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
                        <td className="px-4 py-3 text-center">
                          <p className="text-[12px] font-medium text-[#3b4a54]">{formatDateTime(log.indate || log.timestamp || log.created_at)}</p>
                        </td>
                        <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-wrap items-center justify-center gap-1">
                             <ActionBtn 
                               onMouseEnter={() => setHoveredTemplate(log)}
                               onMouseLeave={() => setHoveredTemplate(null)}
                               title={t('whatsappMessages.previewTemplateTitle')}
                             >
                               <Eye size={16} />
                             </ActionBtn>
                             <MessageLogExportButton
                               onClick={(e) => handleExportMessageLog(log, e)}
                               isExporting={exportingLogId === getLogId(log)}
                               t={t}
                             />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2f5] bg-[#f8fafc] px-6 py-4">
            <p className="text-[12px] font-medium text-[#667781]">
              {paginationText}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-50"
              >
                <ChevronLeft size={16} />
              </button>
              {pageNumbers.map((p, i) =>
                p === '...' ? (
                  <span key={`ellipsis-${i}`} className="px-1 text-[12px] font-medium text-[#8696a0]">…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    disabled={loading}
                    className={`flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-[12px] font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                      p === page
                        ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                        : 'border-[#e9edef] bg-white text-[#111b21] hover:bg-[#f0f2f5]'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={!hasMore || loading}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </SubPageWrapper>

      {/* Preview Tooltip */}
      <AnimatePresence>
        {hoveredTemplate && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            style={{ 
              position: 'fixed', 
              top: Math.min(mousePos.y + 15, window.innerHeight - 250), 
              left: Math.min(mousePos.x + 15, window.innerWidth - 300),
              zIndex: 1000
            }}
            className="w-64 overflow-hidden rounded-2xl border border-[#e9edef] bg-[#efeae2] shadow-2xl pointer-events-none"
          >
            <div className="bg-[#1e3a8a] p-3 text-white">
              <div className="flex items-center gap-2">
                <Layout size={14} />
                <p className="text-[12px] font-bold">{t('whatsappMessages.templatePreview')}</p>
              </div>
              <p className="text-[10px] text-white/70 truncate">{hoveredTemplate.template_name}</p>
            </div>
            <div 
              className="p-4 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: 'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")' }}
            >
              <div className="rounded-xl rounded-tl-none bg-white p-3 shadow-sm">
                <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#111b21]">
                  {(() => {
                    const tName = hoveredTemplate.template_name || hoveredTemplate.template_id || hoveredTemplate.templateName;
                    const matched = templates.find((tpl) => tpl.name === tName || tpl.id === tName || tpl.template_id === tName);
                    if (matched) {
                        return matched.components?.find(comp => comp.type === 'BODY')?.text || t('whatsappMessages.noBodyInTemplate');
                    }
                    return hoveredTemplate.body || hoveredTemplate.message || t('whatsappMessages.noContentSnapshot');
                  })()}
                </p>
                <div className="mt-2 flex items-center justify-between opacity-50">
                   <span className="text-[8px] font-bold uppercase">{hoveredTemplate.message_category}</span>
                   <span className="text-[8px]">{formatDateTime(hoveredTemplate.indate)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Error Tooltip */}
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
              zIndex: 1001
            }}
            className="w-64 overflow-hidden rounded-xl border border-rose-200 bg-white shadow-2xl pointer-events-none"
          >
            <div className="bg-rose-600 p-2.5 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} />
                <p className="text-[11px] font-bold uppercase tracking-wider">{t('whatsappMessages.deliveryFailure')}</p>
              </div>
            </div>
            <div className="p-3.5 bg-rose-50/50">
              <div className="mb-2">
                <p className="text-[10px] font-bold text-rose-800 uppercase mb-0.5">{t('whatsappMessages.errorCodeLabel')}</p>
                <code className="text-[11px] font-mono font-bold text-rose-600 bg-rose-100/50 px-1.5 py-0.5 rounded">
                  {hoveredError.error_code || 'N/A'}
                </code>
                {describeMetaError(hoveredError.error_code) && (
                  <p className="mt-1 text-[10px] font-semibold leading-snug text-rose-800">
                    {describeMetaError(hoveredError.error_code)}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[10px] font-bold text-rose-800 uppercase mb-0.5">{t('whatsappMessages.forensicMessageLabel')}</p>
                <p className="text-[11px] font-medium leading-relaxed text-rose-900">
                  {hoveredError.error || t('whatsappMessages.errorDetailUnavailable')}
                </p>
              </div>
            </div>
            <div className="px-3.5 py-2 border-t border-rose-100 bg-rose-50 flex items-center justify-between">
                <span className="text-[9px] font-bold text-rose-400 uppercase">{t('whatsappMessages.auditIdLabel')} {String(hoveredError.id || '').slice(-8) || '---'}</span>
                <span className="text-[9px] font-medium text-rose-400">{formatDateTime(hoveredError.indate)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
};

const MessageLogExportButton = ({ onClick, isExporting, t }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={isExporting}
    title={isExporting ? t('whatsappMessages.exportGenerating') : t('whatsappMessages.exportCsvTitle')}
    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#93c5fd] bg-white px-1.5 py-1 text-[10px] font-semibold text-[#1e40af] transition-colors hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {isExporting ? (
      <Loader2 size={13} className="animate-spin shrink-0" />
    ) : (
      <img
        src={excelIconSrc}
        alt=""
        aria-hidden="true"
        className="shrink-0 object-contain"
        style={{ width: 14, height: 14 }}
      />
    )}
    {t('whatsappMessages.exportDownload')}
  </button>
);

export default MessageLogs;
