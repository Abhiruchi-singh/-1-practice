import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import PageWrapper from '../Layout/PageWrapper';
import { StatCard, SectionHeader, Avatar, SpinnerPage, Card } from '../ui';
import {
  CalendarDays, Users, Star, BarChart2,
  Megaphone, Wallet, TrendingUp, Crown,
  Receipt, CreditCard, TrendingDown,
  ArrowRight,
} from 'lucide-react';
import { FaWhatsapp, FaInstagram, FaEnvelope, FaCommentSms, FaCalendarCheck } from 'react-icons/fa6';
import { fetchPhoneNumbers } from '../Marketing/AdvancedAnalytics/services/campaignAnalyticsApi.js';
import { useNavigate } from 'react-router-dom';
import bookingService   from '../../services/bookingService';
import reviewService    from '../../services/reviewService';
import contentService   from '../../services/contentService';
import marketingService from '../../services/marketingService';
import { useLanguage } from '../../i18n';
import { getAuthItem, isAdminUser } from '../../utils/authSessionStorage.js';
import useBusinessProfileGate from '../../hooks/useBusinessProfileGate.js';
import MetaOnboardingPromoBanner from '../MetaOnboarding/MetaOnboardingPromoBanner.jsx';
import BusinessProfileIncompleteBanner from '../BusinessProfile/BusinessProfileIncompleteBanner.jsx';
import DashboardDateRangeToolbar, {
  DEFAULT_FILTER_MODE,
  buildTopClientsParams,
  getDateRangeForFilterMode,
  getDefaultDashboardDateRange,
} from './DashboardDateRangeToolbar.jsx';
import DashboardViewSwitcher from './DashboardViewSwitcher';
import { useTenantDefaults } from '../../stores/tenantDefaultsStore.js';
import { formatBookingPrice } from '../Booking/bookingLocale';
import { useBookingAnalytics } from './hooks/useBookingAnalytics.js';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

const formatRevenueKpiValue = (amount, currencyCode, lang) => {
  const symbol = formatBookingPrice(0, currencyCode, lang)
    .replace(/[\d.,\s\u00a0]/g, '')
    .trim() || String(currencyCode || 'INR').toUpperCase();
  return `${symbol}${(amount / 1000).toFixed(1)}k`;
};

/** Full currency amount (e.g. ₹15,754.44) for revenue cards. */
const formatRevenueValue = (amount, currencyCode, lang) =>
  formatBookingPrice(amount, currencyCode, lang);

/** Compact currency for stat tiles — k/L for large INR amounts. */
const formatRevenueCompact = (amount, currencyCode, lang) => {
  if (!Number.isFinite(amount) || amount === 0) return formatBookingPrice(0, currencyCode, lang);
  const abs = Math.abs(amount);
  if (abs >= 100000) return `${(amount / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${(amount / 1000).toFixed(1)}k`;
  return String(Math.round(amount));
};

const rateTrendVariant = (rate) => {
  if (rate >= 90) return 'up';
  if (rate >= 70) return 'neutral';
  return 'down';
};

const toISODateLocal = (d) => {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
};

const normalizeBookingDate = (value) => {
  if (!value) return '';
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return toISODateLocal(d);
};

const filterBookingsByRange = (bookings, from, to) =>
  bookings.filter((b) => {
    const d = normalizeBookingDate(b.scheduled_date || b.booking_date);
    return d && d >= from && d <= to;
  });

/* ─── Shimmer skeleton ──────────────────────────────────────────────────────── */
const SHIMMER_CSS = `
@keyframes sk-shimmer {
  0%   { background-position:  200% center; }
  100% { background-position: -200% center; }
}
.sk-cell {
  background: linear-gradient(90deg,#f1f5f9 25%,#dae8e3 50%,#f1f5f9 75%);
  background-size: 200% 100%;
  animation: sk-shimmer 1.6s ease-in-out infinite;
  border-radius: 8px;
}`;

const Sk = ({ w = 'w-full', h = 'h-3', extra = '' }) => (
  <div className={`sk-cell ${w} ${h} ${extra}`} />
);

