import React, { useEffect, useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle,
  RefreshCw, 
  Eye,
  Megaphone,
  Loader2,
  Search,
  BarChart3,
  Send,
  XCircle,
  Clock,
  Layout,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  Filter,
  RotateCcw,
  MessageCircle,
} from 'lucide-react';
import marketingService from '../../services/marketingService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper, StatCard } from '../ui';
import { useLanguage } from '../../i18n';
import {
  downloadWhatsappCampaignLogsExcel,
  hasBackendExcelUrl,
  parseWhatsappLogsResponse,
} from '../../utils/whatsappCampaignLogsExcel';
import {
  CAMPAIGN_KPI_STATUS_GROUPS,
  countLogsForCampaignKpi,
  getStatusDotClass,
  getStatusStyle,
  normalizeCampaignKpiKey,
} from './campaignDetailUtils';
import excelIconSrc from '../../assets/microsoft-excel.svg';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

/** Modal delivery-status filters (All + common delivery outcomes). */
const MODAL_STATUS_FILTER_OPTIONS = [
  { key: 'sent', labelKey: 'whatsappLogs.filterAll', styleStatus: 'sent' },
  { key: 'delivered', labelKey: 'whatsappLogs.colDelivered', styleStatus: 'delivered' },
  { key: 'read', labelKey: 'whatsappLogs.colRead', styleStatus: 'read' },
  { key: 'replies', labelKey: 'whatsappLogs.colResponded', styleStatus: 'responded' },
  { key: 'failed', labelKey: 'whatsappLogs.colFailed', styleStatus: 'failed' },
  { key: 'skipped', labelKey: 'whatsappLogs.colSkipped', styleStatus: 'skipped' },
];

