import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const MotionDiv = motion.div;
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Filter,
  Loader2,
  Mail,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../../Layout/PageWrapper';
import { Avatar, SpinnerPage, SubPageWrapper } from '../../../ui';
import { useLanguage } from '../../../../i18n';
import {
  cancelEmailCampaign,
  deleteEmailCampaign,
  extractEmailCampaignPayload,
  extractEmailCampaignStatsPayload,
  getEmailCampaign,
  getEmailCampaignId,
  getEmailCampaignRecipients,
  getEmailCampaignStats,
  hasEmailCampaignStatsIdentity,
  normalizeEmailCampaignRecord,
  normalizeEmailCampaignRecipients,
  normalizeEmailCampaignStats,
} from '../../../../services/emailCampaignService';
import EmailCampaignConfirmModal from './EmailCampaignConfirmModal';
import EmailCampaignTemplatePreviewPanel from './EmailCampaignTemplatePreviewPanel';

const RECIPIENTS_PAGE_SIZE = 100;
const EMPTY_STATS = () => normalizeEmailCampaignStats(null);

const EMAIL_KPI_STATUS_GROUPS = Object.freeze({
  all: [],
  sent: ['sent', 'delivered', 'opened', 'open', 'clicked', 'click', 'success'],
  failed: ['failed', 'bounce', 'bounced', 'error', 'rejected', 'undelivered'],
  opened: ['opened', 'open', 'clicked', 'click'],
  clicked: ['clicked', 'click'],
});

const formatDate = (dateStr, locale = 'en-US') => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDateTime = (dateStr, locale = 'en-US') => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatRate = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0%';
  const rounded = Math.round(n * 100) / 100;
  return `${rounded}%`;
};

const pctLabel = (count, total) => {
  const c = Number(count) || 0;
  const t = Number(total) || 0;
  if (!t) return '0%';
  return `${Math.round((c / t) * 1000) / 10}%`;
};

const getStatusStyle = (status) => {
  const s = String(status || '').toLowerCase();
  if (['running', 'started', 'sending', 'active'].includes(s)) {
    return {
      bg: 'bg-[#dbeafe]',
      border: 'border-[#93c5fd]',
      text: 'text-[#1e40af]',
      Icon: PlayCircle,
    };
  }
  if (['clicked', 'click'].includes(s)) {
    return {
      bg: 'bg-violet-50',
      border: 'border-violet-100',
      text: 'text-violet-600',
      Icon: MousePointerClick,
    };
  }
  if (['opened', 'open'].includes(s)) {
    return {
      bg: 'bg-[#e0f2fe]',
      border: 'border-[#bae6fd]',
      text: 'text-[#0369a1]',
      Icon: Eye,
    };
  }
  if (['completed', 'sent', 'done', 'delivered'].includes(s)) {
    return {
      bg: 'bg-[#e8f4fb]',
      border: 'border-[#d7ecf7]',
      text: 'text-[#1565c0]',
      Icon: CheckCircle2,
    };
  }
  if (['failed', 'stopped', 'error', 'bounced', 'bounce'].includes(s)) {
    return {
      bg: 'bg-rose-50',
      border: 'border-rose-100',
      text: 'text-rose-600',
      Icon: XCircle,
    };
  }
  if (['paused', 'pending', 'scheduled'].includes(s)) {
    return {
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      text: 'text-amber-700',
      Icon: PauseCircle,
    };
  }
  if (['cancelled', 'canceled'].includes(s)) {
    return {
      bg: 'bg-[#f0f2f5]',
      border: 'border-[#e9edef]',
      text: 'text-[#667781]',
      Icon: Ban,
    };
  }
  return {
    bg: 'bg-[#f0f2f5]',
    border: 'border-[#e9edef]',
    text: 'text-[#667781]',
    Icon: Mail,
  };
};