const SkKPIRow = ({ count = 6 }) => (
  <div className={`grid shrink-0 grid-cols-2 gap-2.5 md:grid-cols-3 ${count === 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
    {Array(count).fill(0).map((_, i) => (
      <div key={i} className="bg-white rounded-2xl border border-[#e9edef] p-4 flex flex-col justify-between" style={{ minHeight: 96 }}>
        <div className="flex items-start justify-between">
          <Sk w="w-10" h="h-10" extra="!rounded-xl" />
          <Sk w="w-10" h="h-4" extra="!rounded-full" />
        </div>
        <div className="space-y-1.5 mt-3">
          <Sk w="w-16" h="h-6" />
          <Sk w="w-12" h="h-2.5" />
        </div>
      </div>
    ))}
  </div>
);

const SkPanel = () => (
  <div className="bg-white rounded-2xl border border-[#e9edef] p-4 flex flex-col min-h-[280px]">
    <div className="space-y-1.5 mb-4 shrink-0">
      <Sk w="w-32" h="h-3.5" />
      <Sk w="w-44" h="h-2.5" />
    </div>
    <div className="flex-1 flex items-center justify-center">
      <Sk w="w-44" h="h-44" extra="!rounded-full" />
    </div>
  </div>
);

const SkList = () => (
  <div className="bg-white rounded-2xl border border-[#e9edef] p-4 flex flex-col min-h-[280px]">
    <div className="flex items-center justify-between mb-4 shrink-0">
      <Sk w="w-32" h="h-3.5" />
      <Sk w="w-14" h="h-3" />
    </div>
    <div className="space-y-2">
      {Array(5).fill(0).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <Sk w="w-9" h="h-9" extra="!rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Sk w="w-3/4" h="h-2.5" />
            <Sk w="w-1/2" h="h-2" />
          </div>
          <Sk w="w-12" h="h-4" extra="!rounded-full shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

const SkeletonDashboard = ({ kpiCount = 6 }) => (
  <div className="flex flex-col gap-4 overflow-y-auto p-4 sm:p-5 bg-[#f4f5f7]">
    <SkKPIRow count={kpiCount} />
    {/* Marketing skeleton */}
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {Array(3).fill(0).map((_, i) => (
        <div key={i} className="rounded-2xl border border-[#e5e7eb] bg-white p-4 space-y-3">
          <div className="flex items-center gap-3 pb-3 border-b border-[#f3f4f6]">
            <Sk w="w-10" h="h-10" extra="!rounded-xl" />
            <div className="space-y-1.5 flex-1">
              <Sk w="w-20" h="h-3" />
              <Sk w="w-14" h="h-2" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {Array(6).fill(0).map((_, j) => (
              <div key={j} className="space-y-1.5">
                <Sk w="w-8" h="h-4" />
                <Sk w="w-10" h="h-2" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
    {/* Two-column rows */}
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <SkPanel /><SkPanel />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <SkList /><SkList />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <SkList /><SkList />
    </div>
  </div>
);

/* ─── Stars ─────────────────────────────────────────────────────────────────── */
const Stars = ({ rating = 0, size = 10 }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map(s => (
      <Star key={s} size={size}
        fill={s <= Math.round(rating) ? '#f59e0b' : 'transparent'}
        className={s <= Math.round(rating) ? 'text-amber-400' : 'text-[#e9edef]'} />
    ))}
  </div>
);

/* ─── Status badge ──────────────────────────────────────────────────────────── */
const StatusDot = ({ booking }) => {
  const { t } = useLanguage();
  const isComplete   = booking.is_completed === 'completed';
  const isIncomplete = booking.paid_status === null && !booking.donation;
  const [bg, fg, labelKey] = isComplete
    ? ['#dbeafe', '#1d4ed8', 'analytics.done']
    : isIncomplete
    ? ['#fdecea', '#e53935', 'analytics.pendingStat']
    : ['#e8f4fb', '#1565c0', 'analytics.active'];
  return (
    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none"
      style={{ background: bg, color: fg }}>
      {t(labelKey)}
    </span>
  );
};

/* ─── Recharts tooltip ──────────────────────────────────────────────────────── */
const ChartTip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111b21] text-white px-3 py-2 rounded-xl text-[11px] font-medium shadow-2xl border border-white/10">
      <span className="text-[#8696a0] mr-1">{payload[0].name}:</span>
      {payload[0].value}
    </div>
  );
};

/* ─── Top Clients: normalize API rows ─ */
const mapTopClient = (row) => {
  const title = String(row?.name || '').trim() || `User #${row?.user_id ?? 'N/A'}`;
  const subtitleParts = [row?.mobile_no, row?.email].filter(Boolean);
  const breakdown = row?.breakdown && typeof row.breakdown === 'object'
    ? Object.entries(row.breakdown)
        .filter(([, value]) => Number(value) > 0)
        .sort((a, b) => Number(b[1]) - Number(a[1]))
    : [];
  return {
    id: row?.user_id,
    rank: Number(row?.rank) || 0,
    avatarName: title,
    title,
    subtitle: subtitleParts.join(' • '),
    totalBookings: Number(row?.total_bookings) || 0,
    breakdown,
  };
};

const formatBreakdownLabel = (key) =>
  String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());

const REVENUE_KPI_KEY = 'analytics.kpiRevenue';

/* ─── WhatsApp Number Health quality label mapping ─── */
const QUALITY_LABELS = { GREEN: 'High', YELLOW: 'Medium', RED: 'Low', UNKNOWN: 'Banned' };
const getQualityLabel = (q) => QUALITY_LABELS[q] || 'Banned';

/* ─── KPI config — icons/paths/accents without labels (labels computed via t()) */
const KPI_CONFIG = [
  { icon: Wallet,       labelKey: REVENUE_KPI_KEY,          accent: 'brand',  path: '/dashboard/booking', adminOnly: true },
  { icon: CalendarDays, labelKey: 'analytics.kpiBookings',  accent: 'blue',   path: '/dashboard/booking' },
  { icon: Users,        labelKey: 'analytics.kpiCustomers', accent: 'teal',   path: '/dashboard/client-chat' },
  { icon: Star,         labelKey: 'analytics.kpiReviews',   accent: 'amber',  path: '/dashboard/reviews' },
  { icon: Megaphone,    labelKey: 'analytics.kpiCampaigns', trendKey: 'analytics.kpiTrendActive', trendVariant: 'active', accent: 'sky', path: '/dashboard/campaign/list' },
];

