import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const MotionDiv = motion.div;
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
  Info,
  Megaphone,
  Table,
  LayoutGrid,
  Mail,
  Trash2,
  Ban,
  Settings,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../../../Layout/PageWrapper';
import { SubPageWrapper, Skeleton } from '../../../ui';
import { useLanguage } from '../../../../i18n';
import {
  listEmailCampaigns,
  cancelEmailCampaign,
  deleteEmailCampaign,
  normalizeEmailCampaignList,
  getEmailCampaignId,
} from '../../../../services/emailCampaignService';
import EmailCampaignConfirmModal from './EmailCampaignConfirmModal';

const PAGE_SIZE = 20;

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

const EmailCampaignListPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const ct = (key, fallback) => {
    const val = t(`email.campaignList.${key}`);
    return val && val !== `email.campaignList.${key}` ? val : fallback;
  };

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const fetchCampaigns = useCallback(async (nextOffset = 0, append = false) => {
    try {
      setLoading(true);
      const res = await listEmailCampaigns({ limit: PAGE_SIZE, offset: nextOffset });
      const list = normalizeEmailCampaignList(res);
      const sorted = [...list].sort(
        (a, b) =>
          new Date(b.scheduledAt || b.createdAt || 0) - new Date(a.scheduledAt || a.createdAt || 0),
      );

      setCampaigns((prev) => (append ? [...prev, ...sorted] : sorted));
      setHasMore(list.length >= PAGE_SIZE);
      setOffset(nextOffset);
    } catch (error) {
      console.error('Email campaign list error:', error);
      if (!append) setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) fetchCampaigns(0, false);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fetchCampaigns]);

  const handleRefresh = () => fetchCampaigns(0, false);

  const handleLoadMore = () => {
    if (!hasMore || loading) return;
    fetchCampaigns(offset + PAGE_SIZE, true);
  };

  const openConfirm = (type, campaign, e) => {
    e?.stopPropagation?.();
    if (!getEmailCampaignId(campaign)) return;
    setConfirmAction({ type, campaign });
  };

  const closeConfirm = () => {
    if (!confirmSubmitting) setConfirmAction(null);
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    const id = getEmailCampaignId(confirmAction.campaign);
    if (!id) return;

    setConfirmSubmitting(true);
    setActionId(id);
    try {
      if (confirmAction.type === 'cancel') {
        await cancelEmailCampaign(id);
      } else {
        await deleteEmailCampaign(id);
      }
      setConfirmAction(null);
      handleRefresh();
    } catch (err) {
      const errKey =
        confirmAction.type === 'cancel' ? 'cancelError' : 'deleteError';
      alert(
        err?.message ||
          ct(
            errKey,
            confirmAction.type === 'cancel'
              ? 'Failed to cancel campaign'
              : 'Failed to delete campaign',
          ),
      );
    } finally {
      setConfirmSubmitting(false);
      setActionId(null);
    }
  };

  const statusOptions = ['All', 'Scheduled', 'Running', 'Completed', 'Cancelled'];

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const name = (c.campaignName || '').toLowerCase();
      const status = (c.status || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        name.includes(q) || status.includes(q) || String(c.templateId || '').includes(q);
      const matchesStatus =
        statusFilter === 'All' ||
        status === statusFilter.toLowerCase() ||
        (statusFilter === 'Cancelled' && (status === 'cancelled' || status === 'canceled'));
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const getStatusStyle = (status) => {
    const s = String(status || '').toLowerCase();
    if (['running', 'started', 'sending', 'active'].includes(s)) {
      return {
        bg: 'bg-[#dbeafe]',
        border: 'border-[#93c5fd]',
        text: 'text-[#1e40af]',
        icon: <PlayCircle size={14} />,
        label: status,
      };
    }
    if (['completed', 'sent', 'done'].includes(s)) {
      return {
        bg: 'bg-[#e8f4fb]',
        border: 'border-[#d7ecf7]',
        text: 'text-[#1565c0]',
        icon: <CheckCircle size={14} />,
        label: status,
      };
    }
    if (['failed', 'stopped', 'error'].includes(s)) {
      return {
        bg: 'bg-rose-50',
        border: 'border-rose-100',
        text: 'text-rose-600',
        icon: <XCircle size={14} />,
        label: status,
      };
    }
    if (['paused', 'pending', 'scheduled'].includes(s)) {
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-100',
        text: 'text-amber-700',
        icon: <PauseCircle size={14} />,
        label: status,
      };
    }
    if (['cancelled', 'canceled'].includes(s)) {
      return {
        bg: 'bg-[#f0f2f5]',
        border: 'border-[#e9edef]',
        text: 'text-[#667781]',
        icon: <Ban size={14} />,
        label: status,
      };
    }
    return {
      bg: 'bg-[#f0f2f5]',
      border: 'border-[#e9edef]',
      text: 'text-[#667781]',
      icon: <Info size={14} />,
      label: status || 'Unknown',
    };
  };

  const canCancel = (status) => {
    const s = String(status || '').toLowerCase();
    return !['completed', 'cancelled', 'canceled', 'failed', 'deleted', 'sent'].includes(s);
  };

  return (
    <PageWrapper
      title={ct('title', 'Email Campaign List')}
      subtitle={ct('subtitle', 'View and manage your email marketing campaigns')}
      icon={Megaphone}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('common.searchPlaceholder')}
      headerRight={
        <>
          <ActionBtn
            onClick={() => navigate('/dashboard/email/setup')}
            title={t('email.navSettings')}
          >
            <Settings size={16} />
          </ActionBtn>
          <ActionBtn onClick={handleRefresh} title={t('common.refresh')}>
            <RefreshCw size={16} />
          </ActionBtn>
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
        </>
      }
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-3">
        <div className="rounded-2xl border border-[#e9edef] bg-white p-3.5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex shrink-0 items-center gap-2 text-[#667781]">
              <Mail size={18} className="shrink-0 text-[#1d4ed8]" />
              <p className="whitespace-nowrap text-[12px] font-medium">
                {ct('filterHint', 'Email broadcast campaigns')}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="shrink-0 text-[11px] font-medium text-[#667781]">
                  {ct('statusFilter', 'Status')}
                </span>
                <div className="inline-flex shrink-0 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-1">
                  {statusOptions.map((status) => (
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
                      {status}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dashboard/email/send')}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                <Plus size={14} />
                {ct('newCampaign', 'New campaign')}
              </button>
            </div>
          </div>
        </div>

        {loading && campaigns.length === 0 ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-[#e9edef] bg-white p-4">
                 <div className="flex items-center gap-4 w-full">
                    <Skeleton className="w-10 h-10 shrink-0" rounded="full" />
                    <div className="flex flex-col gap-2 flex-1">
                      <Skeleton className="h-4 w-64" rounded="sm" />
                      <Skeleton className="h-3 w-32" rounded="sm" />
                    </div>
                 </div>
              </div>
            ))}
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d1d7db] bg-white py-24">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f2f5] text-[#8696a0]">
              <Grid size={26} />
            </div>
            <p className="text-[13px] font-semibold text-[#111b21]">
              {ct('emptyTitle', 'No campaigns match your filters')}
            </p>
            <p className="mt-1 max-w-sm text-center text-[12px] text-[#667781]">
              {ct('emptySubtitle', 'Try another status or search keyword, or create a new campaign.')}
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard/email/send')}
              className="mt-4 rounded-full bg-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1e40af]"
            >
              {ct('createFirst', 'Create campaign')}
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {filteredCampaigns.map((c, idx) => {
                const status = getStatusStyle(c.status);
                const id = getEmailCampaignId(c);
                const busy = actionId === id;
                return (
                  <MotionDiv
                    key={id || idx}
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
                      <p className="text-right text-[10px] font-medium text-[#8696a0]">
                        {formatDateTime(c.scheduledAt || c.createdAt)}
                      </p>
                    </div>

                    <h4 className="mb-3 text-[15px] font-semibold leading-snug text-[#111b21]">
                      {c.campaignName}
                    </h4>

                    <div className="mb-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('template', 'Template')}
                        </p>
                        <p
                          className="mt-0.5 truncate text-[12px] font-semibold text-[#111b21]"
                          title={String(c.templateId)}
                        >
                          {c.templateId ?? '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('recipients', 'Recipients')}
                        </p>
                        <p className="mt-0.5 text-[12px] font-semibold text-[#111b21]">
                          {c.recipientCount ?? '—'}
                        </p>
                      </div>
                      <div className="col-span-2 flex items-center justify-between rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-[#8696a0]">
                            {ct('schedule', 'Schedule')}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-[#3b4a54]">
                            {c.scheduleType || 'instant'} · {formatDateTime(c.scheduledAt)}
                          </p>
                        </div>
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#e9edef]">
                          <Calendar size={15} />
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy || !id}
                        onClick={() => id && navigate(`/dashboard/email/campaigns/${id}`)}
                        className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#dbeafe] px-3 py-2.5 text-[12px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd] transition-colors hover:bg-[#bfdbfe] disabled:opacity-50"
                      >
                        <Eye size={14} className="shrink-0" />
                        <span className="truncate">{ct('viewDetails', 'View details')}</span>
                      </button>
                      {canCancel(c.status) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => openConfirm('cancel', c, e)}
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50"
                        >
                          <Ban size={14} className="shrink-0" />
                          <span className="truncate">{ct('cancelCampaign', 'Cancel')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={(e) => openConfirm('delete', c, e)}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50"
                        title={ct('deleteCampaign', 'Delete')}
                        aria-label={ct('deleteCampaign', 'Delete')}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </MotionDiv>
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
                      {ct('colCampaign', 'Campaign')}
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                      {ct('statusFilter', 'Status')}
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                      {ct('schedule', 'Schedule')}
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f5]">
                  {filteredCampaigns.map((c, idx) => {
                    const status = getStatusStyle(c.status);
                    const id = getEmailCampaignId(c);
                    const busy = actionId === id;
                    return (
                      <tr key={id || idx} className="hover:bg-[#f8fafc]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[13px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                              {c.campaignName?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#111b21]">
                                {c.campaignName}
                              </p>
                              <p className="truncate text-[11px] font-medium text-[#8696a0]">
                                Template: {c.templateId ?? '—'}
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
                            {c.scheduleType || 'instant'}
                          </p>
                          <p className="text-[11px] font-medium text-[#8696a0]">
                            {formatDateTime(c.scheduledAt || c.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <ActionBtn
                              onClick={() => id && navigate(`/dashboard/email/campaigns/${id}`)}
                              title={ct('viewDetails', 'View details')}
                              disabled={!id}
                            >
                              <Eye size={16} />
                            </ActionBtn>
                            {canCancel(c.status) && (
                              <ActionBtn
                                onClick={() => openConfirm('cancel', c)}
                                title={ct('cancelCampaign', 'Cancel')}
                                disabled={busy}
                              >
                                <Ban size={16} />
                              </ActionBtn>
                            )}
                            <ActionBtn
                              onClick={() => openConfirm('delete', c)}
                              title={ct('deleteCampaign', 'Delete')}
                              disabled={busy}
                            >
                              <Trash2 size={16} />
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
              onClick={handleLoadMore}
              className="rounded-full border border-[#e9edef] bg-white px-4 py-2 text-[12px] font-semibold text-[#1e40af] hover:bg-[#f8fafc]"
            >
              {ct('loadMore', 'Load more')}
            </button>
          </div>
        )}

        <EmailCampaignConfirmModal
          type={confirmAction?.type}
          campaign={confirmAction?.campaign}
          isOpen={Boolean(confirmAction)}
          onClose={closeConfirm}
          onConfirm={executeConfirm}
          isSubmitting={confirmSubmitting}
        />
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default EmailCampaignListPage;
