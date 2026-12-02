import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  FolderPlus,
  Loader2,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  Reply,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Smartphone,
  Users,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import marketingService from '../../services/marketingService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { Avatar, SpinnerPage, SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';
import { buildClientChatOpenUrl } from '../ClientChat/routes';
import WhatsAppTemplateMessagePreview, { findCampaignTemplate } from './WhatsAppTemplateMessagePreview';
import CreateGroupWizard from '../AllContacts/components/CreateGroupWizard';
import BulkSelectionBar from '../AllContacts/components/BulkSelectionBar';
import { SELECTION_CONTACTS_LIMIT } from '../AllContacts/constants/pagination';
import { extractCampaignContactRows } from '../AllContacts/utils/campaignContactUtils';
import { normalizeContact } from '../AllContacts/utils/contactNormalize';
import {
  extractContactApiRows,
  getAudienceGroupName,
  isActiveAudienceGroup,
  isContactApiSuccess,
} from '../AllContacts/utils/audienceGroupUtils';
import { useToast } from '../shared/Toast';
import {
  applyCampaignLogFilters,
  buildCampaignContactLookup,
  buildCampaignKpiFilterOptions,
  DEFAULT_CAMPAIGN_LOG_FILTERS,
  enrichCampaignLog,
  formatCampaignDate,
  formatCampaignDateTime,
  getCampaignId,
  getCampaignLogRowKey,
  getCampaignMetrics,
  getStatusStyle,
  getStatusDotClass,
  hasActiveCampaignLogFilters,
  isCampaignKpiFilterActive,
  LOCALE_BY_LANG,
  normalizeCampaignKpiKey,
  parseMetric,
  pctOf,
  resolveLogContactId,
  resolveLogContactPhone,
  STATUS_LABEL_KEYS,
} from './campaignDetailUtils';
import {
  downloadWhatsappCampaignLogsExcel,
  hasBackendExcelUrl,
  parseWhatsappLogsResponse,
} from '../../utils/whatsappCampaignLogsExcel';
import { AiCallingFeature, canUseAiCalling } from '../../features/aiCampaignCalling';

function BackToCampaignsButton({ onClick, className = '', label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`group inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-[#667781] transition-colors hover:text-[#1d4ed8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2 sm:text-[13px] ${className}`.trim()}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#54656f] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors group-hover:border-[#93c5fd] group-hover:bg-[#eff6ff] group-hover:text-[#1d4ed8]">
        <ArrowLeft size={16} strokeWidth={2} aria-hidden />
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function StatusPill({ status, t, compact = false }) {
  const style = getStatusStyle(status);
  const key = STATUS_LABEL_KEYS[status?.toLowerCase()];
  const label = key ? t(key) : status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${style.bg} ${style.border} ${style.text} ${compact ? 'origin-left scale-90' : ''}`}
    >
      {label}
    </span>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  pct,
  accent = 'brand',
  active = false,
  onClick,
}) {
  const accents = {
    brand: 'bg-[#dbeafe] text-[#1d4ed8]',
    blue: 'bg-[#e8f4fb] text-[#1565c0]',
    sky: 'bg-[#e0f2fe] text-[#0369a1]',
    danger: 'bg-rose-50 text-rose-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  const interactive = typeof onClick === 'function';
  const className = [
    'w-full rounded-xl border p-3.5 text-left shadow-sm transition-all',
    active
      ? 'border-[#93c5fd] bg-[#eff6ff] ring-2 ring-[#dbeafe]'
      : 'border-[#e9edef] bg-white hover:shadow-md',
    interactive ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2' : '',
  ].filter(Boolean).join(' ');

  const body = (
    <div className="flex items-start gap-3">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accents[accent] || accents.brand}`}>
        <Icon size={16} strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[#8696a0]">{label}</p>
        <p className="mt-0.5 text-[22px] font-bold tabular-nums leading-none text-[#111b21]">{value}</p>
        {pct ? <p className="mt-1 text-[11px] font-semibold text-[#667781]">{pct}</p> : null}
      </div>
    </div>
  );

  if (!interactive) {
    return <div className={className}>{body}</div>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={className}
    >
      {body}
    </button>
  );
}