function BackToCampaignsButton({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="group inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-[#667781] transition-colors hover:text-[#1d4ed8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2 sm:text-[13px]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#54656f] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors group-hover:border-[#93c5fd] group-hover:bg-[#eff6ff] group-hover:text-[#1d4ed8]">
        <ArrowLeft size={16} strokeWidth={2} aria-hidden />
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function MetricCard({
  icon,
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
    interactive
      ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2'
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const body = (
    <div className="flex items-start gap-3">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accents[accent] || accents.brand}`}
      >
        {icon ? React.createElement(icon, { size: 16, strokeWidth: 2 }) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[#8696a0]">{label}</p>
        <p className="mt-0.5 text-[22px] font-bold tabular-nums leading-none text-[#111b21]">
          {value}
        </p>
        {pct ? <p className="mt-1 text-[11px] font-semibold text-[#667781]">{pct}</p> : null}
      </div>
    </div>
  );

  if (!interactive) {
    return <div className={className}>{body}</div>;
  }

  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={className}>
      {body}
    </button>
  );
}

function StatusPill({ status }) {
  const style = getStatusStyle(status);
  const StatusIcon = style.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${style.bg} ${style.border} ${style.text}`}
    >
      <StatusIcon size={12} className="shrink-0" aria-hidden />
      {status || '—'}
    </span>
  );
}

function matchesKpi(status, kpi) {
  const groups = EMAIL_KPI_STATUS_GROUPS[kpi] || EMAIL_KPI_STATUS_GROUPS.all;
  if (!groups.length) return true;
  const s = String(status || '').trim().toLowerCase();
  return groups.includes(s);
}

async function fetchCampaignRecord(campaignId) {
  const res = await getEmailCampaign(campaignId);
  const payload = extractEmailCampaignPayload(res);
  const normalized = normalizeEmailCampaignRecord(payload);
  if (!getEmailCampaignId(normalized)) return null;
  return normalized;
}

async function fetchCampaignStatsRecord(campaignId) {
  const res = await getEmailCampaignStats(campaignId);
  const payload = extractEmailCampaignStatsPayload(res);
  return normalizeEmailCampaignStats(payload);
}

const TABS = [
  { id: 'recipients', labelKey: 'tabRecipients', icon: Users, showCount: true, fallback: 'Recipients' },
  { id: 'template', labelKey: 'tabTemplate', icon: FileText, showCount: false, fallback: 'Template used' },
  { id: 'configuration', labelKey: 'tabConfiguration', icon: SlidersHorizontal, showCount: false, fallback: 'Configuration' },
];

export default function EmailCampaignDetailPage() {
  const { campaignId: routeCampaignId } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const dateLocale =
    language === 'hi' ? 'hi-IN' : language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US';

  const ct = useCallback(
    (key, fallback) => {
      const val = t(`email.campaignDetail.${key}`, fallback);
      return val && val !== `email.campaignDetail.${key}` ? val : fallback;
    },
    [t],
  );

  const campaignId = routeCampaignId;
  const recipientsSectionRef = useRef(null);
  const requestGenRef = useRef(0);

  const [campaign, setCampaign] = useState(null);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [recipients, setRecipients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recipientsLoading, setRecipientsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [recipientsOffset, setRecipientsOffset] = useState(0);
  const [hasMoreRecipients, setHasMoreRecipients] = useState(false);
  const [loadingMoreRecipients, setLoadingMoreRecipients] = useState(false);
  const [activeTab, setActiveTab] = useState('recipients');
  const [searchQuery, setSearchQuery] = useState('');
  const [kpiFilter, setKpiFilter] = useState('all');
  const [error, setError] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const loadRecipientsPage = useCallback(
    async ({ offset = 0, append = false, showLoader = true, requestGen } = {}) => {
      if (!campaignId) {
        setRecipients([]);
        setRecipientsLoading(false);
        return;
      }

      const gen = requestGen ?? requestGenRef.current;
      const isStale = () => gen !== requestGenRef.current;

      try {
        if (showLoader && !append) setRecipientsLoading(true);
        if (append) setLoadingMoreRecipients(true);

        const res = await getEmailCampaignRecipients({
          campaignId,
          limit: RECIPIENTS_PAGE_SIZE,
          offset,
        });
        if (isStale()) return;

        const list = normalizeEmailCampaignRecipients(res);
        setRecipients((prev) => (append ? [...prev, ...list] : list));
        setHasMoreRecipients(list.length >= RECIPIENTS_PAGE_SIZE);
        setRecipientsOffset(offset);
      } catch (err) {
        console.error('Email campaign recipients error:', err);
        if (!isStale() && !append) setRecipients([]);
      } finally {
        if (!isStale()) {
          if (showLoader && !append) setRecipientsLoading(false);
          if (append) setLoadingMoreRecipients(false);
        }
      }
    },
    [campaignId],
  );

  const loadPageData = useCallback(
    async ({ resetUi = false, showPageLoader = false, showRecipientsLoader = true } = {}) => {
      if (!campaignId) {
        setCampaign(null);
        setStats(EMPTY_STATS());
        setRecipients([]);
        setLoading(false);
        setRecipientsLoading(false);
        return;
      }

      const gen = ++requestGenRef.current;
      const isStale = () => gen !== requestGenRef.current;

      if (showPageLoader) setLoading(true);
      // Clear abandoned in-flight recipient loaders from a previous request generation.
      setRecipientsLoading(Boolean(showRecipientsLoader));
      setLoadingMoreRecipients(false);

      if (resetUi) {
        setError('');
        setCampaign(null);
        setStats(EMPTY_STATS());
        setRecipients([]);
        setHasMoreRecipients(false);
        setRecipientsOffset(0);
        setKpiFilter('all');
        setSearchQuery('');
        setActiveTab('recipients');
      }

      try {
        const [campaignRes, statsRes] = await Promise.allSettled([
          fetchCampaignRecord(campaignId),
          fetchCampaignStatsRecord(campaignId),
        ]);
        if (isStale()) return;

        const campaignOk = campaignRes.status === 'fulfilled' && campaignRes.value;
        const statsOk = statsRes.status === 'fulfilled';
        const statsValue = statsOk ? statsRes.value : EMPTY_STATS();
        const statsHasIdentity = statsOk && hasEmailCampaignStatsIdentity(statsValue);

        setCampaign(campaignOk ? campaignRes.value : null);
        setStats(statsValue);

        if (!campaignOk && !statsHasIdentity) {
          const message =
            (campaignRes.status === 'rejected' && campaignRes.reason?.message) ||
            (statsRes.status === 'rejected' && statsRes.reason?.message) ||
            'Failed to load campaign details';
          setError(message);
          setRecipients([]);
          setRecipientsLoading(false);
          return;
        }

        if (!campaignOk) {
          setError(
            (campaignRes.status === 'rejected' && campaignRes.reason?.message) ||
              'Campaign details partially unavailable',
          );
        } else if (!statsOk) {
          setError(
            (statsRes.status === 'rejected' && statsRes.reason?.message) ||
              'Campaign stats unavailable',
          );
        } else {
          setError('');
        }

        await loadRecipientsPage({
          offset: 0,
          append: false,
          showLoader: showRecipientsLoader,
          requestGen: gen,
        });
      } finally {
        if (!isStale() && showPageLoader) setLoading(false);
      }
    },
    [campaignId, loadRecipientsPage],
  );

  useEffect(() => {
    let cancelled = false;
    // Defer so the initial setState is not synchronous inside the effect body.
    const timer = window.setTimeout(() => {
      if (!cancelled) {
        loadPageData({ resetUi: true, showPageLoader: true, showRecipientsLoader: true });
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      requestGenRef.current += 1;
    };
  }, [loadPageData]);

  const handleRefresh = async () => {
    if (refreshing || !campaignId) return;
    setRefreshing(true);
    try {
      await loadPageData({
        resetUi: false,
        showPageLoader: false,
        showRecipientsLoader: false,
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMoreRecipients = () => {
    if (!hasMoreRecipients || loadingMoreRecipients || recipientsLoading) return;
    loadRecipientsPage({
      offset: recipientsOffset + RECIPIENTS_PAGE_SIZE,
      append: true,
      showLoader: false,
    });
  };

  const handleMetricFilter = (kpi) => {
    setKpiFilter((prev) => {
      if (kpi === 'all') return 'all';
      return prev === kpi ? 'all' : kpi;
    });
    setActiveTab('recipients');
    requestAnimationFrame(() => {
      recipientsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const displayCampaign = useMemo(() => {
    if (campaign && getEmailCampaignId(campaign)) {
      return {
        ...campaign,
        campaignName: campaign.campaignName || stats.campaignName || 'Untitled',
        status: campaign.status || stats.status || 'Unknown',
        recipientCount: campaign.recipientCount ?? stats.totalRecipients,
      };
    }
    if (hasEmailCampaignStatsIdentity(stats)) {
      return {
        campaignId: stats.campaignId ?? campaignId,
        campaignName: stats.campaignName || 'Untitled',
        status: stats.status || 'Unknown',
        recipientCount: stats.totalRecipients,
        templateId: null,
        scheduleType: null,
        scheduledAt: null,
        createdAt: null,
        completedAt: null,
      };
    }
    return null;
  }, [campaign, stats, campaignId]);

  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipients.filter((row) => {
      if (!matchesKpi(row.status, kpiFilter)) return false;
      if (!q) return true;
      const email = String(row.email || '').toLowerCase();
      const name = String(row.name || '').toLowerCase();
      const status = String(row.status || '').toLowerCase();
      return email.includes(q) || name.includes(q) || status.includes(q);
    });
  }, [recipients, searchQuery, kpiFilter]);

  const statusLower = String(displayCampaign?.status || '').toLowerCase();
  const canCancel = !['completed', 'cancelled', 'canceled', 'failed', 'deleted', 'sent'].includes(
    statusLower,
  );

  const openConfirm = (type) => {
    if (!displayCampaign) return;
    setConfirmAction({ type, campaign: displayCampaign });
  };

  const closeConfirm = () => {
    if (!confirmSubmitting) setConfirmAction(null);
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    const id = getEmailCampaignId(confirmAction.campaign) || campaignId;
    if (!id) return;

    setConfirmSubmitting(true);
    try {
      if (confirmAction.type === 'cancel') {
        await cancelEmailCampaign(id);
      } else {
        await deleteEmailCampaign(id);
      }
      setConfirmAction(null);
      if (confirmAction.type === 'delete') {
        navigate('/dashboard/email/campaigns');
        return;
      }
      await handleRefresh();
    } catch (err) {
      alert(
        err?.message ||
          (confirmAction.type === 'cancel'
            ? ct('cancelError', 'Failed to cancel campaign')
            : ct('deleteError', 'Failed to delete campaign')),
      );
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const goBack = () => navigate('/dashboard/email/campaigns');

  if (loading) {
    return <SpinnerPage label={ct('loading', 'Loading campaign…')} />;
  }

  if (!displayCampaign) {
    return (
      <PageWrapper
        title={ct('notFound', 'Campaign not found')}
        subtitle={ct('notFoundSubtitle', 'This email campaign could not be loaded')}
        icon={Mail}
      >
        <SubPageWrapper>
          <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
            <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-4 sm:px-5">
              <BackToCampaignsButton
                onClick={goBack}
                label={ct('backToCampaigns', 'Back to campaigns')}
              />
            </div>
            <div className="flex flex-col items-center justify-center py-24">
              <p className="text-[14px] font-semibold text-[#111b21]">
                {ct('notFound', 'Campaign not found')}
              </p>
              <p className="mt-1 text-[12px] text-[#667781]">
                {error || ct('notFoundSubtitle', 'This email campaign could not be loaded')}
              </p>
            </div>
          </div>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  const statusStyle = getStatusStyle(displayCampaign.status);
  const StatusHeroIcon = statusStyle.Icon;
  const totalForPct = stats.sentCount || stats.totalRecipients || 0;
  const recipientTotal = Number(
    displayCampaign.recipientCount ?? stats.totalRecipients ?? recipients.length ?? 0,
  );

  const filterChips = [
    { key: 'all', label: ct('filterAll', 'All'), count: recipients.length },
    { key: 'sent', label: ct('metricSent', 'Sent'), count: stats.sentCount },
    { key: 'failed', label: ct('metricFailed', 'Failed'), count: stats.failedCount },
    { key: 'opened', label: ct('metricOpened', 'Opened'), count: stats.openedCount },
    { key: 'clicked', label: ct('metricClicked', 'Clicked'), count: stats.clickedCount },
  ];

  return (
    <>
      <PageWrapper
        title={displayCampaign.campaignName}
        subtitle={`${ct('subtitle', 'Email campaign tracking')} · ${formatDate(
          displayCampaign.scheduledAt || displayCampaign.createdAt,
          dateLocale,
        )}`}
        icon={Mail}
        contentClass="min-h-0"
        headerRight={
          <div className="flex items-center gap-1.5">
            {canCancel && (
              <ActionBtn
                onClick={() => openConfirm('cancel')}
                title={ct('cancelCampaign', 'Cancel campaign')}
              >
                <Ban size={16} />
              </ActionBtn>
            )}
            <ActionBtn
              onClick={() => openConfirm('delete')}
              title={ct('deleteCampaign', 'Delete campaign')}
            >
              <Trash2 size={16} />
            </ActionBtn>
            <ActionBtn
              onClick={handleRefresh}
              title={ct('refresh', 'Refresh')}
              disabled={refreshing}
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </ActionBtn>
          </div>
        }
      >
        <SubPageWrapper innerClassName="space-y-4">
          {error ? (
            <p className="rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              {error}
            </p>
          ) : null}

          <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
            <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="mb-3 flex items-center gap-2 sm:gap-3">
                <BackToCampaignsButton
                  onClick={goBack}
                  label={ct('backToCampaigns', 'Back to campaigns')}
                />
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:py-1 sm:text-[11px] ${statusStyle.border} ${statusStyle.bg} ${statusStyle.text}`}
                  >
                    <StatusHeroIcon size={12} className="shrink-0" />
                    {displayCampaign.status}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f2f5] px-2 py-0.5 text-[10px] font-semibold text-[#667781] sm:px-2.5 sm:py-1 sm:text-[11px]">
                    <Mail size={11} className="shrink-0" />
                    {ct('channelEmail', 'Email')}
                  </span>
                </div>
              </div>
              <div className="min-w-0">
                <h2 className="text-[18px] font-bold leading-tight text-[#111b21] sm:text-[22px]">
                  {displayCampaign.campaignName}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#667781] sm:text-[12px]">
                  <span>{ct('trackingLabel', 'Campaign tracking')}</span>
                  <span className="text-[#d1d7db]">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} className="shrink-0" />
                    {formatDate(
                      displayCampaign.scheduledAt || displayCampaign.createdAt,
                      dateLocale,
                    )}
                  </span>
                  {displayCampaign.templateId != null && displayCampaign.templateId !== '' ? (
                    <>
                      <span className="text-[#d1d7db]">·</span>
                      <span className="truncate">
                        {ct('template', 'Template')}: {displayCampaign.templateId}
                      </span>
                    </>
                  ) : null}
                  <span className="text-[#d1d7db]">·</span>
                  <span className="truncate">
                    {ct('campaignId', 'ID')}: {campaignId}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
              <MetricCard
                icon={Users}
                label={ct('metricRecipients', 'Recipients')}
                value={stats.totalRecipients.toLocaleString()}
                pct={ct('metricTotalSuffix', 'Total')}
                accent="brand"
                active={kpiFilter === 'all'}
                onClick={() => handleMetricFilter('all')}
              />
              <MetricCard
                icon={Send}
                label={ct('metricSent', 'Sent')}
                value={stats.sentCount.toLocaleString()}
                pct={pctLabel(stats.sentCount, stats.totalRecipients)}
                accent="blue"
                active={kpiFilter === 'sent'}
                onClick={() => handleMetricFilter('sent')}
              />
              <MetricCard
                icon={AlertTriangle}
                label={ct('metricFailed', 'Failed')}
                value={stats.failedCount.toLocaleString()}
                pct={pctLabel(stats.failedCount, stats.totalRecipients)}
                accent="danger"
                active={kpiFilter === 'failed'}
                onClick={() => handleMetricFilter('failed')}
              />
              <MetricCard
                icon={Eye}
                label={ct('metricOpened', 'Opened')}
                value={stats.openedCount.toLocaleString()}
                pct={`${formatRate(stats.openRate)} ${ct('openRate', 'open rate')}`}
                accent="sky"
                active={kpiFilter === 'opened'}
                onClick={() => handleMetricFilter('opened')}
              />
              <MetricCard
                icon={MousePointerClick}
                label={ct('metricClicked', 'Clicked')}
                value={stats.clickedCount.toLocaleString()}
                pct={`${formatRate(stats.clickRate)} ${ct('clickRate', 'click rate')}`}
                accent="violet"
                active={kpiFilter === 'clicked'}
                onClick={() => handleMetricFilter('clicked')}
              />
              <MetricCard
                icon={CheckCircle2}
                label={ct('metricOpenRate', 'Open rate')}
                value={formatRate(stats.openRate)}
                pct={`${pctLabel(stats.openedCount, totalForPct)} ${ct('ofSent', 'of sent')}`}
                accent="emerald"
              />
            </div>
          </div>

          <div
            ref={recipientsSectionRef}
            className="rounded-2xl border border-[#e9edef] bg-white shadow-sm"
          >
            <div className="overflow-hidden rounded-t-2xl border-b border-[#f0f2f5] bg-gradient-to-b from-[#f8fafc] to-white px-3 py-2.5 sm:px-4">
              <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#f0f2f5]/80 p-1 custom-scrollbar">
                {TABS.map((tab) => {
                  const TabIcon = tab.icon;
                  const count = tab.id === 'recipients' ? recipients.length : null;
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
                      <span>
                        {ct(tab.labelKey, tab.fallback)}
                      </span>
                      {tab.showCount && count != null && count > 0 ? (
                        <span
                          className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
                            isActive
                              ? 'bg-[#dbeafe] text-[#1e40af]'
                              : 'bg-[#e9edef] text-[#667781]'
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
                {activeTab === 'recipients' && (
                  <MotionDiv
                    key="recipients"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                  >
                    {recipientsLoading ? (
                      <div className="flex justify-center py-20">
                        <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
                      </div>
                    ) : (
                      <div className="-mx-4 -mb-4 overflow-hidden rounded-b-2xl bg-white sm:-mx-5 sm:-mb-5">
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
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={ct(
                                  'searchPlaceholder',
                                  'Search by name, email, or status',
                                )}
                                className="h-10 w-full min-w-0 rounded-lg border border-[#e9edef] bg-white py-0 pl-9 pr-3 text-[12px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe]/60 sm:text-[13px]"
                              />
                            </label>
                          </div>

                          <div className="mt-2.5 border-t border-[#f0f2f5] pt-2.5">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                              <div className="flex shrink-0 items-center gap-2">
                                <Filter
                                  size={14}
                                  className="shrink-0 text-[#1e40af]"
                                  strokeWidth={2.25}
                                  aria-hidden
                                />
                                <p className="whitespace-nowrap text-[11px] font-semibold text-[#111b21] sm:text-[12px]">
                                  {ct('filterByStatus', 'Filter by status')}
                                </p>
                              </div>
                              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                                {filterChips.map((chip) => {
                                  const isActive = kpiFilter === chip.key;
                                  return (
                                    <button
                                      key={chip.key}
                                      type="button"
                                      onClick={() =>
                                        setKpiFilter(
                                          isActive && chip.key !== 'all' ? 'all' : chip.key,
                                        )
                                      }
                                      aria-pressed={isActive}
                                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                                        isActive
                                          ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                                          : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#bfdbfe] hover:text-[#111b21]'
                                      }`}
                                    >
                                      <span>{chip.label}</span>
                                      <span
                                        className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
                                          isActive
                                            ? 'bg-[#dbeafe] text-[#1e40af]'
                                            : 'bg-[#f0f2f5] text-[#667781]'
                                        }`}
                                      >
                                        {Number(chip.count || 0).toLocaleString()}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              {kpiFilter !== 'all' ? (
                                <button
                                  type="button"
                                  onClick={() => setKpiFilter('all')}
                                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#e9edef] bg-white px-2.5 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff]"
                                >
                                  <RotateCcw size={11} strokeWidth={2.25} />
                                  {ct('resetFilters', 'Reset')}
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[640px] text-left">
                            <thead>
                              <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                                <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                                  {ct('colRecipient', 'Recipient')}
                                </th>
                                <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                                  {ct('colEmail', 'Email')}
                                </th>
                                <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">
                                  {ct('colStatus', 'Status')}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0f2f5]">
                              {filteredRecipients.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={3}
                                    className="px-4 py-12 text-center text-[13px] text-[#667781]"
                                  >
                                    {ct('noRecipients', 'No recipients returned')}
                                  </td>
                                </tr>
                              ) : (
                                filteredRecipients.map((row, idx) => {
                                  const name =
                                    row.name ||
                                    String(row.email || '').split('@')[0] ||
                                    ct('unknownRecipient', 'Unknown');
                                  return (
                                    <tr
                                      key={row.id ?? `${row.email}-${idx}`}
                                      className="transition-colors hover:bg-[#f8fafc]"
                                    >
                                      <td className="px-4 py-3">
                                        <div className="flex items-center gap-2.5">
                                          <Avatar name={name} size="sm" />
                                          <p className="truncate text-[13px] font-semibold text-[#111b21]">
                                            {name}
                                          </p>
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 text-[12px] font-medium text-[#3b4a54]">
                                        {row.email || '—'}
                                      </td>
                                      <td className="px-4 py-3">
                                        <StatusPill status={row.status || '—'} />
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {hasMoreRecipients ? (
                          <div className="flex justify-center border-t border-[#f0f2f5] py-3">
                            <button
                              type="button"
                              onClick={handleLoadMoreRecipients}
                              disabled={loadingMoreRecipients}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#e9edef] bg-white px-4 py-2 text-[12px] font-semibold text-[#1e40af] hover:bg-[#f8fafc] disabled:opacity-50"
                            >
                              {loadingMoreRecipients ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : null}
                              {ct('loadMore', 'Load more')}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </MotionDiv>
                )}

                {activeTab === 'template' && (
                  <MotionDiv
                    key="template"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <EmailCampaignTemplatePreviewPanel
                      key={String(displayCampaign.templateId ?? 'no-template')}
                      templateId={displayCampaign.templateId}
                      campaignVariables={
                        displayCampaign.variables ||
                        displayCampaign.VARIABLES ||
                        campaign?.variables ||
                        null
                      }
                      ct={ct}
                      previewEmptyLabel={t('email.previewEmptySubject', 'No subject')}
                    />
                  </MotionDiv>
                )}

                {activeTab === 'configuration' && (
                  <MotionDiv
                    key="configuration"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pt-4"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('status', 'Status')}
                        </p>
                        <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
                          {displayCampaign.status || '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('template', 'Template ID')}
                        </p>
                        <p className="mt-1 truncate text-[13px] font-semibold text-[#111b21]">
                          {displayCampaign.templateId ?? '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('scheduleType', 'Schedule type')}
                        </p>
                        <p className="mt-1 text-[13px] font-semibold capitalize text-[#111b21]">
                          {displayCampaign.scheduleType || 'instant'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('scheduled', 'Scheduled')}
                        </p>
                        <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
                          {formatDateTime(
                            displayCampaign.scheduledAt || displayCampaign.createdAt,
                            dateLocale,
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('metricRecipients', 'Recipients')}
                        </p>
                        <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
                          {recipientTotal.toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-4">
                        <p className="text-[10px] font-medium text-[#8696a0]">
                          {ct('completedAt', 'Completed')}
                        </p>
                        <p className="mt-1 text-[13px] font-semibold text-[#111b21]">
                          {formatDateTime(displayCampaign.completedAt, dateLocale)}
                        </p>
                      </div>
                    </div>
                  </MotionDiv>
                )}
              </AnimatePresence>
            </div>
          </div>
        </SubPageWrapper>
      </PageWrapper>

      <EmailCampaignConfirmModal
        type={confirmAction?.type}
        campaign={confirmAction?.campaign}
        isOpen={Boolean(confirmAction)}
        onClose={closeConfirm}
        onConfirm={executeConfirm}
        isSubmitting={confirmSubmitting}
      />
    </>
  );
}
