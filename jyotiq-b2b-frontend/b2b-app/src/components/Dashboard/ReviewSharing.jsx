import React, { useState, useEffect, useCallback } from 'react';
import {
  Download, MessageCircle, ChevronRight, Palette,
  Star, Zap, Squircle, Plus, Check, Share2, RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { domToPng } from 'modern-screenshot';
import { useToast } from '../shared/Toast';
import { getReviews } from '../../services/reviewService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';
import { WATERMARK_ADDON_FEATURE } from '../../constants/addonFeatures.js';
import WatermarkFeatureUpgradeModal from './WatermarkFeatureUpgradeModal.jsx';
import { usePremiumFeature } from '../../hooks/usePremiumFeature.js';
import PremiumProBadge from '../shared/PremiumProBadge.jsx';

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const getInitials = (name) => {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
};

// ── Main Component ────────────────────────────────────────────────────────────
const ReviewSharing = () => {
  const { t } = useLanguage();
  const [reviews, setReviews]               = useState([]);
  const [activeReview, setActiveReview]     = useState(null);
  const [isLoading, setIsLoading]           = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [applyTheme, setApplyTheme]         = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const navigate = useNavigate();
  const toast    = useToast();

  const watermarkPremium = usePremiumFeature(WATERMARK_ADDON_FEATURE, {
    toast,
    onUnlocked: () => setIncludeWatermark(false),
  });
  const isWatermarkUnlocked = watermarkPremium.isUnlocked;

  useEffect(() => {
    if (isWatermarkUnlocked) {
      setIncludeWatermark(false);
    }
  }, [isWatermarkUnlocked]);

  const loadReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await getReviews(1);
      if (res?.responseCode === '00') {
        const approved = (res.data || [])
          .filter((r) => r.review_status === 'APPROVED')
          .sort((a, b) => b.rating - a.rating);
        setReviews(approved);
        setActiveReview(approved.length > 0 ? approved[0] : null);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
      toast.error('Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // ── Image export helpers ───────────────────────────────────────────────────

  const handleDownload = async () => {
    const el = document.getElementById('review-card-preview');
    if (!el) return;
    toast.info('Generating image...');
    try {
      const dataUrl = await domToPng(el, { scale: 2, features: { copyCSS: true } });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'grovit-client-review.png';
      a.click();
      toast.success('Image downloaded!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate image');
    }
  };

  const handleInstagramShare = async () => {
    const el = document.getElementById('review-card-preview');
    if (!el) return;
    toast.info('Preparing for Instagram...');
    try {
      const dataUrl = await domToPng(el, { scale: 3 });
      const blob    = await (await fetch(dataUrl)).blob();
      const file    = new File([blob], 'grovit-review-story.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Client Review', text: 'Check out my latest review!' });
        toast.success('Opened share menu!');
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'grovit-review-story.png';
        a.click();
        toast.success('Image downloaded! Redirecting to Instagram...');
        setTimeout(() => window.open('https://www.instagram.com/', '_blank'), 1200);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to prepare image');
    }
  };

  const handleAction = (label) => {
    switch (label) {
      case 'Share to WhatsApp':
        window.open(`https://api.whatsapp.com/send?text=Check out this review! ${encodeURIComponent(window.location.href)}`, '_blank');
        break;
      case 'Share to Instagram':
        handleInstagramShare();
        break;
      default:
        toast.success(`${label} action completed`);
    }
  };

  // ── Derived stats ──────────────────────────────────────────────────────────
  const totalShares   = reviews.length;
  const avgRating     = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';
  const recentReviews = reviews.slice(0, 2);  // bottom grid cards

  const pageHeader = {
    title: t('reviews.sharingTitle'),
    subtitle:
      activeReview && !isLoading
        ? `${totalShares} ${t('reviews.totalDotAvg')} ${avgRating} / 5`
        : t('reviews.sharingSubtitle'),
    icon: Share2,
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <PageWrapper
        title={pageHeader.title}
        subtitle={t('reviews.loadingReviews')}
        icon={pageHeader.icon}
        contentClass="min-h-0"
      >
        <SubPageWrapper noPad maxWidth="none" innerClassName="flex min-h-[280px] flex-1 flex-col items-center justify-center px-4 py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1d4ed8] border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-[#667781]">Loading reviews…</p>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (!activeReview) {
    return (
      <PageWrapper
        title={pageHeader.title}
        subtitle={pageHeader.subtitle}
        icon={pageHeader.icon}
        contentClass="min-h-0"
        headerRight={
          <ActionBtn onClick={loadReviews} title="Refresh">
            <RefreshCw size={16} />
          </ActionBtn>
        }
      >
        <SubPageWrapper innerClassName="">
            <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#d1d7db] bg-white px-6 py-16 text-center">
              <Star size={32} className="text-[#8696a0]" />
              <h3 className="text-sm font-semibold text-[#111b21]">No approved reviews yet</h3>
              <p className="max-w-xs text-xs leading-relaxed text-[#667781]">
                Approve reviews from Reviews management to start sharing them.
              </p>
              <button
                type="button"
                onClick={() => navigate('/dashboard/reviews')}
                className="mt-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                Go to reviews
              </button>
            </div>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={pageHeader.title}
      subtitle={pageHeader.subtitle}
      icon={pageHeader.icon}
      contentClass="min-h-0"
      headerRight={
        <ActionBtn onClick={loadReviews} title="Refresh">
          <RefreshCw size={16} />
        </ActionBtn>
      }
    >
      <SubPageWrapper innerClassName="space-y-3">
          <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="w-full">
              {reviews.length > 1 && (
                <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                  {reviews.map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setActiveReview(r)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[10px] font-semibold transition-all ${
                        activeReview?.id === r.id
                          ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                          : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#93c5fd]'
                      }`}
                    >
                      <Star
                        size={9}
                        className={
                          activeReview?.id === r.id
                            ? 'fill-white text-white'
                            : 'fill-[#1d4ed8] text-[#1d4ed8]'
                        }
                      />
                      {r.reviewer_name?.split(' ')[0] || `Review #${r.id}`}
                    </button>
                  ))}
                </div>
              )}

              <div
                id="review-card-preview"
                className={`relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-md transition-all duration-500 sm:p-6 md:min-h-[320px] ${
                  applyTheme
                    ? 'border-[#172554] bg-gradient-to-br from-[#0c4a6e] to-[#1e3a8a]'
                    : 'border-[#e9edef] bg-white'
                }`}
              >
                <div
                  className={`pointer-events-none absolute left-4 top-4 select-none font-serif text-[72px] leading-none sm:left-6 sm:top-6 sm:text-[80px] ${
                    applyTheme ? 'text-white/10' : 'text-[#1d4ed8]/15'
                  }`}
                >
                  &ldquo;
                </div>

                <div className="relative z-10 pt-5 sm:pt-6">
                  <h2
                    className={`mb-4 text-base font-semibold leading-snug sm:text-lg ${
                      applyTheme ? 'text-white' : 'text-[#111b21]'
                    }`}
                  >
                    &ldquo;{activeReview.review_text}&rdquo;
                  </h2>
                </div>

                <div
                  className={`relative z-10 flex items-center justify-between border-t pt-4 transition-colors duration-500 sm:pt-5 ${
                    applyTheme ? 'border-white/15' : 'border-[#f0f2f5]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold ${
                        applyTheme
                          ? 'border-white/30 bg-white/10 text-white'
                          : 'border-[#e9edef] bg-[#dfe5e7] text-[#54656f]'
                      }`}
                    >
                      {getInitials(activeReview.reviewer_name || 'User')}
                    </div>
                    <div className="min-w-0">
                      <h4 className={`truncate text-sm font-semibold ${applyTheme ? 'text-white' : 'text-[#111b21]'}`}>
                        {activeReview.reviewer_name || 'Anonymous'}
                      </h4>
                      <p className={`text-[10px] font-medium ${applyTheme ? 'text-[#bfdbfe]' : 'text-[#667781]'}`}>
                        {activeReview.title || 'Session'} · {formatDate(activeReview.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="mb-1 flex items-center justify-end gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          className={
                            i < activeReview.rating ? 'fill-[#1d4ed8] text-[#1d4ed8]' : 'text-[#e9edef]'
                          }
                        />
                      ))}
                    </div>
                    <span className="text-[9px] font-semibold tracking-wide text-[#1e40af]">Verified review</span>
                  </div>
                </div>

                {includeWatermark && (
                  <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 select-none sm:bottom-4">
                    <div className={`flex items-center gap-2 rounded-lg px-3 py-1.5 backdrop-blur-sm ${
                      applyTheme ? 'bg-white/[0.08]' : 'bg-[#1d4ed8]/[0.04]'
                    }`}>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        className={applyTheme ? 'text-white/45' : 'text-[#1d4ed8]/35'}
                      >
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="currentColor" />
                      </svg>
                      <span className={`text-[12px] font-medium tracking-wide sm:text-[13px] ${
                        applyTheme ? 'text-white/45' : 'text-[#1d4ed8]/35'
                      }`}>
                        Powered by <span className="font-bold tracking-normal">GroVIT</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:gap-2.5">
                <button
                  type="button"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#e9edef] bg-white py-3 text-xs font-semibold text-[#111b21] shadow-sm transition-colors hover:bg-[#f8fafc] cursor-default opacity-70"
                  disabled
                >
                  <Palette size={14} /> Edit appearance
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[8px] font-bold text-amber-700 ring-1 ring-amber-300">
                    Coming soon
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#e9edef] bg-white py-3 text-xs font-semibold text-[#111b21] shadow-sm transition-colors hover:bg-[#f8fafc]"
                >
                  <Download size={14} /> Download image
                </button>
              </div>
            </div>

            <div className="w-full shrink-0 space-y-3">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1e40af] to-[#1e3a8a] p-4 text-white shadow-md ring-1 ring-[#93c5fd]/30">
                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
                <div className="relative mb-4 flex items-start justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                    <Zap size={18} className="text-white" />
                  </div>
                  <PremiumProBadge unlocked={isWatermarkUnlocked} size="sm" showLabel />
                </div>
                <h3 className="relative mb-1.5 text-base font-semibold text-white">Branded review card</h3>
                <p className="relative mb-4 text-xs leading-relaxed text-white/85">
                  Remove the GroVIT watermark and get clean, professional review cards for your brand.
                </p>
                <div className="relative space-y-2">
                  {isWatermarkUnlocked ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setApplyTheme(!applyTheme);
                          toast.success(applyTheme ? 'Theme removed' : 'Theme applied');
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs font-medium transition-all ${
                          applyTheme ? 'border-white/35 bg-white/20' : 'border-white/10 bg-white/10 hover:bg-white/15'
                        }`}
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${
                            applyTheme ? 'bg-white text-[#1e40af]' : 'bg-white/20 text-transparent'
                          }`}
                        >
                          <Check size={11} strokeWidth={3} />
                        </div>
                        Dark gradient theme
                      </button>
                      <div className="flex items-center gap-2 rounded-xl border border-green-400/30 bg-green-500/15 p-3 text-xs font-medium text-green-200">
                        <Check size={14} strokeWidth={3} className="text-green-300" />
                        Watermark removed — PRO active
                      </div>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setApplyTheme(!applyTheme);
                          toast.success(applyTheme ? 'Theme removed' : 'Theme applied');
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs font-medium transition-all ${
                          applyTheme ? 'border-white/35 bg-white/20' : 'border-white/10 bg-white/10 hover:bg-white/15'
                        }`}
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${
                            applyTheme ? 'bg-white text-[#1e40af]' : 'bg-white/20 text-transparent'
                          }`}
                        >
                          <Check size={11} strokeWidth={3} />
                        </div>
                        Dark gradient theme
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          watermarkPremium.clearPaymentError();
                          setShowPaymentModal(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-yellow-400/20 p-3 text-left text-xs font-semibold transition-all hover:from-amber-500/30 hover:to-yellow-400/30"
                      >
                        <PremiumProBadge unlocked={false} size="md" />
                        <span>Remove Watermark</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-1 rounded-2xl border border-[#e9edef] bg-white p-2 shadow-sm">
                {[
                  {
                    icon: MessageCircle,
                    label: 'Share to WhatsApp',
                    sub: 'Send to client or group',
                    color: 'text-[#1e40af]',
                    bg: 'bg-[#dbeafe]',
                    comingSoon: false,
                  },
                  {
                    icon: Squircle,
                    label: 'Share to Instagram',
                    sub: 'Post as a story or feed',
                    color: 'text-pink-600',
                    bg: 'bg-pink-50',
                    comingSoon: true,
                  },
                ].map((action, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => !action.comingSoon && handleAction(action.label)}
                    className={`group relative flex w-full items-center gap-3 rounded-xl p-3 transition-colors focus:outline-none ${
                      action.comingSoon ? 'cursor-default opacity-70' : 'hover:bg-[#f8fafc]'
                    }`}
                    disabled={action.comingSoon}
                  >
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.bg} ${action.color}`}>
                      <action.icon size={17} />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <h4 className="text-xs font-semibold text-[#111b21]">{action.label}</h4>
                      <p className="text-[10px] text-[#667781]">{action.sub}</p>
                    </div>
                    {action.comingSoon ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[8px] font-bold text-amber-700 ring-1 ring-amber-300">
                        Coming soon
                      </span>
                    ) : (
                      <ChevronRight size={14} className="shrink-0 text-[#8696a0] transition-colors group-hover:text-[#1e40af]" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#e9edef] bg-white px-3 py-2.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1d4ed8]" />
                  <span className="text-[10px] font-medium text-[#667781]">
                    {totalShares} approved review{totalShares !== 1 ? 's' : ''}
                  </span>
                </div>
                <span className="rounded-full bg-[#dbeafe] px-2.5 py-1 text-[9px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                  Avg {avgRating} ★
                </span>
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-[#e9edef] bg-white p-3 shadow-sm md:p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight text-[#111b21]">Recent high-value reviews</h2>
              <button
                type="button"
                onClick={() => navigate('/dashboard/reviews')}
                className="flex items-center gap-1 text-xs font-semibold text-[#1e40af] hover:underline"
              >
                View all <ChevronRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {recentReviews.map((review) => (
                <button
                  type="button"
                  key={review.id}
                  onClick={() => setActiveReview(review)}
                  className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition-all hover:shadow-md ${
                    activeReview?.id === review.id
                      ? 'border-[#1d4ed8] ring-2 ring-[#93c5fd]/60'
                      : 'border-[#e9edef]'
                  }`}
                >
                  <div className="mb-3 flex gap-0.5">
                    {[...Array(5)].map((_, j) => (
                      <Star
                        key={j}
                        size={11}
                        className={j < review.rating ? 'fill-[#1d4ed8] text-[#1d4ed8]' : 'text-[#e9edef]'}
                      />
                    ))}
                  </div>
                  <p className="mb-4 line-clamp-3 text-xs leading-relaxed text-[#3b4a54]">&ldquo;{review.review_text}&rdquo;</p>
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e9edef] bg-[#dfe5e7] text-[10px] font-semibold text-[#54656f]">
                      {getInitials(review.reviewer_name || 'User')}
                    </div>
                    <span className="truncate text-xs font-semibold text-[#111b21]">{review.reviewer_name || 'Anonymous'}</span>
                  </div>
                </button>
              ))}

              <button
                type="button"
                onClick={() => navigate('/dashboard/request-flow')}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#93c5fd] bg-[#f8fafc] p-5 transition-all hover:border-[#1d4ed8] hover:bg-white"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e9edef] bg-white text-[#1d4ed8] shadow-sm transition-colors group-hover:bg-[#1d4ed8] group-hover:text-white">
                  <Plus size={20} />
                </div>
                <span className="text-xs font-semibold text-[#667781]">Request new review</span>
              </button>
            </div>
          </section>
      </SubPageWrapper>

      <WatermarkFeatureUpgradeModal
        open={showPaymentModal && !isWatermarkUnlocked}
        onClose={() => {
          if (watermarkPremium.paymentProcessing) return;
          setShowPaymentModal(false);
          watermarkPremium.clearPaymentError();
        }}
        onUnlock={watermarkPremium.startPayment}
        processing={watermarkPremium.paymentProcessing}
        checkoutError={watermarkPremium.paymentError}
      />
    </PageWrapper>
  );
};

export default ReviewSharing;