/* ═══════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════════════════════════════════════════ */
const MiniDashboard = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const tenantDefaults = useTenantDefaults();
  const { isChecking, isMissing, isReady, handleProfileComplete } = useBusinessProfileGate();
  const showRevenue = isAdminUser();
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState(null);
  const [filterMode, setFilterMode] = useState(DEFAULT_FILTER_MODE);
  const [customRange, setCustomRange] = useState(getDefaultDashboardDateRange);
  const [phoneData, setPhoneData] = useState(null);
  const [phoneLoading, setPhoneLoading] = useState(true);

  // Server-aggregated booking analytics + marketing channel overview.
  // Falls back gracefully to the legacy client-computed values below.
  const analyticsRange = filterMode === 'custom'
    ? customRange
    : getDateRangeForFilterMode(filterMode);
  const { bookingOverview, channels: marketingChannels, loading: analyticsLoading, error: analyticsError } =
    useBookingAnalytics({
      fromDate: analyticsRange.from,
      toDate: analyticsRange.to,
      currencyCode: tenantDefaults.currencyCode,
    });

  // Fetch WhatsApp phone number quality rating (once on mount).
  useEffect(() => {
    let cancelled = false;
    setPhoneLoading(true);
    fetchPhoneNumbers()
      .then((data) => { if (!cancelled) setPhoneData(data.response || null); })
      .catch(() => { if (!cancelled) setPhoneData(null); })
      .finally(() => { if (!cancelled) setPhoneLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const visibleKpis = KPI_CONFIG.filter((k) => showRevenue || !k.adminOnly);

  const presetLabels = useMemo(() => ({
    today: t('analytics.datePresetToday'),
    weekly: t('analytics.datePresetWeekly'),
    monthly: t('analytics.datePresetMonthly'),
    custom: t('analytics.datePresetCustom'),
  }), [t]);

  const handleFilterModeChange = useCallback((mode) => {
    setFilterMode(mode);
  }, []);

  const handleCustomRangeChange = useCallback(({ from, to }) => {
    setCustomRange({ from, to });
  }, []);

  const headerToolbar = (
    <DashboardDateRangeToolbar
      filterMode={filterMode}
      onFilterModeChange={handleFilterModeChange}
      customRange={customRange}
      onCustomRangeChange={handleCustomRangeChange}
      dateLocale={dateLocale}
      presetLabels={presetLabels}
      disabled={loading}
      ariaLabel={t('analytics.dateRangePickerAria')}
      labelTabFrom={t('analytics.dateTabFrom')}
      labelTabTo={t('analytics.dateTabTo')}
      labelPrevMonth={t('analytics.prevMonth')}
      labelNextMonth={t('analytics.nextMonth')}
    />
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const business = JSON.parse(getAuthItem('business') || '{}');
        const tenantId = business.id;

        const topClientsParams = buildTopClientsParams(filterMode, customRange);
        const bookingRange = filterMode === 'custom'
          ? customRange
          : getDateRangeForFilterMode(filterMode);

        const [bookingsRes, reviewsRes, postsRes, campaignsRes, topClientsRes] =
          await Promise.all([
            bookingService.fetchAppointments(),
            reviewService.getReviews(tenantId),
            contentService.getPosts(tenantId),
            marketingService.getCampaigns().catch(() => ({ data: [] })),
            bookingService.fetchTopClients(topClientsParams).catch(() => ({ status: 1, data: {} })),
          ]);

        const allBookingsRaw = bookingsRes?.data?.bookings?.web_consultation_bookings || [];
        const allBookings = filterBookingsByRange(allBookingsRaw, bookingRange.from, bookingRange.to);
        const incomplete  = allBookings.filter(b => b.paid_status === null && !b.donation);
        const completed   = allBookings.filter(b => b.is_completed === 'completed');
        const active      = allBookings.filter(b =>
          (b.paid_status !== null || b.donation) && b.is_completed !== 'completed');
        const paid        = [...completed, ...active];
        const totalRev    = paid.reduce((s, b) => s + (parseFloat(b.price) || 0), 0);

        const reviews = (reviewsRes?.data || []).map(r => ({
          ...r,
          clientName: r.reviewer_name || t('analytics.clientFallback'),
          date: r.created_at
            ? new Date(r.created_at).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })
            : t('analytics.recentFallback'),
        }));
        const avgRating = reviews.length
          ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length : 0;
        const ratingDist = [5, 4, 3, 2, 1].map(star => ({
          star,
          count: reviews.filter(r => Math.round(r.rating) === star).length,
        }));

        let rawPosts = [];
        if (Array.isArray(postsRes)) rawPosts = Array.isArray(postsRes[0]) ? postsRes[0] : postsRes;
        else if (postsRes?.data) rawPosts = Array.isArray(postsRes.data[0]) ? postsRes.data[0] : postsRes.data;
        const posts = rawPosts.map(p => ({
          ...p,
          category: p.category?.title || p.category_name || t('analytics.generalFallback'),
        }));

        const uniqueNames = [...new Set(allBookings.map(b => b.name))];

        const customers = Array.isArray(topClientsRes?.data?.clients)
          ? topClientsRes.data.clients.map(mapTopClient).slice(0, 10)
          : [];

        const campaigns = campaignsRes?.data || [];

        setDash({
          kpiValues: [
            formatRevenueKpiValue(totalRev, tenantDefaults.currencyCode, language),
            allBookings.length,
            uniqueNames.length,
            reviews.length,
            posts.length,
            campaigns.length,
          ],
          statusData: [
            { nameKey: 'analytics.done',       value: completed.length,  color: '#1d4ed8' },
            { nameKey: 'analytics.active',     value: active.length,     color: '#53bdeb' },
            { nameKey: 'booking.statusIncomplete', value: incomplete.length, color: '#f28b82' },
          ],
          totalBookings: allBookings.length,
          completedCount: completed.length,
          bookings: allBookings.slice(0, 8),
          reviews: reviews.slice(0, 3),
          avgRating,
          ratingDist,
          customers,
          topClientsMeta: {
            totalUniqueClients: Number(topClientsRes?.data?.total_unique_clients) || customers.length,
            filterType: String(topClientsRes?.data?.filter_info?.filter_type || filterMode),
            startDate: bookingRange.from,
            endDate: bookingRange.to,
          },
        });
      } catch (e) {
        console.error('[Dashboard]', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filterMode, customRange, t, dateLocale, language, tenantDefaults.currencyCode]);

  // Derive KPI values/trends from server-aggregated booking analytics when
  // available, falling back to the legacy client-computed values in `dash`.
  const ov = bookingOverview;
  const kpiValues = dash ? [...dash.kpiValues] : visibleKpis.map(() => 0);
  const kpiTrends = visibleKpis.map((k) => (k.trendKey ? t(k.trendKey) : k.trend));
  const kpiTrendVariants = visibleKpis.map((k) => k.trendVariant);
  const kpiSubtexts = visibleKpis.map(() => null);

  if (ov) {
    visibleKpis.forEach((k, i) => {
      if (k.labelKey === REVENUE_KPI_KEY) {
        kpiValues[i] = formatRevenueKpiValue(ov.grossRevenue, tenantDefaults.currencyCode, language);
        kpiTrends[i] = null;
        kpiSubtexts[i] = null;
      } else if (k.labelKey === 'analytics.kpiBookings') {
        kpiValues[i] = ov.totalOrders;
        kpiTrends[i] = null;
        kpiSubtexts[i] = null;
      } else if (k.labelKey === 'analytics.kpiCustomers') {
        kpiValues[i] = ov.uniqueClients;
        kpiTrends[i] = null;
        kpiSubtexts[i] = null;
      }
    });
  }

  // Booking health donut — prefer server status breakdown; fall back to legacy.
  const statusData = ov
    ? ov.statusBreakdown
        .filter((s) => s.value > 0)
        .map((s) => ({ name: s.label, value: s.value, color: s.color }))
    : dash?.statusData?.filter((d) => d.value > 0).map((d) => ({ ...d, name: t(d.nameKey) })) || [];
  const donutCenterValue = ov ? ov.totalOrders : dash?.totalBookings ?? 0;

  // Payment breakdown for the Revenue & Payments card.
  const paymentData = ov
    ? ov.paymentBreakdown.filter((p) => p.value > 0)
    : [];

  return (
    <PageWrapper
      title={t('analytics.title')}
      subtitle={t('analytics.subtitle')}
      icon={BarChart2}
      headerAfterTitle={<DashboardViewSwitcher />}
      headerToolbar={headerToolbar}
    >
      <style>{SHIMMER_CSS}</style>
      {!isChecking && isMissing && (
        <BusinessProfileIncompleteBanner skipCheck onComplete={handleProfileComplete} />
      )}
      {isReady && <MetaOnboardingPromoBanner />}

      {loading ? <SkeletonDashboard kpiCount={visibleKpis.length} /> : !dash ? null : (
        <div className="flex flex-col gap-4 overflow-y-auto p-4 sm:p-5 bg-[#f4f5f7]">

          {/* ── KPI strip + WhatsApp Number Health ──────────────────────────── */}
          {(() => {
            const phone = phoneData?.phoneNumbers?.[0];
            const quality = phone?.quality_rating || 'UNKNOWN';
            const qualityLabel = getQualityLabel(quality);
            const isVerified = phone?.code_verification_status === 'VERIFIED';

            // Quality visual config
            const qStyle = quality === 'GREEN'
              ? { color: '#16a34a', bg: '#dcfce7' }
              : quality === 'YELLOW'
                ? { color: '#d97706', bg: '#fef3c7' }
                : quality === 'RED'
                  ? { color: '#dc2626', bg: '#fee2e2' }
                  : { color: '#dc2626', bg: '#fee2e2' };

            // All cards equal width: 5 KPIs + health = 6 cols (admin); 4 + health = 5 cols
            const kpiCount = visibleKpis.length;
            const gridClass = kpiCount === 5
              ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
              : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5';

            return (
              <div className={`grid shrink-0 gap-3 ${gridClass}`}>
                {visibleKpis.map((k, i) => (
                  <StatCard
                    key={k.labelKey}
                    icon={k.icon}
                    label={t(k.labelKey)}
                    value={kpiValues[i]}
                    subtext={kpiSubtexts[i]}
                    trend={kpiTrends[i]}
                    trendVariant={kpiTrendVariants[i]}
                    accent={k.accent}
                    onClick={() => navigate(k.path)}
                  />
                ))}

                {/* WhatsApp Number Health — same width as KPI cards */}
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/analytics/advanced-analytics')}
                  className="group relative flex w-full min-w-0 items-center gap-2 rounded-2xl border border-[#e9edef] bg-white px-2.5 py-2 text-left transition-all duration-200 hover:border-[#93c5fd] hover:shadow-[0_4px_12px_rgba(29,78,216,0.08)] cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#dcfce7] text-[#16a34a] transition-transform duration-200 group-hover:scale-[1.03]">
                    <FaWhatsapp size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-bold leading-tight tracking-tight text-[#111b21]">
                      {phoneLoading ? '…' : !phone ? '—' : qualityLabel}
                    </p>
                    <p className="truncate text-[10px] font-medium text-[#667781]">Number Health</p>
                    <p className="mt-0.5 truncate text-[9px] leading-snug text-[#8696a0]">
                      {phoneLoading ? 'Loading…' : !phone ? 'Not connected' : ''}
                    </p>
                  </div>
                  {!phoneLoading && phone && (
                    <span
                      className="shrink-0 self-start rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none"
                      style={{ background: qStyle.bg, color: qStyle.color }}
                    >
                      {qualityLabel}
                    </span>
                  )}
                </button>
              </div>
            );
          })()}

          {/* ── Overview Columns: WhatsApp, Email, SMS, Booking ─────────────── */}
          {(() => {
            // Helper: find a marketing channel by key
            const findCh = (key) => marketingChannels.find((c) => c.channelKey === key) || {
              channelKey: key,
              channel: key === 'whatsapp' ? 'WhatsApp' : key === 'sms' ? 'SMS' : 'Email',
              totalCampaigns: 0,
              audienceSize: 0,
              sent: 0,
              delivered: 0,
              read: 0,
              responded: 0,
              failed: 0,
            };

            const wa = findCh('whatsapp');
            const em = findCh('email');
            const sm = findCh('sms');

            // Funnel stages for marketing donuts — consistent colors across channels
            const funnelSegments = (ch) => [
              { name: t('analytics.sentLabel'),      value: ch.sent,      color: '#3b82f6' },
              { name: t('analytics.deliveredLabel'), value: ch.delivered, color: '#16a34a' },
              { name: t('analytics.readLabel'),      value: ch.read,      color: '#7c3aed' },
              { name: t('analytics.respondedLabel'), value: ch.responded, color: '#0891b2' },
              { name: t('analytics.failedLabel'),    value: ch.failed,    color: '#ef4444' },
            ];

            // Booking status segments
            const bookingSegments = ov
              ? ov.statusBreakdown.filter((s) => s.value > 0).map((s) => ({ name: s.label, value: s.value, color: s.color }))
              : [];

            // Column config — each with proper module route + dynamic CTA label
            const columns = [
              {
                key: 'whatsapp',
                name: 'WhatsApp',
                icon: FaWhatsapp,
                accent: '#25D366',
                data: wa,
                metrics: [
                  { label: t('analytics.audienceLabel'), value: wa.audienceSize },
                  { label: t('analytics.sentLabel'), value: wa.sent },
                  { label: t('analytics.deliveredLabel'), value: wa.delivered },
                  { label: t('analytics.readLabel'), value: wa.read },
                  { label: t('analytics.respondedLabel'), value: wa.responded },
                  { label: t('analytics.failedLabel'), value: wa.failed, isFail: true },
                ],
                donut: funnelSegments(wa).filter((s) => s.value > 0),
                centerValue: wa.sent,
                centerLabel: t('analytics.sentLabel'),
                seeMorePath: '/dashboard/campaign/list',
                ctaLabel: 'View campaigns',
                comingSoon: false,
              },
              {
                key: 'email',
                name: 'Email',
                icon: FaEnvelope,
                accent: '#7c3aed',
                data: em,
                metrics: [
                  { label: t('analytics.audienceLabel'), value: em.audienceSize },
                  { label: t('analytics.sentLabel'), value: em.sent },
                  { label: t('analytics.deliveredLabel'), value: em.delivered },
                  { label: t('analytics.readLabel'), value: em.read },
                  { label: t('analytics.respondedLabel'), value: em.responded },
                  { label: t('analytics.failedLabel'), value: em.failed, isFail: true },
                ],
                donut: funnelSegments(em).filter((s) => s.value > 0),
                centerValue: em.sent,
                centerLabel: t('analytics.sentLabel'),
                seeMorePath: '/dashboard/email/send',
                ctaLabel: 'View campaigns',
                comingSoon: false,
              },
              {
                key: 'sms',
                name: 'SMS',
                icon: FaCommentSms,
                accent: '#0369a1',
                data: sm,
                metrics: [
                  { label: t('analytics.audienceLabel'), value: sm.audienceSize },
                  { label: t('analytics.sentLabel'), value: sm.sent },
                  { label: t('analytics.deliveredLabel'), value: sm.delivered },
                  { label: t('analytics.readLabel'), value: sm.read },
                  { label: t('analytics.respondedLabel'), value: sm.responded },
                  { label: t('analytics.failedLabel'), value: sm.failed, isFail: true },
                ],
                donut: funnelSegments(sm).filter((s) => s.value > 0),
                centerValue: sm.sent,
                centerLabel: t('analytics.sentLabel'),
                seeMorePath: '/dashboard/sms/campaigns/create',
                ctaLabel: 'Start now!',
                comingSoon: false,
              },
              {
                key: 'instagram',
                name: 'Instagram',
                icon: FaInstagram,
                accent: '#E1306C',
                data: null,
                metrics: [],
                donut: [],
                centerValue: 0,
                centerLabel: '',
                seeMorePath: '/dashboard/ctwa/campaigns/create',
                ctaLabel: 'Take a look',
                comingSoon: true,
              },
              {
                key: 'booking',
                name: t('analytics.kpiBookings'),
                icon: FaCalendarCheck,
                accent: '#1d4ed8',
                data: ov,
                metrics: ov ? [
                  { label: t('analytics.kpiBookings'), value: ov.totalOrders },
                  { label: t('analytics.kpiCustomers'), value: ov.uniqueClients },
                  { label: t('analytics.statusCompleted'), value: ov.statusBreakdown.find((s) => s.key === 'orders_completed')?.value || 0 },
                  { label: t('analytics.statusInProgress'), value: ov.statusBreakdown.find((s) => s.key === 'orders_in_progress')?.value || 0 },
                  { label: t('analytics.statusCancelled'), value: ov.statusBreakdown.find((s) => s.key === 'orders_cancelled')?.value || 0, isFail: true },
                  { label: t('analytics.payPaid'), value: ov.paymentBreakdown.find((p) => p.key === 'orders_paid')?.value || 0 },
                ] : [],
                donut: bookingSegments,
                centerValue: ov ? ov.totalOrders : 0,
                centerLabel: t('analytics.sessionsLabel'),
                seeMorePath: '/dashboard/booking',
                ctaLabel: 'View bookings',
                comingSoon: false,
              },
            ];

            return (
              <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
                {columns.map((col) => {
                  const Icon = col.icon;
                  const donutTotal = col.donut.reduce((s, d) => s + d.value, 0);
                  const hasData = !col.comingSoon && donutTotal > 0;
                  const hasMetrics = !col.comingSoon && col.metrics.length > 0 && col.metrics.some((m) => m.value > 0);
                  const subtitle = col.comingSoon
                    ? 'Coming soon'
                    : col.key === 'booking'
                      ? (ov ? `${ov.totalOrders} ${t('analytics.kpiBookings')}` : t('analytics.noBookingData'))
                      : `${col.data.totalCampaigns} ${t('analytics.kpiCampaigns')}`;

                  /* Shared CTA button — pinned to bottom in all states */
                  const ctaButton = col.seeMorePath ? (
                    <button
                      onClick={() => navigate(col.seeMorePath)}
                      className="mt-auto flex items-center justify-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-white py-2 text-[12px] font-semibold text-[#6b7280] transition-colors duration-200"
                      style={{ '--accent': col.accent }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = col.accent;
                        e.currentTarget.style.borderColor = col.accent;
                        e.currentTarget.style.color = '#111b21';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#ffffff';
                        e.currentTarget.style.borderColor = '#e5e7eb';
                        e.currentTarget.style.color = '#6b7280';
                      }}
                    >
                      {col.ctaLabel}
                      <ArrowRight size={13} />
                    </button>
                  ) : null;

                  return (
                    <div
                      key={col.key}
                      className="group relative overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white flex flex-col transition-all duration-300 hover:border-[#d1d5db] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
                    >
                      {/* Top accent bar — channel color identity */}
                      <div className="h-1 w-full shrink-0 transition-all duration-300 group-hover:h-1.5" style={{ background: col.accent }} />

                      {/* Subtle accent glow on hover */}
                      <div
                        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        style={{ background: `radial-gradient(ellipse at top, ${col.accent}06, transparent 60%)` }}
                      />

                      <div className="relative p-4 flex flex-col flex-1">
                        {/* Header — same in all states */}
                        <div className="flex items-center gap-2.5 pb-3 border-b border-[#f3f4f6] shrink-0">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                            style={{ background: `${col.accent}15`, color: col.accent }}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-[#111b21] truncate">{col.name}</p>
                            <p className="text-[10px] text-[#9ca3af] mt-0.5 truncate">{subtitle}</p>
                          </div>
                          {col.comingSoon && (
                            <span className="shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[9px] font-bold text-[#b45309] uppercase tracking-wide">
                              Soon
                            </span>
                          )}
                        </div>

                        {col.comingSoon ? (
                          /* ── Coming soon ── */
                          <>
                            <div className="flex flex-1 flex-col items-center justify-center py-6 px-3">
                              <div className="relative">
                                <div className="absolute inset-0 rounded-2xl blur-xl opacity-30" style={{ background: col.accent }} />
                                <div
                                  className="relative flex h-16 w-16 items-center justify-center rounded-2xl"
                                  style={{ background: `${col.accent}15`, color: col.accent, boxShadow: `0 0 0 1px ${col.accent}20` }}
                                >
                                  <Icon size={28} />
                                </div>
                              </div>
                              <p className="mt-5 text-[13px] font-bold text-[#374151]">Coming soon</p>
                              <p className="mt-1.5 text-[10px] text-[#9ca3af] text-center leading-relaxed">
                                CTWA analytics<br />will be available here
                              </p>
                            </div>
                            {ctaButton}
                          </>
                        ) : !hasMetrics ? (
                          /* ── No data state ── */
                          <>
                            <div className="flex flex-1 flex-col items-center justify-center py-6 px-3">
                              {/* Decorative donut placeholder — layered rings */}
                              <div className="relative flex h-[110px] w-[110px] items-center justify-center">
                                <div className="absolute inset-0 rounded-full" style={{ border: `2px solid ${col.accent}15` }} />
                                <div className="absolute inset-[10px] rounded-full border-[2px] border-dashed" style={{ borderColor: `${col.accent}30` }} />
                                <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full" style={{ background: `${col.accent}08`, color: `${col.accent}80` }}>
                                  <Icon size={22} />
                                </div>
                              </div>
                              <p className="mt-4 text-[12px] font-bold text-[#6b7280]">Start now!</p>
                              <p className="mt-1 text-[10px] text-[#9ca3af] text-center leading-relaxed">
                                Start your first {col.key === 'booking' ? 'booking' : 'campaign'} to see<br />analytics here
                              </p>
                            </div>
                            {ctaButton}
                          </>
                        ) : (
                          /* ── Active data state ── */
                          <>
                            {/* Key metrics */}
                            <div className="grid grid-cols-2 gap-x-3 gap-y-2 py-3 border-b border-[#f3f4f6] shrink-0">
                              {col.metrics.map((m) => (
                                <div key={m.label} className="flex items-baseline justify-between gap-1.5">
                                  <span className="text-[10px] font-medium text-[#9ca3af] truncate">{m.label}</span>
                                  <span className={`text-[15px] font-bold tabular-nums leading-none shrink-0 ${m.isFail && m.value > 0 ? 'text-[#ef4444]' : 'text-[#111b21]'}`}>
                                    {m.value}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Donut chart — fixed height, centered */}
                            <div className="relative h-[120px] w-full flex items-center justify-center mt-3 shrink-0">
                              {hasData ? (
                                <>
                                  <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                      <Pie
                                        data={col.donut}
                                        cx="50%" cy="50%"
                                        innerRadius="52%" outerRadius="80%"
                                        paddingAngle={2} dataKey="value"
                                        stroke="none" startAngle={90} endAngle={-270}
                                      >
                                        {col.donut.map((entry, i) => (
                                          <Cell key={i} fill={entry.color} />
                                        ))}
                                      </Pie>
                                      <Tooltip content={<ChartTip />} />
                                    </PieChart>
                                  </ResponsiveContainer>
                                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                    <p className="text-[18px] font-black leading-none text-[#111b21] tabular-nums">{col.centerValue}</p>
                                    <p className="mt-1 text-[8px] font-semibold uppercase tracking-wider text-[#9ca3af]">{col.centerLabel}</p>
                                  </div>
                                </>
                              ) : (
                                /* Mini empty donut — layered rings */
                                <div className="relative flex h-[100px] w-[100px] items-center justify-center">
                                  <div className="absolute inset-0 rounded-full" style={{ border: `2px solid ${col.accent}15` }} />
                                  <div className="absolute inset-[8px] rounded-full border-[2px] border-dashed" style={{ borderColor: `${col.accent}30` }} />
                                  <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full" style={{ background: `${col.accent}08`, color: `${col.accent}80` }}>
                                    <Icon size={20} />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Legend */}
                            <div className="mt-3 space-y-1.5 flex-1">
                              {hasData ? col.donut.map((d, i) => {
                                const pct = donutTotal ? Math.round((d.value / donutTotal) * 100) : 0;
                                return (
                                  <div key={i} className="flex items-center gap-2">
                                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
                                    <span className="flex-1 truncate text-[10px] font-medium text-[#6b7280]">{d.name}</span>
                                    <span className="text-[11px] font-bold tabular-nums text-[#111b21]">{d.value}</span>
                                    <span className="w-8 text-right text-[9px] tabular-nums text-[#9ca3af]">{pct}%</span>
                                  </div>
                                );
                              }) : null}
                            </div>

                            {/* CTA button — pinned to bottom */}
                            {ctaButton}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* ── Row: Revenue & Payments + Order Insights + Recent Sessions ─── */}
          <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">

            {/* Revenue & Payments */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-3.5">
              <h2 className="text-[13px] font-bold text-[#111b21] mb-1">{t('analytics.revenuePayments')}</h2>
              <p className="text-[10px] text-[#9ca3af] mb-3">
                {ov ? `${tenantDefaults.currencyCode || 'INR'}` : t('analytics.liveStatusDistribution')}
              </p>

              {analyticsLoading && !ov ? (
                <div className="flex items-center justify-center py-8">
                  <Sk w="w-3/4" h="h-20" />
                </div>
              ) : !ov ? (
                <div className="flex items-center justify-center py-8">
                  <p className="text-[12px] text-[#9ca3af]">{t('analytics.noBookingData')}</p>
                </div>
              ) : (
                <>
                  {/* Revenue metrics — compact */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    {[
                      { label: t('analytics.grossRevenue'), value: formatRevenueValue(ov.grossRevenue, tenantDefaults.currencyCode, language), color: 'text-[#111b21]' },
                      { label: t('analytics.netRevenue'), value: formatRevenueValue(ov.netRevenue, tenantDefaults.currencyCode, language), color: 'text-[#111b21]' },
                      { label: t('analytics.collected'), value: formatRevenueValue(ov.totalCollected, tenantDefaults.currencyCode, language), color: 'text-[#16a34a]' },
                      { label: t('analytics.outstanding'), value: formatRevenueValue(ov.totalOutstanding, tenantDefaults.currencyCode, language), color: 'text-[#ef4444]' },
                      { label: t('analytics.discounts'), value: formatRevenueValue(ov.totalDiscounts, tenantDefaults.currencyCode, language), color: 'text-[#111b21]' },
                      { label: t('analytics.advanceCollected'), value: formatRevenueValue(ov.totalAdvanceCollected, tenantDefaults.currencyCode, language), color: 'text-[#111b21]' },
                    ].map((m) => (
                      <div key={m.label} className="flex flex-col">
                        <span className="text-[10px] font-medium text-[#9ca3af]">{m.label}</span>
                        <span className={`mt-0.5 text-[14px] font-bold tabular-nums leading-tight ${m.color}`}>{m.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Payment status bar */}
                  {paymentData.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#f3f4f6]">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#374151]">{t('analytics.paymentStatus')}</span>
                        <span className="text-[10px] text-[#9ca3af]">{ov.totalOrders} {t('analytics.kpiBookings')}</span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#f3f4f6]">
                        {paymentData.map((p, i) => {
                          const total = paymentData.reduce((s, x) => s + x.value, 0) || 1;
                          return (
                            <div
                              key={i}
                              className="h-full transition-all duration-700"
                              style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
                              title={`${p.label}: ${p.value}`}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                        {paymentData.map((p, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.color }} />
                            <span className="text-[10px] text-[#6b7280]">{p.label}</span>
                            <span className="text-[10px] font-semibold tabular-nums text-[#111b21]">{p.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Order Insights */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-3.5">
              <h2 className="text-[13px] font-bold text-[#111b21] mb-3">{t('analytics.orderInsights')}</h2>
              {!ov ? (
                <div className="flex items-center justify-center py-6">
                  <p className="text-[12px] text-[#9ca3af]">{t('analytics.noBookingData')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Value metrics — compact */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: t('analytics.avgOrderValue'), value: formatRevenueValue(ov.avgOrderValue, tenantDefaults.currencyCode, language) },
                      { label: t('analytics.maxOrderValue'), value: formatRevenueValue(ov.maxOrderValue, tenantDefaults.currencyCode, language) },
                      { label: t('analytics.minOrderValue'), value: formatRevenueValue(ov.minOrderValue, tenantDefaults.currencyCode, language) },
                    ].map((m) => (
                      <div key={m.label}>
                        <p className="text-[14px] font-bold tabular-nums text-[#111b21] leading-tight">{m.value}</p>
                        <p className="mt-0.5 text-[9px] font-medium text-[#9ca3af] truncate">{m.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Rate metrics — compact bars */}
                  <div className="space-y-2 pt-2.5 border-t border-[#f3f4f6]">
                    {[
                      { label: t('analytics.collectionRate'), rate: ov.collectionRate, color: '#16a34a' },
                      { label: t('analytics.completionRate'), rate: ov.completionRate, color: '#3b82f6' },
                      { label: t('analytics.cancellationRate'), rate: ov.cancellationRate, color: '#ef4444' },
                    ].map((r) => (
                      <div key={r.label}>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[11px] font-medium text-[#374151]">{r.label}</span>
                          <span className="text-[12px] font-bold tabular-nums text-[#111b21]">{r.rate.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f3f4f6]">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${Math.min(r.rate, 100)}%`, background: r.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Sessions */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[13px] font-bold text-[#111b21]">{t('analytics.recentSessions')}</h2>
                  <p className="text-[10px] text-[#9ca3af] mt-0.5">{dash.bookings.length} {t('analytics.latestBookings')}</p>
                </div>
                <button
                  onClick={() => navigate('/dashboard/booking')}
                  className="text-[11px] font-semibold text-[#3b82f6] hover:text-[#2563eb] transition-colors"
                >
                  {t('analytics.viewAll')} →
                </button>
              </div>
              {dash.bookings.length === 0 ? (
                <div className="flex items-center justify-center py-6">
                  <p className="text-[12px] text-[#9ca3af]">{t('analytics.noBookingsYet')}</p>
                </div>
              ) : (
                <div className="space-y-0.5 max-h-[200px] overflow-y-auto scrollbar-hide">
                  {dash.bookings.map((b, i) => (
                    <div key={i}
                      onClick={() => navigate('/dashboard/details', { state: { booking: b } })}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[#f9fafb] cursor-pointer transition-colors"
                    >
                      <Avatar name={b.name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-[#111b21] truncate">{b.name}</p>
                        <p className="text-[10px] text-[#9ca3af] truncate mt-0.5">{b.service_name}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <StatusDot booking={b} />
                        <p className="text-[9px] text-[#9ca3af] mt-0.5">{b.scheduled_date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Row: Top Clients + Reviews ─────────────────────────────────── */}
          <div className="grid shrink-0 grid-cols-1 gap-3 lg:grid-cols-2">

            {/* Top Clients */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[13px] font-bold text-[#111b21]">{t('analytics.topClients')}</h2>
                  <p className="text-[10px] text-[#9ca3af] mt-0.5">{t('analytics.topClientsByBookings')}</p>
                </div>
                <button
                  onClick={() => navigate('/dashboard/client-chat')}
                  className="text-[11px] font-semibold text-[#3b82f6] hover:text-[#2563eb] transition-colors"
                >
                  {t('analytics.crm')} →
                </button>
              </div>
              {dash.customers.length === 0 ? (
                <div className="flex items-center justify-center py-6">
                  <p className="text-[12px] text-[#9ca3af]">{t('analytics.noContactsYet')}</p>
                </div>
              ) : (
                <div className="space-y-1 max-h-[200px] overflow-y-auto scrollbar-hide">
                  {dash.customers.map((c, i) => (
                    <div
                      key={c.id ?? i}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[#f9fafb] transition-colors"
                    >
                      <div className="w-5 flex items-center justify-center shrink-0">
                        {(c.rank || i + 1) === 1
                          ? <Crown size={13} className="text-amber-500" />
                          : <span className="text-[10px] font-bold text-[#9ca3af]">{c.rank || i + 1}</span>
                        }
                      </div>
                      <Avatar name={c.avatarName} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-[#111b21] truncate">{c.title}</p>
                        {c.subtitle ? (
                          <p className="text-[10px] text-[#9ca3af] truncate mt-0.5">{c.subtitle}</p>
                        ) : null}
                      </div>
                      <span className="shrink-0 rounded-full bg-[#eff6ff] text-[#3b82f6] text-[10px] font-bold px-2 py-0.5 leading-none tabular-nums">
                        {c.totalBookings}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reviews & Sentiment */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[13px] font-bold text-[#111b21]">{t('analytics.reviewsSentiment')}</h2>
                  <p className="text-[10px] text-[#9ca3af] mt-0.5">
                    {t('analytics.avgRating')} {dash.avgRating > 0 ? dash.avgRating.toFixed(1) : '—'} ★
                  </p>
                </div>
                <button
                  onClick={() => navigate('/dashboard/reviews')}
                  className="text-[11px] font-semibold text-[#3b82f6] hover:text-[#2563eb] transition-colors"
                >
                  {t('analytics.viewAll')} →
                </button>
              </div>

              {/* Rating summary — compact */}
              <div className="flex items-center gap-3 rounded-xl bg-[#f9fafb] p-2.5 mb-2.5">
                <div className="text-center shrink-0">
                  <p className="text-[22px] font-black text-[#111b21] leading-none">
                    {dash.avgRating > 0 ? dash.avgRating.toFixed(1) : '—'}
                  </p>
                  <Stars rating={dash.avgRating} size={9} />
                  <p className="text-[9px] text-[#9ca3af] mt-0.5">
                    {t('analytics.totalCount').replace('{n}', String(dash.reviews.length))}
                  </p>
                </div>
                <div className="flex-1 space-y-1">
                  {dash.ratingDist.map(({ star, count }) => {
                    const maxC = Math.max(...dash.ratingDist.map(d => d.count), 1);
                    return (
                      <div key={star} className="flex items-center gap-1.5">
                        <span className="text-[10px] text-[#6b7280] w-3 text-right shrink-0 tabular-nums">{star}</span>
                        <Star size={8} fill="#f59e0b" className="text-amber-400 shrink-0" />
                        <div className="flex-1 h-1.5 bg-white rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-amber-400" style={{ width: `${(count / maxC) * 100}%` }} />
                        </div>
                        <span className="text-[10px] text-[#6b7280] w-4 shrink-0 tabular-nums">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent reviews — compact */}
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto scrollbar-hide">
                {dash.reviews.length === 0 ? (
                  <p className="text-[12px] text-[#9ca3af] text-center py-3">{t('analytics.noReviewsYet')}</p>
                ) : dash.reviews.map((r, i) => (
                  <div key={i} className="rounded-lg bg-[#f9fafb] p-2">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <Avatar name={r.clientName} size="xs" />
                        <p className="text-[11px] font-semibold text-[#111b21]">{r.clientName}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Stars rating={r.rating} size={7} />
                        <span className="text-[9px] text-[#9ca3af]">{r.date}</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2 italic">
                      "{r.text || r.review_text || t('analytics.noComment')}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};

export default MiniDashboard;
