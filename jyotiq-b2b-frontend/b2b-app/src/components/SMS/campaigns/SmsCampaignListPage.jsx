import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Calendar,
  CheckCircle,
  Eye,
  LayoutGrid,
  Loader2,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Table,
  XCircle,
} from 'lucide-react';
import { ActionBtn } from '../../Layout/PageWrapper';
import SubPageWrapper from '../../ui/SubPageWrapper';
import { StatCard, StatCardRow } from '../../ui';
import EmailSection from '../../Email/EmailSection';
import { useLanguage } from '../../../i18n';
import {
  getSmsCampaignId,
  listSmsCampaigns,
  normalizeSmsCampaignList,
} from '../../../services/smsService';
import SmsCampaignDetailModal from './SmsCampaignDetailModal';
import { SMS_ROUTES } from '../constants/routes';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = ['All', 'Queued', 'Running', 'Completed', 'Failed'];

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
      label: status,
    };
  }
  if (['completed', 'sent', 'done'].includes(s)) {
    return {
      bg: 'bg-[#e8f4fb]',
      border: 'border-[#d7ecf7]',
      text: 'text-[#1565c0]',
      icon: CheckCircle,
      label: status,
    };
  }
  if (['failed', 'stopped', 'error'].includes(s)) {
    return {
      bg: 'bg-rose-50',
      border: 'border-rose-100',
      text: 'text-rose-600',
      icon: XCircle,
      label: status,
    };
  }
  if (['queued', 'scheduled', 'pending'].includes(s)) {
    return {
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      text: 'text-amber-700',
      icon: PauseCircle,
      label: status,
    };
  }
  return {
    bg: 'bg-[#f0f2f5]',
    border: 'border-[#e9edef]',
    text: 'text-[#667781]',
    icon: PauseCircle,
    label: status || 'Unknown',
  };
};