function CampaignLogStatusFilter({ filters, onSelectKpi, statusOptions, t }) {
  const activeKpi = normalizeCampaignKpiKey(filters?.kpi);

  if (!statusOptions.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex shrink-0 items-center gap-2">
        <Filter size={14} className="shrink-0 text-[#1e40af]" strokeWidth={2.25} aria-hidden />
        <p className="whitespace-nowrap text-[11px] font-semibold text-[#111b21] sm:text-[12px]">
          {t('whatsappLogs.filterByDeliveryStatus')}
        </p>
      </div>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {statusOptions.map((option) => {
          const isActive = activeKpi === option.key;
          const style = getStatusStyle(option.styleStatus);
          const dotClass = getStatusDotClass(option.styleStatus);

          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onSelectKpi?.(option.key)}
              aria-pressed={isActive}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                isActive
                  ? option.key === 'sent' || option.key === 'uploaded'
                    ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                    : `${style.bg} ${style.border} ${style.text}`
                  : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#bfdbfe] hover:text-[#111b21]'
              }`}
            >
              {option.key !== 'sent' && option.key !== 'uploaded' ? (
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden />
              ) : null}
              <span>{option.label}</span>
              <span
                className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
                  isActive
                    ? option.key === 'sent' || option.key === 'uploaded'
                      ? 'bg-[#dbeafe] text-[#1e40af]'
                      : 'bg-white/50'
                    : 'bg-[#f0f2f5] text-[#667781]'
                }`}
              >
                {option.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {activeKpi !== 'sent' ? (
        <button
          type="button"
          onClick={() => onSelectKpi?.('sent')}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#e9edef] bg-white px-2.5 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff]"
        >
          <RotateCcw size={11} strokeWidth={2.25} />
          {t('whatsappLogs.resetFilters')}
        </button>
      ) : null}
    </div>
  );
}

function CampaignLogsFilterBar({
  searchQuery,
  onSearchChange,
  filters,
  onSelectKpi,
  statusOptions,
  onCreateGroup,
  onExport,
  exporting,
  t,
}) {
  return (
    <div className="border-b border-[#f0f2f5] bg-gradient-to-b from-[#f8fafc] to-white px-4 pb-3 pt-2.5 sm:px-5 sm:pb-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <label className="relative flex min-w-0 flex-1 items-center">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
            strokeWidth={2.25}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={t('whatsappLogs.searchNamePhone')}
            className="h-10 w-full min-w-0 rounded-lg border border-[#e9edef] bg-white py-0 pl-9 pr-3 text-[12px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe]/60 sm:text-[13px]"
          />
        </label>

        <div className="flex items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={onCreateGroup}
            title={t('whatsappLogs.createGroup')}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3 text-[11px] font-semibold text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1e40af] sm:flex-none sm:text-[12px]"
          >
            <FolderPlus size={14} strokeWidth={2.25} className="shrink-0" />
            <span className="truncate">{t('whatsappLogs.createGroup')}</span>
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            title={t('whatsappLogs.export')}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#93c5fd] bg-[#eff6ff] px-3 text-[11px] font-semibold text-[#1e40af] transition-colors hover:bg-[#dbeafe] disabled:opacity-50 sm:flex-none sm:text-[12px]"
          >
            {exporting ? (
              <Loader2 size={14} className="shrink-0 animate-spin" />
            ) : (
              <Download size={14} strokeWidth={2.25} className="shrink-0" />
            )}
            <span className="truncate">{t('whatsappLogs.export')}</span>
          </button>
        </div>
      </div>

      {statusOptions.length > 0 ? (
        <div className="mt-2.5 border-t border-[#f0f2f5] pt-2.5">
          <CampaignLogStatusFilter
            filters={filters}
            onSelectKpi={onSelectKpi}
            statusOptions={statusOptions}
            t={t}
          />
        </div>
      ) : null}
    </div>
  );
}

