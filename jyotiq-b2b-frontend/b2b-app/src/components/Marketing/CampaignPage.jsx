import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  RefreshCw, 
  Grid, 
  CheckCircle, 
  PlayCircle, 
  XCircle, 
  PauseCircle,
  Eye,
  Calendar,
  Loader2,
  Smartphone,
  Info,
  Megaphone,
  Table,
  LayoutGrid,
  FileText,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import marketingService from '../../services/marketingService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';
import CampaignTemplatePreviewModal from './CampaignTemplatePreviewModal';
import { getCampaignId } from './campaignDetailUtils';
import { findCampaignTemplate } from './WhatsAppTemplateMessagePreview';

function fillI18n(str, vars = {}) {
  return Object.entries(vars).reduce(
    (out, [k, v]) => out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? '')),
    String(str ?? ''),
  );
}

const STATUS_FILTERS = [
  { value: 'All', labelKey: 'whatsappCampaigns.filterAll' },
  { value: 'Active', labelKey: 'whatsappCampaigns.filterActive' },
  { value: 'Completed', labelKey: 'whatsappCampaigns.filterCompleted' },
  { value: 'Drafts', labelKey: 'whatsappCampaigns.filterDrafts' },
];

const CampaignPage = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedNumber, setSelectedNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [previewCampaign, setPreviewCampaign] = useState(null);

  const dateLocale =
    language === 'pt' ? 'pt-BR' : language === 'hi' ? 'hi-IN' : language === 'es' ? 'es-ES' : 'en-US';

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [numRes, campaignRes] = await Promise.all([
        marketingService.getWhatsappNumbers(),
        marketingService.getCampaigns()
      ]);

      const numbers = numRes?.data || numRes?.response || [];
      setWhatsappNumbers(numbers);
      
      let firstId = '';
      if (numbers.length > 0) {
        firstId = numbers[0].phone_no_id;
        setSelectedNumber(firstId);
      }

      // Fetch templates for previews
      if (firstId) {
        const tempRes = await marketingService.getTemplates(firstId);
        setTemplates(tempRes?.response?.data || []);
      }

      // Sort by campaign_start DESC (Step 3A)
      const campaignList = campaignRes?.data || [];
      const sorted = campaignList.sort((a, b) => 
        new Date(b.campaign_start || 0) - new Date(a.campaign_start || 0)
      );
      setCampaigns(sorted);
    } catch (error) {
      console.error("Data fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const refreshTemplates = async () => {
        if (selectedNumber) {
            try {
                const tempRes = await marketingService.getTemplates(selectedNumber);
                setTemplates(tempRes?.response?.data || []);
            } catch (err) {
                console.error("Template refresh error:", err);
            }
        }
    };
    refreshTemplates();
  }, [selectedNumber]);

  const handleToggleStatus = async (campaign) => {
    const newStatus = campaign.status === 'Running' ? 'N' : 'Y';
    const confirmMsg =
      newStatus === 'Y'
        ? t('whatsappCampaigns.confirmStart')
        : t('whatsappCampaigns.confirmPause');
    
    if (window.confirm(confirmMsg)) {
      try {
        const res = await marketingService.changeCampaignStatus({
          campaignId: campaign.id,
          status: newStatus,
          secret: "string" // As per Step 2 doc
        });
        if (res.responseCode === '00') {
          fetchInitialData();
        } else {
          alert(res.responseMessage || t('whatsappCampaigns.statusUpdateFailed'));
        }
      } catch (err) {
        alert(t('whatsappCampaigns.operationFailed'));
      }
    }
  };

  const handleShowPreview = (campaign) => {
    const template = findCampaignTemplate(templates, campaign);
    if (template) {
      setPreviewCampaign(campaign);
    } else {
      alert(t('whatsappCampaigns.templateContentNotFound'));
    }
  };

  const handleClosePreview = () => {
    setPreviewCampaign(null);
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      const matchesSearch = (c.campaign_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (c.status || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Running':
      case 'Started':
        return { bg: 'bg-[#dbeafe]', border: 'border-[#93c5fd]', text: 'text-[#1e40af]', icon: <PlayCircle size={14} />, label: t('whatsappCampaigns.statusRunning') };
      case 'Completed':
        return { bg: 'bg-[#e8f4fb]', border: 'border-[#d7ecf7]', text: 'text-[#1565c0]', icon: <CheckCircle size={14} />, label: t('whatsappCampaigns.statusCompleted') };
      case 'Failed':
      case 'Stopped':
        return { bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-600', icon: <XCircle size={14} />, label: t('whatsappCampaigns.statusStopped') };
      case 'Paused':
        return { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', icon: <PauseCircle size={14} />, label: t('whatsappCampaigns.statusPaused') };
      default:
        return { bg: 'bg-[#f0f2f5]', border: 'border-[#e9edef]', text: 'text-[#667781]', icon: <Info size={14} />, label: status };
    }
  };

  const formatDateTime = (dateStr) => {
      if (!dateStr) return '---';
      return new Date(dateStr).toLocaleString(dateLocale, {
          month: 'short', day: 'numeric', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
      });
  };

  const handleOpenCampaignDetails = (campaign) => {
    setPreviewCampaign(null);
    const id = getCampaignId(campaign);
    if (id) navigate(`/dashboard/campaign/${id}`);
  };

  const senderDisplay =
    whatsappNumbers.find((n) => n.phone_no_id === selectedNumber)?.display_phone_number ||
    whatsappNumbers.find((n) => n.phone_no_id === selectedNumber)?.phone_no ||
    selectedNumber;

  return (
    <PageWrapper
      title={t('marketing.campaignTitle')}
      subtitle={
        selectedNumber
          ? fillI18n(t('whatsappCampaigns.subtitleForSender'), { sender: senderDisplay })
          : t('marketing.campaignSubtitle')
      }
      icon={Megaphone}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('whatsappCampaigns.searchPlaceholder')}
      headerRight={
        <>
          <ActionBtn onClick={fetchInitialData} title={t('whatsappCampaigns.refresh')}>
            <RefreshCw size={16} />
          </ActionBtn>
          <ActionBtn onClick={() => setViewMode('table')} active={viewMode === 'table'} title={t('whatsappCampaigns.tableView')}>
            <Table size={16} />
          </ActionBtn>
          <ActionBtn onClick={() => setViewMode('grid')} active={viewMode === 'grid'} title={t('whatsappCampaigns.gridView')}>
            <LayoutGrid size={16} />
          </ActionBtn>
        </>
      }
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-3">
          <div className="rounded-2xl border border-[#e9edef] bg-white p-3.5 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="w-full lg:max-w-md">
                <label className="mb-1.5 block text-[11px] font-medium text-[#667781]">{t('whatsappCampaigns.senderLabel')}</label>
                <div className="relative">
                  <Smartphone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" />
                  <select
                    value={selectedNumber}
                    onChange={(e) => setSelectedNumber(e.target.value)}
                    className="h-10 w-full appearance-none rounded-xl border border-[#e9edef] bg-[#f0f2f5] pl-10 pr-3 text-[13px] font-medium text-[#111b21] outline-none focus:border-[#1d4ed8]"
                  >
                    {whatsappNumbers.map((num) => (
                      <option key={num.phone_no_id} value={num.phone_no_id}>
                        {num.display_phone_number || num.phone_no || num.phone_no_id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between lg:w-auto lg:justify-end lg:gap-4">
                <div className="w-full sm:w-auto">
                  <p className="mb-1.5 text-[11px] font-medium text-[#667781] lg:text-right">{t('whatsappCampaigns.statusLabel')}</p>
                  <div className="inline-flex w-full rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-1 sm:w-auto">
                    {STATUS_FILTERS.map(({ value, labelKey }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setStatusFilter(value)}
                        className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-[11px] font-medium transition-colors sm:flex-none ${
                          statusFilter === value
                            ? 'bg-white text-[#1e40af] shadow-sm'
                            : 'text-[#667781] hover:text-[#111b21]'
                        }`}
                      >
                        {t(labelKey)}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/campaign/create')}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
                >
                  <Plus size={14} />
                  {t('whatsappCampaigns.newCampaign')}
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e9edef] bg-white py-28">
              <Loader2 size={32} className="mb-3 animate-spin text-[#1d4ed8]" />
              <p className="text-[12px] font-medium text-[#667781]">{t('whatsappCampaigns.loading')}</p>
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d1d7db] bg-white py-24">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f2f5] text-[#8696a0]">
                <Grid size={26} />
              </div>
              <p className="text-[13px] font-semibold text-[#111b21]">{t('whatsappCampaigns.emptyTitle')}</p>
              <p className="mt-1 max-w-sm text-center text-[12px] text-[#667781]">{t('whatsappCampaigns.emptyHint')}</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence>
                {filteredCampaigns.map((c, idx) => {
                  const status = getStatusStyle(c.status);
                  return (
                    <motion.div
                      key={c.id || idx}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm transition-all hover:border-[#93c5fd] hover:shadow-[0_8px_24px_-16px_rgba(30,64,175,0.35)]"
                    >
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.border} ${status.bg} ${status.text}`}
                        >
                          {status.icon}
                          {status.label}
                        </span>
                        <p className="pt-0.5 text-right text-[10px] font-medium text-[#8696a0]">
                          {fillI18n(t('whatsappCampaigns.created'), { date: formatDateTime(c.campaign_start) })}
                        </p>
                      </div>

                      <h4
                        className="mb-1 truncate text-[15px] font-semibold leading-snug text-[#111b21]"
                        title={c.campaign_name}
                      >
                        {c.campaign_name}
                      </h4>
                      <p
                        className="mb-3 flex items-center gap-1.5 truncate text-[11px] font-medium text-[#8696a0]"
                        title={c.template_id}
                      >
                        <FileText size={12} className="shrink-0" />
                        <span className="truncate">
                          {fillI18n(t('whatsappCampaigns.templateWithId'), { id: c.template_id || '—' })}
                        </span>
                      </p>

                      <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#e9edef]">
                          <Calendar size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-medium text-[#8696a0]">{t('whatsappCampaigns.schedule')}</p>
                          <div className="mt-1 grid grid-cols-2 gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] text-[#8696a0]">{t('whatsappCampaigns.startLabel')}</p>
                              <p className="truncate text-[11px] font-medium text-[#3b4a54]">
                                {formatDateTime(c.campaign_start)}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] text-[#8696a0]">{t('whatsappCampaigns.endLabel')}</p>
                              <p className="truncate text-[11px] font-medium text-[#3b4a54]">
                                {formatDateTime(c.campaign_end)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          title={t('whatsappCampaigns.pauseOrResume')}
                          className="inline-flex items-center justify-center h-[38px] w-[38px] shrink-0 rounded-xl border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:border-[#93c5fd] hover:bg-[#f8fafc] hover:text-[#1e40af]"
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCampaignDetails(c)}
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#dbeafe] px-3 h-[38px] text-[12px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd] transition-colors hover:bg-[#bfdbfe]"
                        >
                          <Eye size={14} className="shrink-0" />
                          <span className="truncate">{t('whatsappCampaigns.viewDetails')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShowPreview(c)}
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#e9edef] bg-white px-3 h-[38px] text-[12px] font-semibold text-[#111b21] transition-colors hover:border-[#93c5fd] hover:bg-[#f8fafc] hover:text-[#1e40af]"
                        >
                          <Smartphone size={14} className="shrink-0" />
                          <span className="truncate">{t('whatsappCampaigns.preview')}</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left">
                  <thead>
                    <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappCampaigns.colCampaign')}</th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappCampaigns.colStatus')}</th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{t('whatsappCampaigns.colSchedule')}</th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">{t('whatsappCampaigns.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f2f5]">
                    {filteredCampaigns.map((c, idx) => {
                      const status = getStatusStyle(c.status);
                      return (
                        <tr key={c.id || idx} className="hover:bg-[#f8fafc]">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[13px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                                {c.campaign_name?.charAt(0)?.toUpperCase() || '?'}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#111b21]">{c.campaign_name}</p>
                                <p className="truncate text-[11px] font-medium text-[#8696a0]">
                                  {fillI18n(t('whatsappCampaigns.templateWithId'), { id: c.template_id })}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.border} ${status.bg} ${status.text}`}
                            >
                              {status.icon}
                              {status.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-[12px] font-medium text-[#3b4a54]">
                              {fillI18n(t('whatsappCampaigns.start'), { date: formatDateTime(c.campaign_start) })}
                            </p>
                            <p className="text-[11px] font-medium text-[#8696a0]">
                              {fillI18n(t('whatsappCampaigns.end'), { date: formatDateTime(c.campaign_end) })}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <ActionBtn onClick={() => handleToggleStatus(c)} title={t('whatsappCampaigns.pauseOrResume')}>
                                <RefreshCw size={16} />
                              </ActionBtn>
                              <ActionBtn
                                onClick={() => handleOpenCampaignDetails(c)}
                                title={t('whatsappCampaigns.viewCampaign')}
                              >
                                <Eye size={16} />
                              </ActionBtn>
                              <ActionBtn title={t('whatsappCampaigns.removePlaceholder')}>
                                <XCircle size={16} />
                              </ActionBtn>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <AnimatePresence>
            {previewCampaign && (
              <CampaignTemplatePreviewModal
                key={previewCampaign.id ?? previewCampaign.campaign_id ?? previewCampaign.campaign_name}
                campaign={previewCampaign}
                templates={templates}
                onClose={handleClosePreview}
              />
            )}
          </AnimatePresence>
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default CampaignPage;