export default function SmsCampaignListPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { searchQuery = '', refreshToken = 0 } = useOutletContext() || {};

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [statusFilter, setStatusFilter] = useState('All');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [detailCampaign, setDetailCampaign] = useState(null);

  const fetchCampaigns = useCallback(async (nextOffset = 0, append = false) => {
    try {
      setLoading(true);
      const res = await listSmsCampaigns({ limit: PAGE_SIZE, offset: nextOffset });
      const list = normalizeSmsCampaignList(res);
      const sorted = [...list].sort(
        (a, b) =>
          new Date(b.scheduledAt || b.createdAt || 0) - new Date(a.scheduledAt || a.createdAt || 0),
      );
      setCampaigns((prev) => (append ? [...prev, ...sorted] : sorted));
      setHasMore(list.length >= PAGE_SIZE);
      setOffset(nextOffset);
    } catch (error) {
      console.error('SMS campaign list error:', error);
      if (!append) setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns(0, false);
  }, [fetchCampaigns, refreshToken]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const name = (campaign.campaignName || '').toLowerCase();
      const status = (campaign.status || '').toLowerCase();
      const q = String(searchQuery || '').toLowerCase();
      const matchesSearch =
        name.includes(q) || status.includes(q) || String(campaign.templateId || '').includes(q);
      const matchesStatus =
        statusFilter === 'All' || status === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const completed = campaigns.filter((c) =>
      ['completed', 'sent', 'done'].includes(String(c.status || '').toLowerCase()),
    ).length;
    const queued = campaigns.filter((c) =>
      ['queued', 'scheduled', 'pending'].includes(String(c.status || '').toLowerCase()),
    ).length;
    return { total: campaigns.length, completed, queued };
  }, [campaigns]);

  const hasFilters = Boolean(searchQuery?.trim()) || statusFilter !== 'All';
  const isEmpty = !loading && filteredCampaigns.length === 0;

  return (
    <SubPageWrapper innerClassName="space-y-3">
      <StatCardRow>
        <StatCard
          label={t('sms.campaign.totalCampaigns')}
          value={stats.total}
          icon={MessageSquare}
          accent="brand"
        />
        <StatCard
          label={t('sms.campaign.sentCount')}
          value={stats.completed}
          icon={CheckCircle}
          accent="blue"
        />
        <StatCard
          label={t('sms.campaign.queuedCount')}
          value={stats.queued}
          icon={Calendar}
          accent="amber"
        />
      </StatCardRow>

      <div className="rounded-2xl border border-[#e9edef] bg-white p-3.5 shadow-sm">
        <div className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex shrink-0 items-center gap-2 text-[#667781]">
            <MessageSquare size={18} className="shrink-0 text-[#1d4ed8]" />
            <p className="whitespace-nowrap text-[12px] font-medium">
              {t('sms.campaign.filterHint')}
            </p>
            <span className="hidden text-[11px] text-[#8696a0] sm:inline">
              · {filteredCampaigns.length} shown
            </span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
            <ActionBtn
              onClick={() => setViewMode('table')}
              active={viewMode === 'table'}
              title="Table view"
            >
              <Table size={16} />
            </ActionBtn>
            <ActionBtn
              onClick={() => setViewMode('grid')}
              active={viewMode === 'grid'}
              title="Grid view"
            >
              <LayoutGrid size={16} />
            </ActionBtn>
            <span className="hidden shrink-0 text-[11px] font-medium text-[#667781] sm:inline">
              {t('sms.campaign.statusFilter')}
            </span>
            <div className="inline-flex max-w-full shrink-0 overflow-x-auto rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-1 custom-scrollbar">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-[11px] font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-white text-[#1e40af] shadow-sm'
                      : 'text-[#667781] hover:text-[#111b21]'
                  }`}
                >
                  {status === 'All' ? t('sms.campaign.allStatuses') : status}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading && campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e9edef] bg-white py-28">
          <Loader2 size={32} className="mb-3 animate-spin text-[#1d4ed8]" />
          <p className="text-[12px] font-medium text-[#667781]">{t('sms.campaign.loading')}</p>
        </div>
      ) : isEmpty ? (
        <EmailSection
          title={
            hasFilters ? t('sms.campaign.emptyFilteredTitle') : t('sms.campaign.emptyTitle')
          }
          subtitle={
            hasFilters ? t('sms.campaign.emptyFilteredSubtitle') : t('sms.campaign.emptySubtitle')
          }
        >
          <button
            type="button"
            onClick={() => navigate(SMS_ROUTES.createCampaign)}
            className="mt-1 inline-flex h-9 items-center gap-2 rounded-full bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white hover:bg-[#1e40af]"
          >
            {t('sms.campaign.createFirst')}
          </button>
        </EmailSection>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {filteredCampaigns.map((campaign, idx) => {
              const id = getSmsCampaignId(campaign);
              const status = getStatusStyle(campaign.status);
              const StatusIcon = status.icon;
              return (
                <motion.div
                  key={id || idx}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm transition-all hover:border-[#93c5fd] hover:shadow-[0_8px_24px_-16px_rgba(30,64,175,0.35)]"
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${status.border} ${status.bg} ${status.text}`}
                    >
                      <StatusIcon size={14} />
                      {status.label}
                    </span>
                    <p className="text-right text-[10px] font-medium text-[#8696a0]">
                      {formatDateTime(campaign.scheduledAt || campaign.createdAt)}
                    </p>
                  </div>

                  <h4 className="mb-1 text-[15px] font-semibold leading-snug text-[#111b21]">
                    {campaign.campaignName}
                  </h4>
                  <p className="mb-3 truncate text-[11px] text-[#8696a0]">
                    {campaign.templateName || `${t('sms.campaign.template')} #${campaign.templateId}`}
                  </p>

                  <div className="mb-4 grid grid-cols-3 gap-2">
                    <MetricBox
                      label={t('sms.campaign.totalRecipients')}
                      value={campaign.totalRecipients ?? 0}
                    />
                    <MetricBox label={t('sms.campaign.sentCount')} value={campaign.sentCount ?? 0} />
                    <MetricBox
                      label={t('sms.campaign.failedCount')}
                      value={campaign.failedCount ?? 0}
                      variant="danger"
                    />
                  </div>

                  <div className="mb-4 flex items-center justify-between rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-[#8696a0]">
                        {t('sms.campaign.schedule')}
                      </p>
                      <p className="mt-1 text-[11px] font-medium capitalize text-[#3b4a54]">
                        {campaign.scheduleType || 'instant'}
                      </p>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#e9edef]">
                      <Calendar size={15} />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailCampaign(campaign)}
                    className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#dbeafe] px-3 py-2.5 text-[12px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd] transition-colors hover:bg-[#bfdbfe]"
                  >
                    <Eye size={14} className="shrink-0" />
                    {t('sms.campaign.viewDetails')}
                  </button>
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
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('sms.campaign.colCampaign')}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('sms.campaign.statusFilter')}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('sms.campaign.colRecipients')}
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                    {t('sms.campaign.schedule')}
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {filteredCampaigns.map((campaign, idx) => {
                  const id = getSmsCampaignId(campaign);
                  const status = getStatusStyle(campaign.status);
                  const StatusIcon = status.icon;
                  return (
                    <tr key={id || idx} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[13px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                            {campaign.campaignName?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#111b21]">
                              {campaign.campaignName}
                            </p>
                            <p className="truncate text-[11px] font-medium text-[#8696a0]">
                              {campaign.templateName ||
                                `${t('sms.campaign.colTemplate')}: ${campaign.templateId ?? '—'}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${status.border} ${status.bg} ${status.text}`}
                        >
                          <StatusIcon size={14} />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[12px] font-semibold tabular-nums text-[#111b21]">
                          {campaign.totalRecipients ?? 0}
                        </p>
                        <p className="text-[11px] text-[#8696a0]">
                          {campaign.sentCount ?? 0} sent · {campaign.failedCount ?? 0} failed
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[12px] font-medium capitalize text-[#3b4a54]">
                          {campaign.scheduleType || 'instant'}
                        </p>
                        <p className="text-[11px] font-medium text-[#8696a0]">
                          {formatDateTime(campaign.scheduledAt || campaign.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end">
                          <ActionBtn
                            onClick={() => setDetailCampaign(campaign)}
                            title={t('sms.campaign.viewDetails')}
                          >
                            <Eye size={16} />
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

      {hasMore && !loading && filteredCampaigns.length > 0 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => fetchCampaigns(offset + PAGE_SIZE, true)}
            className="rounded-full border border-[#e9edef] bg-white px-4 py-2 text-[12px] font-semibold text-[#1e40af] hover:bg-[#f8fafc]"
          >
            {t('sms.campaign.loadMore')}
          </button>
        </div>
      )}

      <AnimatePresence>
        {detailCampaign && (
          <SmsCampaignDetailModal
            campaignSummary={detailCampaign}
            onClose={() => setDetailCampaign(null)}
          />
        )}
      </AnimatePresence>
    </SubPageWrapper>
  );
}

function MetricBox({ label, value, variant = 'default' }) {
  const valueClass =
    variant === 'danger' && Number(value) > 0 ? 'text-rose-600' : 'text-[#111b21]';
  return (
    <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-2.5 text-center">
      <p className="text-[10px] font-medium text-[#8696a0]">{label}</p>
      <p className={`mt-0.5 text-[13px] font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}