function ContactsTable({
  logs,
  t,
  dateLocale,
  searchQuery,
  onSearchChange,
  filters,
  onSelectKpi,
  filterOptions,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpenChat,
  showFilters = true,
  onCreateGroup,
  onExport,
  exporting,
  flush = false,
}) {
  const filteredLogs = logs;

  const allSelected = filteredLogs.length > 0
    && filteredLogs.every((log, idx) => selectedIds.has(getCampaignLogRowKey(log, idx)));

  return (
    <div className={`overflow-hidden bg-white ${flush ? '-mx-4 -mb-4 rounded-b-2xl sm:-mx-5 sm:-mb-5' : 'rounded-xl border border-[#e9edef] shadow-sm'}`}>
      {showFilters && (
        <CampaignLogsFilterBar
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          filters={filters}
          onSelectKpi={onSelectKpi}
          statusOptions={filterOptions.statusOptions}
          onCreateGroup={onCreateGroup}
          onExport={onExport}
          exporting={exporting}
          t={t}
        />
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
              <th className="w-10 px-3 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => onToggleSelectAll(filteredLogs, !allSelected)}
                  className="rounded border-[#d1d7db]"
                />
              </th>
              <th className="px-3 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappLogs.colRecipient')}</th>
              <th className="px-3 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappLogs.colPhone')}</th>
              <th className="px-3 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappLogs.colStatus')}</th>
              <th className="px-3 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappLogs.colLastActivity')}</th>
              <th className="px-3 py-3 text-right text-[11px] font-semibold text-[#8696a0]">{t('whatsappLogs.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f2f5]">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-[13px] text-[#667781]">
                  {t('whatsappLogs.noRecipientLogsYet')}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log, idx) => {
                const rowKey = getCampaignLogRowKey(log, idx);
                const rName = log.contact_name || log.name || t('whatsappLogs.unknownRecipient');
                const rPhone = log.contact || log.phone || '—';
                const contactId = resolveLogContactId(log);
                const canOpenChat = Boolean(resolveLogContactPhone(log) || contactId);
                const isSelected = selectedIds.has(rowKey);

                return (
                  <tr key={rowKey} className={`transition-colors hover:bg-[#f8fafc] ${isSelected ? 'bg-[#eff6ff]/60' : ''}`}>
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(rowKey)}
                        className="rounded border-[#d1d7db]"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={rName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#111b21]">{rName}</p>
                          {contactId ? (
                            <p className="truncate text-[10px] font-medium text-[#8696a0]">ID: {contactId}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[12px] font-medium text-[#3b4a54]">{rPhone}</td>
                    <td className="px-3 py-3">
                      <StatusPill status={log.status || log.state} compact t={t} />
                    </td>
                    <td className="px-3 py-3 text-[11px] font-medium text-[#8696a0]">
                      {formatCampaignDateTime(log.indate || log.timestamp, dateLocale)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => onOpenChat(log)}
                          disabled={!canOpenChat}
                          title={t('whatsappLogs.openChatTitle')}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-2.5 text-[11px] font-semibold text-[#16a34a] transition-colors hover:border-[#86efac] hover:bg-[#dcfce7] disabled:cursor-not-allowed disabled:border-[#e9edef] disabled:bg-[#f8fafc] disabled:text-[#d1d7db]"
                        >
                          <FaWhatsapp size={14} className="shrink-0" aria-hidden />
                          <span>{t('whatsappLogs.colChat')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TABS = [
  { id: 'contacts', labelKey: 'whatsappLogs.tabContacts', icon: Users, showCount: true },
  { id: 'template', labelKey: 'whatsappLogs.tabMessage', icon: MessageSquare, showCount: false },
  { id: 'activity', labelKey: 'whatsappLogs.tabActivityLog', icon: Activity, showCount: false },
  { id: 'configuration', labelKey: 'whatsappLogs.tabConfiguration', icon: SlidersHorizontal, showCount: false },
];

export default function CampaignDetailPage() {
  const { campaignId: routeCampaignId } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const toast = useToast();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';

  const [campaign, setCampaign] = useState(null);
  const [logs, setLogs] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [campaignContacts, setCampaignContacts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [groupCreating, setGroupCreating] = useState(false);
  const [activeTab, setActiveTab] = useState('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [logFilters, setLogFilters] = useState(DEFAULT_CAMPAIGN_LOG_FILTERS);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showCreateGroupWizard, setShowCreateGroupWizard] = useState(false);
  const [wizardInitialSelected, setWizardInitialSelected] = useState([]);
  const [funnelAnalytics, setFunnelAnalytics] = useState(null);
  const contactsSectionRef = useRef(null);

  const campaignId = routeCampaignId;

  // AI Calling is only available to allowlisted users. For those users, checkbox
  // selection in the contacts table is repurposed to scope which contacts get
  // called (instead of opening the "create group" wizard).
  const aiCallingEnabled = canUseAiCalling();

  const loadCampaign = useCallback(async () => {
    const res = await marketingService.getCampaigns();
    const list = res?.data || res?.response?.data || res?.response || [];
    const found = list.find((c) => String(getCampaignId(c)) === String(campaignId));
    setCampaign(found || null);
    return found;
  }, [campaignId]);

  const loadLogs = useCallback(async (showLoader = true) => {
    if (!campaignId) {
      setLogs([]);
      setLogsLoading(false);
      return;
    }
    try {
      if (showLoader) setLogsLoading(true);
      const res = await marketingService.getWhatsappLogs(campaignId);
      setLogs(parseWhatsappLogsResponse(res));
    } catch (error) {
      console.error('Error fetching campaign logs:', error);
      setLogs([]);
    } finally {
      if (showLoader) setLogsLoading(false);
    }
  }, [campaignId]);

  const loadFunnelAnalytics = useCallback(async () => {
    if (!campaignId) {
      setFunnelAnalytics(null);
      return;
    }
    try {
      const res = await marketingService.getCampaignFunnelAnalytics(campaignId);
      if (res?.responseCode === '00' && res?.data) {
        setFunnelAnalytics(res.data);
      } else {
        setFunnelAnalytics(null);
      }
    } catch (error) {
      console.error('Error fetching campaign funnel analytics:', error);
      setFunnelAnalytics(null);
    }
  }, [campaignId]);

  const loadTemplates = useCallback(async () => {
    try {
      const numRes = await marketingService.getWhatsappNumbers();
      const numbers = numRes?.data || numRes?.response || [];
      if (numbers.length > 0) {
        const tempRes = await marketingService.getTemplates(numbers[0].phone_no_id);
        setTemplates(tempRes?.response?.data || []);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  }, []);

  const loadFilterData = useCallback(async () => {
    if (!campaignId) {
      setCampaignContacts([]);
      setGroups([]);
      return;
    }

    try {
      const [groupsRes, contactsRes] = await Promise.all([
        marketingService.getContactAudienceGroups({
          pageIndex: 1,
          recordPerPage: 1000,
          status: 'Y',
        }),
        marketingService.getCampaignContacts(campaignId, 1, SELECTION_CONTACTS_LIMIT).catch(() => null),
      ]);

      const groupsData = extractContactApiRows(groupsRes);
      setGroups(Array.isArray(groupsData) ? groupsData.filter(isActiveAudienceGroup) : []);

      const contactRows = extractCampaignContactRows(contactsRes);
      setCampaignContacts(Array.isArray(contactRows) ? contactRows.map(normalizeContact) : []);
    } catch (error) {
      console.error('Error fetching campaign filter data:', error);
      setCampaignContacts([]);
      setGroups([]);
    }
  }, [campaignId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await Promise.all([loadCampaign(), loadLogs(true), loadTemplates(), loadFilterData(), loadFunnelAnalytics()]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadCampaign, loadLogs, loadTemplates, loadFilterData, loadFunnelAnalytics]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([loadCampaign(), loadLogs(false), loadFilterData(), loadFunnelAnalytics()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!campaign) return;
    const newStatus = campaign.status === 'Running' ? 'N' : 'Y';
    const confirmMsg =
      newStatus === 'Y'
        ? t('whatsappCampaigns.confirmStart')
        : t('whatsappCampaigns.confirmPause');
    
    if (window.confirm(confirmMsg)) {
      try {
        const res = await marketingService.changeCampaignStatus({
          campaignId: campaign.id || campaign.campaign_id,
          status: newStatus,
          secret: "string"
        });
        if (res.responseCode === '00') {
          handleRefresh();
        } else {
          alert(res.responseMessage || t('whatsappCampaigns.statusUpdateFailed'));
        }
      } catch (err) {
        alert(t('whatsappCampaigns.operationFailed'));
      }
    }
  };

  const contactLookup = useMemo(
    () => buildCampaignContactLookup(campaignContacts),
    [campaignContacts],
  );

  const enrichedLogs = useMemo(
    () => logs.map((log) => enrichCampaignLog(log, contactLookup)),
    [logs, contactLookup],
  );

  const filteredLogs = useMemo(
    () => applyCampaignLogFilters(enrichedLogs, logFilters, { searchQuery }),
    [enrichedLogs, logFilters, searchQuery],
  );

  // For AI-calling-enabled users, scope the contacts passed to AiCallingFeature
  // by the checkbox selection: no selection (or all selected) => call everyone
  // in the current filter; a partial selection => call only the selected rows.
  const aiCallingLogs = useMemo(() => {
    if (!aiCallingEnabled) return filteredLogs;
    if (selectedIds.size === 0 || selectedIds.size >= filteredLogs.length) {
      return filteredLogs;
    }
    return filteredLogs.filter((log, idx) =>
      selectedIds.has(getCampaignLogRowKey(log, idx)),
    );
  }, [aiCallingEnabled, filteredLogs, selectedIds]);

  // Prefer funnel analytics API for metric counts; fall back to log-derived metrics.
  const metrics = useMemo(() => {
    const fallback = getCampaignMetrics(campaign || {}, logs);
    const counts = funnelAnalytics?.counts;
    if (!counts) return fallback;
    return {
      uploaded: parseMetric(counts.uploaded),
      sent: parseMetric(counts.sent) || fallback.sent,
      delivered: parseMetric(counts.delivered),
      read: parseMetric(counts.read),
      failed: parseMetric(counts.failed),
      skipped: parseMetric(counts.skipped) || fallback.skipped,
      replies: parseMetric(counts.responded),
      clicked: fallback.clicked,
    };
  }, [campaign, logs, funnelAnalytics]);

  // Percentages from the funnel analytics API (already calculated by backend).
  const funnelPct = useMemo(() => {
    const p = funnelAnalytics?.percentages;
    if (!p) return null;
    return {
      sent: p.sentOfSubmitted,
      delivered: p.deliveredOfSent,
      read: p.readOfDelivered,
      failed: p.failedOfSubmitted,
      replies: p.respondedOfRead,
      clicked: null,
    };
  }, [funnelAnalytics]);

  const matchedTemplate = findCampaignTemplate(templates, campaign || {});

  const statusFilterOptions = useMemo(
    () => buildCampaignKpiFilterOptions(metrics, t),
    [metrics, t],
  );

  const filterOptions = useMemo(
    () => ({ statusOptions: statusFilterOptions }),
    [statusFilterOptions],
  );

  const handleMetricFilter = useCallback((kpiKey) => {
    const nextKpi = normalizeCampaignKpiKey(kpiKey);
    setLogFilters((prev) => {
      const alreadyActive = isCampaignKpiFilterActive(nextKpi, prev);
      return {
        ...prev,
        kpi: alreadyActive && nextKpi !== 'sent' ? 'sent' : nextKpi,
      };
    });
    setActiveTab('contacts');
    requestAnimationFrame(() => {
      contactsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [logFilters, searchQuery]);

  const handleOpenChat = (log) => {
    const phone = resolveLogContactPhone(log);
    const contactId = resolveLogContactId(log);
    const name = log?.contact_name || log?.name || '';
    if (!phone && contactId == null) return;
    navigate(
      buildClientChatOpenUrl({
        contact: phone || undefined,
        contactId: contactId ?? undefined,
        name: name || undefined,
      }),
    );
  };

  const handleExport = async () => {
    if (!campaign) return;
    if (hasBackendExcelUrl(campaign) && !hasActiveCampaignLogFilters(logFilters, searchQuery)) {
      window.open(campaign.excel_url, '_blank', 'noopener,noreferrer');
      return;
    }
    const exportLogs = filteredLogs.length ? filteredLogs : logs;
    if (!exportLogs.length) {
      alert(t('whatsappLogs.exportNoLogs'));
      return;
    }
    setExporting(true);
    try {
      downloadWhatsappCampaignLogsExcel(exportLogs, campaign, {
        dateLocale,
        labels: {
          recipientName: t('whatsappLogs.colRecipient'),
          phone: t('whatsappLogs.colPhone'),
          status: t('whatsappLogs.colStatus'),
          template: t('whatsappLogs.colTemplate'),
          timestamp: t('whatsappLogs.colTimestamp'),
          errorCode: t('whatsappLogs.errorCodeLabel'),
          errorMessage: t('whatsappLogs.forensicMessageLabel'),
          unknownRecipient: t('whatsappLogs.unknownRecipient'),
        },
      });
    } catch (error) {
      console.error('Export failed:', error);
      alert(t('whatsappLogs.exportFailed'));
    } finally {
      setExporting(false);
    }
  };

  const resolveSegmentContactIds = useCallback((rows) => {
    const ids = new Set();
    rows.forEach((log) => {
      const contactId = log._contactId || resolveLogContactId(log);
      if (contactId != null) ids.add(String(contactId));
    });
    return [...ids];
  }, []);

  const openCreateGroupWizard = useCallback(({ selectedOnly = false } = {}) => {
    const selectedRows = filteredLogs.filter((log, idx) =>
      selectedIds.has(getCampaignLogRowKey(log, idx)),
    );

    if (selectedOnly && !selectedRows.length) {
      toast.error(t('whatsappLogs.toastSelectContact'));
      return;
    }

    const sourceRows = selectedOnly
      ? selectedRows
      : (selectedRows.length > 0 ? selectedRows : filteredLogs);
    const memberIds = resolveSegmentContactIds(sourceRows);

    if (!memberIds.length) {
      toast.error(t('whatsappLogs.toastNoContactsForGroup'));
      return;
    }

    setWizardInitialSelected(memberIds);
    setShowCreateGroupWizard(true);
  }, [filteredLogs, selectedIds, resolveSegmentContactIds, toast, t]);

  const handleCreateGroupSubmit = async (groupName, memberIds, description = '') => {
    const name = groupName.trim();
    if (!name) {
      toast.error(t('whatsappLogs.toastGroupNameRequired'));
      return;
    }
    if (groups.some((group) => getAudienceGroupName(group).trim().toLowerCase() === name.toLowerCase())) {
      toast.warning(t('whatsappLogs.toastGroupExists').replace('{name}', name));
      return;
    }
    if (!memberIds.length) {
      toast.error(t('whatsappLogs.toastSelectContact'));
      return;
    }

    try {
      setGroupCreating(true);
      const res = await marketingService.createContactAudienceGroup({
        groupName: name,
        description: description.trim(),
        members: memberIds.map((contactId) => ({ contactId })),
      });
      if (isContactApiSuccess(res)) {
        toast.success(t('whatsappLogs.toastGroupCreated'));
        setShowCreateGroupWizard(false);
        setWizardInitialSelected([]);
        setSelectedIds(new Set());
        await loadFilterData();
      } else {
        toast.error(res?.responseMessage || t('whatsappLogs.toastGroupCreateFailed'));
      }
    } catch (error) {
      console.error('Create group failed:', error);
      toast.error(t('whatsappLogs.toastGroupCreateFailed'));
    } finally {
      setGroupCreating(false);
    }
  };

  const toggleSelect = (rowKey) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const toggleSelectAll = (rows, selectAll) => {
    if (selectAll) {
      setSelectedIds(new Set(rows.map((log, idx) => getCampaignLogRowKey(log, idx))));
    } else {
      setSelectedIds(new Set());
    }
  };

  const tabCounts = useMemo(
    () => ({
      contacts: logs.length,
    }),
    [logs.length],
  );

  if (loading) {
    return <SpinnerPage label={t('whatsappLogs.loadingSync')} />;
  }

  if (!campaign) {
    return (
      <PageWrapper
        title={t('whatsappLogs.campaignNotFound')}
        subtitle={t('whatsappLogs.campaignNotFoundSubtitle')}
        icon={Send}
      >
        <SubPageWrapper>
          <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
            <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-4 sm:px-5">
              <BackToCampaignsButton
                onClick={() => navigate('/dashboard/campaign/list')}
                label={t('whatsappLogs.backToCampaigns')}
              />
            </div>
            <div className="flex flex-col items-center justify-center py-24">
              <p className="text-[14px] font-semibold text-[#111b21]">{t('whatsappLogs.campaignNotFound')}</p>
              <p className="mt-1 text-[12px] text-[#667781]">{t('whatsappLogs.campaignNotFoundSubtitle')}</p>
            </div>
          </div>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  const statusStyle = getStatusStyle(campaign.status);
  const statusKey = STATUS_LABEL_KEYS[campaign.status?.toLowerCase()];
  const statusLabel = statusKey ? t(statusKey) : campaign.status;

  return (
    <>
    <PageWrapper
      title={campaign.campaign_name}
      subtitle={`${t('whatsappLogs.forensicLogSubtitle')} · ${formatCampaignDate(campaign.campaign_start, dateLocale)} · ${t('whatsappLogs.channelWhatsApp')}`}
      icon={Send}
      contentClass="min-h-0"
      headerRight={
        <div className="flex items-center gap-2">
          {campaign?.status === 'Running' ? (
            <button
              type="button"
              onClick={handleToggleStatus}
              title={t('whatsappCampaigns.confirmPause')}
              className="inline-flex shrink-0 items-center rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 transition-colors hover:bg-rose-100"
            >
              {t('whatsappCampaigns.emergencyStop')}
            </button>
          ) : (
            <ActionBtn
              onClick={handleToggleStatus}
              title={campaign?.status === 'Started' ? t('whatsappCampaigns.confirmPause') : t('whatsappCampaigns.confirmStart')}
            >
              <RefreshCw size={16} />
            </ActionBtn>
          )}
          <ActionBtn onClick={handleRefresh} title={t('whatsappLogs.refreshDataTitle')} disabled={refreshing}>
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </ActionBtn>
        </div>
      }
    >
      <SubPageWrapper innerClassName="space-y-4">
        {/* Hero header */}
        <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="mb-3 flex items-center gap-2 sm:gap-3">
              <BackToCampaignsButton
                onClick={() => navigate('/dashboard/campaign/list')}
                label={t('whatsappLogs.backToCampaigns')}
              />
              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:py-1 sm:text-[11px] ${statusStyle.border} ${statusStyle.bg} ${statusStyle.text}`}
                >
                  <CheckCircle2 size={12} className="shrink-0" />
                  {statusLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f2f5] px-2 py-0.5 text-[10px] font-semibold text-[#667781] sm:px-2.5 sm:py-1 sm:text-[11px]">
                  <Smartphone size={11} className="shrink-0" />
                  {t('whatsappLogs.channelWhatsApp')}
                </span>
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] font-bold leading-tight text-[#111b21] sm:text-[22px]">
                {campaign.campaign_name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#667781] sm:text-[12px]">
                <span>{t('whatsappLogs.forensicLogSubtitle')}</span>
                <span className="text-[#d1d7db]">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} className="shrink-0" />
                  {formatCampaignDate(campaign.campaign_start, dateLocale)}
                </span>
                <span className="text-[#d1d7db]">·</span>
                <span className="truncate">{campaign.template_id}</span>
                {campaign.excel_url ? (
                  <>
                    <span className="text-[#d1d7db]">·</span>
                    <a
                      href={campaign.excel_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1e40af] hover:underline"
                    >
                      <FileSpreadsheet size={12} className="shrink-0" />
                      {t('whatsappLogs.report')}
                    </a>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Metrics — click a card to filter contacts by that status.
              Counts + percentages come from the funnel analytics API when
              available; otherwise fall back to log-derived calculations. */}
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-7">
            <MetricCard
              icon={Users}
              label="Audience Uploaded"
              value={metrics.uploaded != null ? metrics.uploaded.toLocaleString() : '—'}
              pct={metrics.uploaded != null ? `${pctOf(metrics.uploaded, metrics.uploaded)} total` : null}
              accent="brand"
            />
            <MetricCard
              icon={Send}
              label={t('whatsappLogs.colTotalSent')}
              value={metrics.sent.toLocaleString()}
              pct={funnelPct?.sent != null ? `${funnelPct.sent}% of submitted` : `${pctOf(metrics.sent, metrics.sent)} ${t('whatsappLogs.metricTotalSuffix')}`}
              accent="brand"
              active={isCampaignKpiFilterActive('sent', logFilters)}
              onClick={() => handleMetricFilter('sent')}
            />
            <MetricCard
              icon={CheckCircle2}
              label={t('whatsappLogs.colDelivered')}
              value={metrics.delivered.toLocaleString()}
              pct={funnelPct?.delivered != null ? `${funnelPct.delivered}% of sent` : pctOf(metrics.delivered, metrics.sent)}
              accent="blue"
              active={isCampaignKpiFilterActive('delivered', logFilters)}
              onClick={() => handleMetricFilter('delivered')}
            />
            <MetricCard
              icon={Eye}
              label={t('whatsappLogs.colRead')}
              value={metrics.read.toLocaleString()}
              pct={funnelPct?.read != null ? `${funnelPct.read}% of delivered` : pctOf(metrics.read, metrics.sent)}
              accent="sky"
              active={isCampaignKpiFilterActive('read', logFilters)}
              onClick={() => handleMetricFilter('read')}
            />
            <MetricCard
              icon={AlertTriangle}
              label={t('whatsappLogs.colFailed')}
              value={metrics.failed.toLocaleString()}
              pct={funnelPct?.failed != null ? `${funnelPct.failed}% of submitted` : pctOf(metrics.failed, metrics.sent)}
              accent="danger"
              active={isCampaignKpiFilterActive('failed', logFilters)}
              onClick={() => handleMetricFilter('failed')}
            />
            <MetricCard
              icon={Reply}
              label={t('whatsappLogs.colResponded')}
              value={metrics.replies.toLocaleString()}
              pct={funnelPct?.replies != null ? `${funnelPct.replies}% of read` : pctOf(metrics.replies, metrics.sent)}
              accent="emerald"
              active={isCampaignKpiFilterActive('replies', logFilters)}
              onClick={() => handleMetricFilter('replies')}
            />
            <MetricCard
              icon={MousePointerClick}
              label={t('whatsappLogs.metricClicked')}
              value={metrics.clicked.toLocaleString()}
              pct={pctOf(metrics.clicked, metrics.sent)}
              accent="violet"
              active={isCampaignKpiFilterActive('clicked', logFilters)}
              onClick={() => handleMetricFilter('clicked')}
            />
          </div>
        </div>

        {/* Tabs — header clips top radius; avoid overflow-hidden on body for sticky template preview */}
        <div ref={contactsSectionRef} className="rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="overflow-hidden rounded-t-2xl border-b border-[#f0f2f5] bg-gradient-to-b from-[#f8fafc] to-white px-3 py-2.5 sm:px-4">
            <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#f0f2f5]/80 p-1 custom-scrollbar">
              {TABS.map((tab) => {
                const TabIcon = tab.icon;
                const count = tabCounts[tab.id];
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-selected={isActive}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold transition-all sm:px-3.5 ${
                      isActive
                        ? 'bg-white text-[#1e40af] shadow-sm ring-1 ring-[#e9edef]'
                        : 'text-[#667781] hover:bg-white/70 hover:text-[#111b21]'
                    }`}
                  >
                    <TabIcon
                      size={14}
                      strokeWidth={2.25}
                      className={isActive ? 'text-[#1d4ed8]' : 'text-[#8696a0]'}
                    />
                    <span>{t(tab.labelKey)}</span>
                    {tab.showCount && count != null && count > 0 ? (
                      <span
                        className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
                          isActive ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#e9edef] text-[#667781]'
                        }`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-b-2xl px-4 pb-4 pt-0 sm:px-5 sm:pb-5">
            <AnimatePresence mode="wait">
              {activeTab === 'contacts' && (
                <motion.div key="contacts" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  {logsLoading ? (
                    <div className="flex justify-center py-20">
                      <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
                    </div>
                  ) : (
                    <>
                      <AiCallingFeature
                        campaignId={campaignId}
                        campaignName={campaign?.campaign_name || campaign?.name || ''}
                        templateId={campaign?.template_id || campaign?.templateId || ''}
                        whatsappStatus={String(logFilters?.kpi || 'sent').toUpperCase()}
                        filteredLogs={aiCallingLogs}
                        messageTemplate={matchedTemplate}
                        campaign={campaign}
                      />
                      <ContactsTable
                        logs={filteredLogs}
                        t={t}
                        dateLocale={dateLocale}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        filters={logFilters}
                        onSelectKpi={handleMetricFilter}
                        filterOptions={filterOptions}
                        selectedIds={selectedIds}
                        onToggleSelect={toggleSelect}
                        onToggleSelectAll={toggleSelectAll}
                        onOpenChat={handleOpenChat}
                        onCreateGroup={() => openCreateGroupWizard()}
                        onExport={handleExport}
                        exporting={exporting}
                        flush
                      />
                    </>
                  )}
                </motion.div>
              )}

              {activeTab === 'template' && (
                <motion.div
                  key="template"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mx-auto max-w-md pt-4 sm:pt-5"
                >
                  <WhatsAppTemplateMessagePreview
                    template={matchedTemplate}
                    campaign={campaign}
                    label={t('whatsappLogs.messagePreview')}
                  />
                </motion.div>
              )}

              {activeTab === 'activity' && (
                <motion.div key="activity" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="pt-4 sm:pt-5">
                  <div className="space-y-2">
                    {logs.length === 0 ? (
                      <p className="py-12 text-center text-[13px] text-[#667781]">{t('whatsappLogs.noRecipientLogsYet')}</p>
                    ) : (
                      logs.map((log, idx) => (
                        <div
                          key={`activity-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar name={log.contact_name || log.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#111b21]">
                                {log.contact_name || log.name || t('whatsappLogs.unknownRecipient')}
                              </p>
                              <p className="text-[11px] text-[#8696a0]">
                                {formatCampaignDateTime(log.indate || log.timestamp, dateLocale)}
                              </p>
                            </div>
                          </div>
                          <StatusPill status={log.status || log.state} t={t} />
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'configuration' && (
                <motion.div
                  key="configuration"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 sm:pt-5"
                >
                  <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                    <div className="mb-3 flex items-center gap-2 text-[#1d4ed8]">
                      <SlidersHorizontal size={16} />
                      <h3 className="text-[13px] font-bold text-[#111b21]">{t('whatsappLogs.campaignDetails')}</h3>
                    </div>
                    <dl className="space-y-3 text-[12px]">
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.labelTemplate')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{campaign.template_id || '—'}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.labelStartDate')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{formatCampaignDateTime(campaign.campaign_start, dateLocale)}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.labelEndDate')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{formatCampaignDateTime(campaign.campaign_end, dateLocale)}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.labelStatus')}</dt>
                        <dd className="mt-1"><StatusPill status={campaign.status} t={t} /></dd>
                      </div>
                    </dl>
                  </div>
                  <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                    <div className="mb-3 flex items-center gap-2 text-[#1d4ed8]">
                      <Users size={16} />
                      <h3 className="text-[13px] font-bold text-[#111b21]">{t('whatsappLogs.audienceSummary')}</h3>
                    </div>
                    <dl className="space-y-3 text-[12px]">
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.totalRecipients')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{metrics.sent.toLocaleString()}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.deliveryRate')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{pctOf(metrics.delivered, metrics.sent)}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#8696a0]">{t('whatsappLogs.readRate')}</dt>
                        <dd className="mt-0.5 font-semibold text-[#111b21]">{pctOf(metrics.read, metrics.sent)}</dd>
                      </div>
                    </dl>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </SubPageWrapper>
    </PageWrapper>

    <AnimatePresence>
      {selectedIds.size > 0 && !showCreateGroupWizard && !aiCallingEnabled && (
        <BulkSelectionBar
          count={selectedIds.size}
          loading={groupCreating}
          onCreateGroup={() => openCreateGroupWizard({ selectedOnly: true })}
          onDeselect={() => setSelectedIds(new Set())}
        />
      )}
    </AnimatePresence>

    {showCreateGroupWizard && (
      <CreateGroupWizard
        contacts={campaignContacts}
        initialSelected={wizardInitialSelected}
        initialStep={2}
        creating={groupCreating}
        onCancel={() => !groupCreating && setShowCreateGroupWizard(false)}
        onCreate={({ groupName, memberIds, description }) =>
          handleCreateGroupSubmit(groupName, memberIds, description)
        }
      />
    )}
    </>
  );
}