const WhatsAppLogs = () => {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [drillDownLogs, setDrillDownLogs] = useState([]);
  const [drillDownLoading, setDrillDownLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'indate', direction: 'desc' });
  const [modalStatusFilter, setModalStatusFilter] = useState('sent');
  const [modalSearch, setModalSearch] = useState('');
  
  // Preview state
  const [hoveredLog, setHoveredLog] = useState(null);
  const [hoveredDrillDownError, setHoveredDrillDownError] = useState(null);
  const [errorTooltipPos, setErrorTooltipPos] = useState({ top: 0, left: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [exportingCampaignId, setExportingCampaignId] = useState(null);

  const getCampaignId = (campaign) =>
    campaign?.id ?? campaign?.campaign_id ?? campaign?.campaignId ?? null;

  const buildExportLabels = () => ({
    recipientName: t('whatsappLogs.colRecipient'),
    phone: t('whatsappLogs.exportColPhone'),
    status: t('whatsappLogs.colStatus'),
    template: t('whatsappLogs.colTemplate'),
    timestamp: t('whatsappLogs.colTimestamp'),
    errorCode: t('whatsappLogs.errorCodeLabel'),
    errorMessage: t('whatsappLogs.forensicMessageLabel'),
    messageCategory: t('whatsappLogs.exportColCategory'),
    messageId: t('whatsappLogs.exportColMessageId'),
    unknownRecipient: t('whatsappLogs.unknownRecipient'),
  });

  const handleExportCampaign = async (campaign, event) => {
    event?.stopPropagation?.();

    if (hasBackendExcelUrl(campaign)) {
      window.open(campaign.excel_url, '_blank', 'noopener,noreferrer');
      return;
    }

    const campaignId = getCampaignId(campaign);
    if (!campaignId) return;

    setExportingCampaignId(campaignId);
    try {
      const selectedId = getCampaignId(selectedCampaign);
      let logs =
        selectedId === campaignId && drillDownLogs.length > 0
          ? drillDownLogs
          : parseWhatsappLogsResponse(await marketingService.getWhatsappLogs(campaignId));

      if (!logs.length) {
        alert(t('whatsappLogs.exportNoLogs'));
        return;
      }

      downloadWhatsappCampaignLogsExcel(logs, campaign, {
        dateLocale,
        labels: buildExportLabels(),
      });
    } catch (error) {
      console.error('Error exporting campaign logs:', error);
      alert(t('whatsappLogs.exportFailed'));
    } finally {
      setExportingCampaignId(null);
    }
  };

  const fetchCampaigns = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await marketingService.getCampaigns();
      const list = res?.data || res?.response?.data || res?.response || (Array.isArray(res) ? res : []);

      const normalized = list.map(c => ({
        ...c,
        id: c.campaign_id || c.campaignId || c.id,
        uploaded: 0,
        totalAudience: Number(c.sent || 0) + Number(c.failed || 0),
        successRate: Number(c.sent || 0) > 0
          ? Math.max(0, Math.min(100, Number.isFinite((Number(c.delivered || 0) / Number(c.sent || 0)) * 100) ? (Number(c.delivered || 0) / Number(c.sent || 0)) * 100 : 0))
          : 0
      }));

      setCampaigns(normalized);

      // Fetch uploaded counts from funnel analytics API for each campaign
      // and merge the result directly into the campaign objects.
      normalized.forEach(async (c) => {
        const cid = getCampaignId(c);
        if (!cid) return;
        try {
          const funnelRes = await marketingService.getCampaignFunnelAnalytics(cid);
          if (funnelRes?.responseCode === '00' && funnelRes?.data?.counts) {
            const uploaded = Number(funnelRes.data.counts.uploaded) || 0;
            setCampaigns(prev => prev.map(camp =>
              getCampaignId(camp) === cid ? { ...camp, uploaded } : camp
            ));
          }
        } catch (err) {
          console.error(`Funnel analytics failed for campaign ${cid}:`, err);
        }
      });
    } catch (error) {
      console.error("Error fetching campaigns:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMouseMove = (e) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const showErrorTooltip = (log, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const tooltipWidth = 256;
    const tooltipHeight = 170;
    const gap = 10;
    const pad = 12;

    let left = rect.right + gap;
    if (left + tooltipWidth > window.innerWidth - pad) {
      left = rect.left - tooltipWidth - gap;
    }
    if (left < pad) left = pad;

    let top = rect.top + rect.height / 2 - tooltipHeight / 2;
    if (top < pad) top = pad;
    if (top + tooltipHeight > window.innerHeight - pad) {
      top = window.innerHeight - tooltipHeight - pad;
    }

    setErrorTooltipPos({ top, left });
    setHoveredDrillDownError(log);
  };

  const hideErrorTooltip = () => {
    setHoveredDrillDownError(null);
  };

  const fetchTemplates = async () => {
    try {
      const res = await marketingService.getTemplates();
      setTemplates(res?.response?.data || []);
    } catch (err) {
      console.error("Error fetching templates:", err);
    }
  };

  // Keep page scroll locked while modal is open so the panel stays centered
  useEffect(() => {
    if (!selectedCampaign) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarGap > 0) {
      document.body.style.paddingRight = `${scrollbarGap}px`;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [selectedCampaign]);

  // Initial load + polling for "Running" campaigns (30s interval)
  const initialLoadDone = useRef(false);
  useEffect(() => {
    if (!initialLoadDone.current) {
      initialLoadDone.current = true;
      fetchCampaigns();
      fetchTemplates();
    }
    const interval = setInterval(() => {
      const hasRunning = campaigns.some(c => (c.status || '').toLowerCase() === 'running');
      if (hasRunning) {
        fetchCampaigns(true);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [campaigns.length]); // Re-run if length changes, but interval handles the rest

  // 2. Campaign Page Summary Stats
  const stats = useMemo(() => {
    const totalCampaigns = campaigns.length;
    let totalSent = 0;
    let totalDelivered = 0;
    
    campaigns.forEach(c => {
      totalSent += Number(c.sent || 0);
      totalDelivered += Number(c.delivered || 0);
    });

    const activeCount = campaigns.filter(c => (c.status || '').toLowerCase() === 'running').length;
    const avgDeliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0;

    return [
      { label: t('whatsappLogs.statTotalCampaigns'), value: totalCampaigns, icon: Megaphone, accent: 'brand' },
      { label: t('whatsappLogs.statTotalSent'), value: totalSent.toLocaleString(dateLocale), icon: Send, accent: 'blue' },
      { label: t('whatsappLogs.statAvgDelivery'), value: `${avgDeliveryRate}%`, icon: TrendingUp, accent: 'teal' },
      { label: t('whatsappLogs.statActiveCampaigns'), value: activeCount, icon: Clock, accent: 'blue' },
    ];
  }, [campaigns, t, dateLocale]);

  // Sorting Logic
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const filteredAndSortedCampaigns = useMemo(() => {
    let result = campaigns.filter(c => 
      (c.campaign_name || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (sortConfig.key) {
      result.sort((a, b) => {
        const valA = a[sortConfig.key] || 0;
        const valB = b[sortConfig.key] || 0;
        if (sortConfig.direction === 'asc') return valA > valB ? 1 : -1;
        return valA < valB ? 1 : -1;
      });
    }

    return result;
  }, [campaigns, searchQuery, sortConfig]);

  const closeCampaignModal = () => {
    setSelectedCampaign(null);
    setDrillDownLogs([]);
    setModalStatusFilter('sent');
    setModalSearch('');
    setHoveredDrillDownError(null);
  };

  const handleViewDetails = async (campaign) => {
    setSelectedCampaign(campaign);
    setModalStatusFilter('sent');
    setModalSearch('');
    setDrillDownLogs([]);
    try {
      setDrillDownLoading(true);
      const campaignId = getCampaignId(campaign);
      const res = await marketingService.getWhatsappLogs(campaignId);
      setDrillDownLogs(parseWhatsappLogsResponse(res));
    } catch (error) {
      console.error("Error fetching drill down logs:", error);
      setDrillDownLogs([]);
    } finally {
      setDrillDownLoading(false);
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return t('whatsappLogs.datePlaceholder');
    return new Date(dateStr).toLocaleString(dateLocale, {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  const modalStatusOptions = useMemo(() => {
    return MODAL_STATUS_FILTER_OPTIONS.map((option) => ({
      key: option.key,
      label: t(option.labelKey),
      styleStatus: option.styleStatus,
      count: countLogsForCampaignKpi(drillDownLogs, option.key),
    }));
  }, [drillDownLogs, t]);

  const filteredDrillDownLogs = useMemo(() => {
    const kpi = normalizeCampaignKpiKey(modalStatusFilter);
    const allowed = CAMPAIGN_KPI_STATUS_GROUPS[kpi] || [];
    let result = drillDownLogs;

    if (allowed.length > 0) {
      const allowedSet = new Set(allowed);
      result = result.filter((log) =>
        allowedSet.has(String(log?.status || log?.state || '').trim().toLowerCase())
      );
    }

    const query = modalSearch.trim().toLowerCase();
    if (!query) return result;

    return result.filter((log) => {
      const name = String(log.contact_name || log.name || '').toLowerCase();
      const phone = String(log.contact || log.phone || '').toLowerCase();
      const template = String(log.template_name || '').toLowerCase();
      const status = String(log.status || log.state || '').toLowerCase();
      return (
        name.includes(query) ||
        phone.includes(query) ||
        template.includes(query) ||
        status.includes(query)
      );
    });
  }, [drillDownLogs, modalStatusFilter, modalSearch]);

  const hasModalFilters =
    normalizeCampaignKpiKey(modalStatusFilter) !== 'sent' || Boolean(modalSearch.trim());

  return (
    <PageWrapper
      title={t('whatsappLogs.pageTitle')}
      subtitle={t('whatsappLogs.pageSubtitle')}
      icon={BarChart3}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('whatsappLogs.searchPlaceholder')}
      headerRight={
        <ActionBtn onClick={() => fetchCampaigns()} title={t('whatsappLogs.refreshDataTitle')}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </ActionBtn>
      }
    >
      <SubPageWrapper innerClassName="min-w-0 space-y-6">
        {/* Top Cards for Campaign Page */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <StatCard
              key={i}
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              accent={stat.accent}
            />
          ))}
        </div>

        {/* Campaign Data Grid */}
        <div className="min-w-0 w-full overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[#f0f2f5] bg-[#f8fafc] px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-[#111b21]">{t('whatsappLogs.tableTitle')}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#8696a0]">{t('whatsappLogs.tableSubtitle')}</p>
            </div>
            <span className="shrink-0 rounded-full border border-[#e9edef] bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#667781]">
              {filteredAndSortedCampaigns.length.toLocaleString(dateLocale)}
            </span>
          </div>
          <div className="table-x-scroll w-full max-w-full" onMouseMove={handleMouseMove}>
            <table className="w-full table-fixed text-left">
              <colgroup>
                <col className="w-[4%]" />
                <col className="w-[20%]" />
                <col className="w-[9%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[9%]" />
                <col className="w-[20%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]">{t('whatsappLogs.colSerial')}</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold text-[#8696a0] cursor-pointer hover:text-[#111b21] lg:px-3 lg:py-3" onClick={() => handleSort('campaign_name')}>
                    <div className="flex items-center gap-1 truncate">
                      {t('whatsappLogs.colCampaign')} {sortConfig.key === 'campaign_name' && (sortConfig.direction === 'asc' ? <ArrowUp size={10}/> : <ArrowDown size={10}/>)}
                    </div>
                  </th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold text-[#8696a0] cursor-pointer hover:text-[#111b21] lg:px-3 lg:py-3" onClick={() => handleSort('indate')}>
                    <div className="flex items-center gap-1 truncate">
                      {t('whatsappLogs.colDateSent')} {sortConfig.key === 'indate' && (sortConfig.direction === 'asc' ? <ArrowUp size={10}/> : <ArrowDown size={10}/>)}
                    </div>
                  </th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title="Audience uploaded">Uploaded</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colDeliveredHint')}>{t('whatsappLogs.colDelivered')}</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colAcceptedHint')}>{t('whatsappLogs.colAccepted')}</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colReadHint')}>{t('whatsappLogs.colRead')}</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colRespondedHint')}>{t('whatsappLogs.colResponded')}</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colFailedHint')}>{t('whatsappLogs.colFailed')}</th>
                  <th className="px-1.5 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[11px]" title={t('whatsappLogs.colSkippedHint')}>{t('whatsappLogs.colSkipped')}</th>
                  <th className="px-2 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-3 lg:py-3 lg:text-[11px]">{t('whatsappLogs.colStatus')}</th>
                  <th className="px-2 py-2.5 text-center text-[10px] font-semibold text-[#8696a0] lg:px-3 lg:py-3 lg:text-[11px]">{t('whatsappLogs.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {loading ? (
                  <tr>
                    <td colSpan="12" className="py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" />
                        <p className="text-[12px] font-medium text-[#667781]">{t('whatsappLogs.loadingSync')}</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredAndSortedCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan="12" className="py-20 text-center text-[13px] text-[#667781]">{t('whatsappLogs.emptyCampaigns')}</td>
                  </tr>
                ) : (
                  filteredAndSortedCampaigns.map((c, idx) => {
                    const status = (c.status || 'Draft').toLowerCase();

                    return (
                      <tr key={c.id || idx} className="hover:bg-[#f8fafc] transition-colors group cursor-pointer" onClick={() => handleViewDetails(c)}>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[11px] font-semibold text-[#8696a0] lg:px-2 lg:py-3 lg:text-[12px]">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-2.5 lg:px-3 lg:py-3">
                          <div className="flex min-w-0 items-center gap-2 lg:gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[12px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd] lg:h-10 lg:w-10 lg:text-[13px]">
                              {c.campaign_name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-semibold text-[#111b21] lg:text-[13px]">{c.campaign_name}</p>
                              <p 
                                className="truncate text-[10px] font-medium text-[#8696a0] cursor-help hover:text-[#1d4ed8] transition-colors lg:text-[11px]"
                                onMouseEnter={() => setHoveredLog(c)}
                                onMouseLeave={() => setHoveredLog(null)}
                              >
                                {c.template_id || c.template_name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 lg:px-3 lg:py-3">
                          <p className="truncate text-[11px] font-medium text-[#111b21] lg:text-[13px]">{formatDateTime(c.indate || c.campaign_start)}</p>
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.uploaded || 0}
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.delivered || 0}
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.accepted || 0}
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.read || 0}
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.responded || 0}
                        </td>
                        <td className="px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold text-[#111b21] lg:px-2 lg:py-3 lg:text-[13px]">
                          {c.failed || 0}
                        </td>
                        <td className={`px-1.5 py-2.5 text-center tabular-nums text-[12px] font-semibold lg:px-2 lg:py-3 lg:text-[13px] ${Number(c.skipped) > 0 ? 'text-amber-600' : 'text-[#111b21]'}`}>
                          {c.skipped || 0}
                        </td>
                        <td className="px-2 py-2.5 text-center lg:px-3 lg:py-3">
                          <StatusPill status={status} t={t} />
                        </td>
                        <td className="px-2 py-2.5 text-center lg:px-3 lg:py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            <ActionBtn 
                              onClick={() => handleViewDetails(c)} 
                              onMouseEnter={() => setHoveredLog(c)}
                              onMouseLeave={() => setHoveredLog(null)}
                              title={t('whatsappLogs.auditDetailsTitle')}
                            >
                              <Eye size={16} />
                            </ActionBtn>
                            <ExportDownloadButton
                              onClick={(e) => handleExportCampaign(c, e)}
                              isExporting={exportingCampaignId === getCampaignId(c)}
                              t={t}
                              compact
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
        </div>

        {/* Drill Down Detail View */}
        <AnimatePresence>
          {selectedCampaign && (
            <div className="fixed inset-0 z-[100] flex items-stretch justify-center p-2 sm:items-center sm:p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeCampaignModal}
                className="absolute inset-0 bg-[#111b21]/40 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 12 }}
                className="relative z-10 flex h-[min(94vh,920px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-2xl"
              >
                {/* Compact header */}
                <div className="flex shrink-0 items-center gap-3 border-b border-[#e9edef] bg-white px-4 py-3 sm:px-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[13px] font-bold text-[#1e40af] ring-1 ring-[#93c5fd]">
                    {selectedCampaign.campaign_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className="truncate text-[15px] font-bold text-[#111b21] sm:text-[16px]">
                        {selectedCampaign.campaign_name}
                      </h3>
                      <StatusPill status={(selectedCampaign.status || 'Draft').toLowerCase()} t={t} />
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-[#8696a0]">
                      {t('whatsappLogs.forensicLogSubtitle')}
                      <span className="mx-1.5 text-[#d1d7db]">·</span>
                      {formatDateTime(selectedCampaign.indate || selectedCampaign.campaign_start)}
                      {(selectedCampaign.template_id || selectedCampaign.template_name) ? (
                        <>
                          <span className="mx-1.5 text-[#d1d7db]">·</span>
                          {selectedCampaign.template_id || selectedCampaign.template_name}
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ExportDownloadButton
                      onClick={(e) => handleExportCampaign(selectedCampaign, e)}
                      isExporting={exportingCampaignId === getCampaignId(selectedCampaign)}
                      t={t}
                      compact
                    />
                    <button
                      type="button"
                      onClick={closeCampaignModal}
                      className="rounded-lg p-1.5 text-[#8696a0] transition-colors hover:bg-[#f0f2f5] hover:text-[#111b21]"
                      aria-label={t('whatsappLogs.closeModal')}
                    >
                      <XCircle size={20} />
                    </button>
                  </div>
                </div>

                {/* Compact filter toolbar — status chips in one row */}
                {!drillDownLoading && drillDownLogs.length > 0 ? (
                  <div className="shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2 sm:px-4">
                    <div className="flex items-center gap-2">
                      <label className="relative flex w-[180px] shrink-0 items-center sm:w-[200px]">
                        <Search
                          size={13}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]"
                          strokeWidth={2.25}
                        />
                        <input
                          type="search"
                          value={modalSearch}
                          onChange={(e) => setModalSearch(e.target.value)}
                          placeholder={t('whatsappLogs.searchNamePhone')}
                          className="h-8 w-full min-w-0 rounded-lg border border-[#e9edef] bg-white py-0 pl-8 pr-2.5 text-[12px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe]/50"
                        />
                      </label>

                      <div
                        className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        role="tablist"
                        aria-label={t('whatsappLogs.filterByDeliveryStatus')}
                      >
                        <span className="mr-0.5 inline-flex shrink-0 items-center text-[#8696a0]" title={t('whatsappLogs.filterByDeliveryStatus')}>
                          <Filter size={12} strokeWidth={2.25} aria-hidden />
                        </span>
                        {modalStatusOptions.map((option) => {
                          const isActive = normalizeCampaignKpiKey(modalStatusFilter) === option.key;
                          const style = getStatusStyle(option.styleStatus);
                          const dotClass = getStatusDotClass(option.styleStatus);

                          return (
                            <button
                              key={option.key}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setModalStatusFilter(option.key)}
                              className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                                isActive
                                  ? option.key === 'sent'
                                    ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                                    : `${style.bg} ${style.border} ${style.text}`
                                  : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#bfdbfe] hover:text-[#111b21]'
                              }`}
                            >
                              {option.key !== 'sent' ? (
                                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden />
                              ) : null}
                              <span>{option.label}</span>
                              <span
                                className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
                                  isActive
                                    ? option.key === 'sent'
                                      ? 'bg-[#dbeafe] text-[#1e40af]'
                                      : 'bg-white/55'
                                    : 'bg-[#f0f2f5] text-[#667781]'
                                }`}
                              >
                                {option.count.toLocaleString(dateLocale)}
                              </span>
                            </button>
                          );
                        })}

                        {hasModalFilters ? (
                          <button
                            type="button"
                            onClick={() => {
                              setModalStatusFilter('sent');
                              setModalSearch('');
                            }}
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-[#e9edef] bg-white px-2 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff]"
                          >
                            <RotateCcw size={10} strokeWidth={2.25} />
                            {t('whatsappLogs.resetFilters')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Full-bleed content — table uses remaining height */}
                <div className="min-h-0 flex-1 overflow-hidden bg-white">
                  {drillDownLoading ? (
                    <div className="flex h-full flex-col items-center justify-center bg-[#f8fafc]">
                      <Loader2 className="mb-3 h-9 w-9 animate-spin text-[#1d4ed8]" />
                      <p className="text-[13px] font-medium text-[#667781]">{t('whatsappLogs.loadingRecipients')}</p>
                    </div>
                  ) : drillDownLogs.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center bg-[#f8fafc] px-4 py-10">
                      <p className="mb-5 text-[11px] font-semibold uppercase tracking-wider text-[#8696a0]">
                        {t('whatsappLogs.templatePreviewHeading')}
                      </p>
                      <div
                        className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#e9edef] bg-[#efeae2] text-left shadow-lg"
                        style={{ backgroundImage: 'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")' }}
                      >
                        <div className="bg-[#1e3a8a] p-3 text-white">
                          <div className="flex items-center gap-2">
                            <Layout size={14} />
                            <p className="text-[12px] font-bold">{t('whatsappLogs.messagePreview')}</p>
                          </div>
                        </div>
                        <div className="p-4">
                          <div className="relative max-w-[90%] rounded-xl rounded-tl-none bg-white p-3 shadow-sm">
                            <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#111b21]">
                              {(() => {
                                const matched = templates.find(
                                  (tpl) => tpl.name === selectedCampaign.template_id || tpl.id === selectedCampaign.template_id
                                );
                                if (matched) {
                                  return (
                                    matched.components?.find((comp) => comp.type === 'BODY')?.text ||
                                    t('whatsappLogs.noBodyInTemplate')
                                  );
                                }
                                return t('whatsappLogs.templateContentUnavailable');
                              })()}
                            </p>
                            <p className="mt-1.5 text-right text-[8px] text-[#8696a0]">{t('whatsappLogs.previewSampleTime')}</p>
                          </div>
                        </div>
                      </div>
                      <p className="mt-5 text-[13px] font-medium text-[#667781]">{t('whatsappLogs.noRecipientLogsYet')}</p>
                    </div>
                  ) : filteredDrillDownLogs.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center bg-[#f8fafc] px-4">
                      <MessageCircle className="mb-3 h-8 w-8 text-[#93c5fd]" strokeWidth={1.75} />
                      <p className="text-[13px] font-semibold text-[#111b21]">{t('whatsappLogs.filterNoMatches')}</p>
                      <p className="mt-1 max-w-sm text-center text-[12px] font-medium text-[#667781]">
                        {t('whatsappLogs.filterNoMatchesHint')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setModalStatusFilter('sent');
                          setModalSearch('');
                        }}
                        className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-[#93c5fd] bg-[#eff6ff] px-3.5 text-[12px] font-semibold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
                      >
                        <RotateCcw size={12} strokeWidth={2.25} />
                        {t('whatsappLogs.resetFilters')}
                      </button>
                    </div>
                  ) : (
                    <div className="h-full min-w-0 overflow-auto">
                      <table className="w-full min-w-[640px] table-fixed text-left">
                        <colgroup>
                          <col className="w-[32%]" />
                          <col className="w-[14%]" />
                          <col className="w-[8%]" />
                          <col className="w-[26%]" />
                          <col className="w-[20%]" />
                        </colgroup>
                        <thead className="sticky top-0 z-[1]">
                          <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                              {t('whatsappLogs.colRecipient')}
                            </th>
                            <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                              {t('whatsappLogs.colStatus')}
                            </th>
                            <th className="px-2 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                              {t('whatsappLogs.colInfo')}
                            </th>
                            <th className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                              {t('whatsappLogs.colTemplate')}
                            </th>
                            <th className="px-4 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
                              {t('whatsappLogs.colTimestamp')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f2f5]">
                          {filteredDrillDownLogs.map((log, idx) => {
                            const rName = log.contact_name || log.name || t('whatsappLogs.unknownRecipient');
                            const rPhone = log.contact || log.phone || '---';
                            const logStatus = log.status || log.state;

                            return (
                              <tr
                                key={`${rPhone}-${log.indate || log.timestamp || idx}-${idx}`}
                                className="transition-colors hover:bg-[#f8fafc]"
                              >
                                <td className="px-4 py-2.5">
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[11px] font-bold text-[#1e40af]">
                                      {String(rName).charAt(0).toUpperCase() || '?'}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate text-[13px] font-semibold text-[#111b21]">{rName}</p>
                                      <p className="truncate text-[11px] font-medium text-[#8696a0]">{rPhone}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-3 py-2.5">
                                  <StatusPill status={logStatus} compact t={t} />
                                </td>
                                <td className="px-2 py-2.5 text-center">
                                  {String(logStatus || '').toLowerCase() === 'failed' ? (
                                    <div
                                      className="inline-flex cursor-help rounded-full p-1 text-rose-600 transition-colors hover:bg-rose-50"
                                      onMouseEnter={(e) => showErrorTooltip(log, e)}
                                      onMouseLeave={hideErrorTooltip}
                                      title={t('whatsappLogs.deliveryFailure')}
                                    >
                                      <AlertTriangle size={14} strokeWidth={2.5} />
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-[#d1d7db]">—</span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5">
                                  <span className="block truncate text-[12px] font-medium text-[#111b21]">
                                    {log.template_name || '---'}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <p className="text-[11px] font-medium tabular-nums text-[#667781]">
                                    {new Date(log.indate || log.timestamp).toLocaleString(dateLocale)}
                                  </p>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {!drillDownLoading && drillDownLogs.length > 0 ? (
                  <div className="flex shrink-0 items-center border-t border-[#e9edef] bg-[#f8fafc] px-4 py-2.5">
                    <p className="text-[11px] font-medium tabular-nums text-[#667781]">
                      {t('whatsappLogs.showingResults')
                        .replace('{shown}', String(filteredDrillDownLogs.length))
                        .replace('{total}', String(drillDownLogs.length))}
                    </p>
                  </div>
                ) : null}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Hover Preview Tooltip */}
        <AnimatePresence>
          {hoveredLog && (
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
                  <p className="text-[12px] font-bold">{t('whatsappLogs.messagePreview')}</p>
                </div>
                <p className="text-[10px] text-white/70 truncate">{hoveredLog.template_name}</p>
              </div>
              <div className="p-4 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: 'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")' }}>
                <div className="rounded-xl rounded-tl-none bg-white p-3 shadow-sm">
                  <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#111b21]">
                    {(() => {
                      const tId = hoveredLog.template_id || hoveredLog.template_name;
                      const matched = templates.find((tpl) => tpl.name === tId || tpl.id === tId || tpl.template_id === tId);
                      if (matched) {
                        return matched.components?.find(comp => comp.type === 'BODY')?.text || t('whatsappLogs.noBodyInTemplate');
                      }
                      return hoveredLog.body || hoveredLog.message || t('whatsappLogs.templateSnapshotUnavailable');
                    })()}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drill-down Error Tooltip — portaled + anchored so main modal stays still */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {hoveredDrillDownError && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: 'fixed',
                    top: errorTooltipPos.top,
                    left: errorTooltipPos.left,
                    zIndex: 3000,
                    pointerEvents: 'none',
                  }}
                  className="w-64 overflow-hidden rounded-xl border border-rose-200 bg-white shadow-2xl"
                >
                  <div className="bg-rose-600 p-2.5 text-white">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={14} />
                      <p className="text-[11px] font-bold uppercase tracking-wider">{t('whatsappLogs.deliveryFailure')}</p>
                    </div>
                  </div>
                  <div className="bg-rose-50/50 p-3.5">
                    <div className="mb-2">
                      <p className="mb-0.5 text-[10px] font-bold uppercase text-rose-800">{t('whatsappLogs.errorCodeLabel')}</p>
                      <code className="rounded bg-rose-100/50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-rose-600">
                        {hoveredDrillDownError.error_code || t('whatsappLogs.errUnknown')}
                      </code>
                    </div>
                    <div>
                      <p className="mb-0.5 text-[10px] font-bold uppercase text-rose-800">{t('whatsappLogs.forensicMessageLabel')}</p>
                      <p className="text-[11px] font-medium leading-relaxed text-rose-900">
                        {hoveredDrillDownError.error || t('whatsappLogs.gatewayErrorUnavailable')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-rose-100 bg-rose-50 px-3.5 py-2">
                    <span className="text-[9px] font-bold uppercase text-rose-400">
                      {t('whatsappLogs.recipientAbbrev')} {String(hoveredDrillDownError.contact || '').slice(-4) || '---'}
                    </span>
                    <span className="text-[9px] font-medium text-rose-400">
                      {new Date(hoveredDrillDownError.indate).toLocaleTimeString(dateLocale)}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}
      </SubPageWrapper>
    </PageWrapper>
  );
};

const ExportDownloadButton = ({ onClick, isExporting, t, compact = false }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={isExporting}
    title={isExporting ? t('whatsappLogs.exportGenerating') : t('whatsappLogs.exportCsvTitle')}
    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#93c5fd] bg-white font-semibold text-[#1e40af] transition-colors hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-60 ${
      compact ? 'px-1.5 py-1 text-[10px]' : 'px-3 py-2 text-[12px]'
    }`}
  >
    {isExporting ? (
      <Loader2 size={compact ? 13 : 14} className="animate-spin shrink-0" />
    ) : (
      <img
        src={excelIconSrc}
        alt=""
        aria-hidden="true"
        className="shrink-0 object-contain"
        style={{ width: compact ? 14 : 16, height: compact ? 14 : 16 }}
      />
    )}
    {t('whatsappLogs.exportDownload')}
  </button>
);

const STATUS_LABEL_KEYS = {
  running: 'whatsappLogs.statusRunning',
  started: 'whatsappLogs.statusStarted',
  completed: 'whatsappLogs.statusCompleted',
  delivered: 'whatsappLogs.statusDelivered',
  accepted: 'whatsappLogs.statusAccepted',
  failed: 'whatsappLogs.statusFailed',
  stopped: 'whatsappLogs.statusStopped',
  skipped: 'whatsappLogs.statusSkipped',
  excluded: 'whatsappLogs.statusSkipped',
  draft: 'whatsappLogs.statusDraft',
  pending: 'whatsappLogs.statusPending',
  sent: 'whatsappLogs.statusSent',
  read: 'whatsappLogs.statusRead',
  responded: 'whatsappLogs.statusResponded',
  replied: 'whatsappLogs.statusResponded',
};

const StatusPill = ({ status, compact = false, t }) => {
  const s = status?.toLowerCase();
  let style = { bg: 'bg-[#f0f2f5]', text: 'text-[#667781]', border: 'border-[#e9edef]' };
  if (s === 'running' || s === 'started') style = { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]' };
  else if (s === 'completed' || s === 'delivered' || s === 'accepted') style = { bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', border: 'border-[#d7ecf7]' };
  else if (s === 'read') style = { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', border: 'border-[#93c5fd]' };
  else if (s === 'responded' || s === 'replied') style = { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' };
  else if (s === 'failed' || s === 'stopped') style = { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100' };
  else if (s === 'skipped' || s === 'excluded') style = { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' };
  const key = STATUS_LABEL_KEYS[s];
  const label = key ? t(key) : status;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${style.bg} ${style.border} ${style.text} ${compact ? 'scale-90 origin-left' : ''}`}>
      {label}
    </span>
  );
};

export default WhatsAppLogs;
