import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_CONTACTS_PATH } from '../AllContacts/constants/routes';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  BarChart3,
  Calendar,
  CalendarCheck,
  ChevronRight,
  CirclePlay,
  FileText,
  Headphones,
  HelpCircle,
  LayoutGrid,
  Mail,
  Megaphone,
  Phone,
  ShoppingBag,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { TbMessageChatbot } from 'react-icons/tb';
import PageWrapper from '../Layout/PageWrapper';
import Modal from '../ui/Modal';
import { HelpCenterModal } from '../Dashboard/HelpCenter';
import dashboardRobot from '../../assets/dashboard-robot.png';
import { useLanguage } from '../../i18n';
import DashboardViewSwitcher from './DashboardViewSwitcher';

/* Refined surfaces: soft borders, layered shadows, smooth transitions */
const SURFACE = {
  hero: 'rounded-[18px] shadow-[0_4px_20px_rgba(37,99,235,0.07),0_1px_4px_rgba(15,23,42,0.04)]',
  footer: 'rounded-[16px] border border-[#e8ecf2]/80 shadow-[0_2px_12px_rgba(15,23,42,0.04),0_1px_3px_rgba(15,23,42,0.03)]',
};
const PAGE_BG = 'radial-gradient(ellipse 120% 80% at 50% -20%, rgba(219,234,254,0.45) 0%, transparent 50%), radial-gradient(ellipse 80% 50% at 100% 50%, rgba(243,232,255,0.2) 0%, transparent 50%), #f8fafc';
const DEMO_VIDEO_URL = 'https://grovit.ai/product/demo';
const SUPPORT_PHONE = '+91 9211225862';
const SUPPORT_EMAIL = 'support@grovit.com';
const BRAND = 'GrovIT';

/* ─── Static structure (labels via dashboard2.* i18n keys) ─────────────────── */

const WHY_GROVIT_POINTS = [
  {
    titleKey: 'dashboard2.whyAllInOneTitle',
    descKey: 'dashboard2.whyAllInOneDesc',
    icon: Users,
    color: '#2563eb',
    bg: '#eff6ff',
  },
  {
    titleKey: 'dashboard2.whyCampaignsTitle',
    descKey: 'dashboard2.whyCampaignsDesc',
    icon: Megaphone,
    color: '#16a34a',
    bg: '#f0fdf4',
  },
  {
    titleKey: 'dashboard2.whyTrackTitle',
    descKey: 'dashboard2.whyTrackDesc',
    icon: BarChart2,
    color: '#ea580c',
    bg: '#fff7ed',
  },
  {
    titleKey: 'dashboard2.whyAiTitle',
    descKey: 'dashboard2.whyAiDesc',
    icon: Sparkles,
    color: '#7c3aed',
    bg: '#f5f3ff',
  },
];

const ONBOARDING_STEPS = [
  {
    step: 1,
    icon: Users,
    titleKey: 'dashboard2.stepImportTitle',
    buttonKey: 'dashboard2.stepImportButton',
    path: ALL_CONTACTS_PATH,
    accent: '#3b82f6',
    softBg: '#f0f6ff',
    chipBg: '#dbeafe',
    border: '#d6e4fb',
  },
  {
    step: 2,
    icon: Megaphone,
    titleKey: 'dashboard2.stepCampaignTitle',
    buttonKey: 'dashboard2.stepCampaignButton',
    path: '/dashboard/campaign/create',
    accent: '#6366f1',
    softBg: '#f3f2ff',
    chipBg: '#e0e7ff',
    border: '#dcd9fb',
  },
  {
    step: 3,
    icon: CalendarCheck,
    titleKey: 'dashboard2.stepBookingsTitle',
    buttonKey: 'dashboard2.stepBookingsButton',
    path: '/dashboard/booking',
    accent: '#0d9488',
    softBg: '#f0fdfa',
    chipBg: '#ccfbf1',
    border: '#c7ebe4',
  },
  {
    step: 4,
    icon: BarChart3,
    titleKey: 'dashboard2.stepTrackTitle',
    buttonKey: 'dashboard2.stepTrackButton',
    path: '/dashboard/analytics',
    accent: '#0284c7',
    softBg: '#f0f9ff',
    chipBg: '#e0f2fe',
    border: '#cce5f5',
  },
];

const QUICK_ACTIONS = [
  { labelKey: 'dashboard2.quickAddContact', icon: UserPlus, color: '#2563eb', cardBg: '#f5f3ff', path: ALL_CONTACTS_PATH },
  { labelKey: 'dashboard2.quickCreateCampaign', icon: Megaphone, color: '#2563eb', cardBg: '#eff6ff', path: '/dashboard/campaign/create' },
  { labelKey: 'dashboard2.quickSendWhatsApp', icon: FaWhatsapp, color: '#16a34a', cardBg: '#f0fdf4', path: '/dashboard/client-chat' },
  { labelKey: 'dashboard2.quickSendEmail', icon: Mail, color: '#2563eb', cardBg: '#eff6ff', path: '/dashboard/email/send' },
  { labelKey: 'dashboard2.quickCreateBooking', icon: Calendar, color: '#ea580c', cardBg: '#fff7ed', path: '/dashboard/booking' },
  { labelKey: 'dashboard2.quickCreateContent', icon: FileText, color: '#db2777', cardBg: '#fdf2f8', path: '/dashboard/content-editor' },
  { labelKey: 'dashboard2.quickAddProduct', icon: ShoppingBag, color: '#9333ea', cardBg: '#faf5ff', path: '/dashboard/orders/catalogue' },
  { labelKey: 'dashboard2.quickViewReports', icon: BarChart2, color: '#0d9488', cardBg: '#f0fdfa', path: '/dashboard/analytics' },
];

const EXPLORE_ITEMS = [
  {
    titleKey: 'dashboard2.exploreCrmTitle',
    descKey: 'dashboard2.exploreCrmDesc',
    icon: Users,
    color: '#2563eb',
    bg: '#eff6ff',
    path: '/dashboard/client-chat',
  },
  {
    titleKey: 'dashboard2.exploreWhatsAppTitle',
    descKey: 'dashboard2.exploreWhatsAppDesc',
    icon: FaWhatsapp,
    color: '#16a34a',
    bg: '#f0fdf4',
    path: '/dashboard/campaign/list',
  },
  {
    titleKey: 'dashboard2.exploreEmailTitle',
    descKey: 'dashboard2.exploreEmailDesc',
    icon: Mail,
    color: '#9333ea',
    bg: '#faf5ff',
    path: '/dashboard/email/campaigns',
  },
  {
    titleKey: 'dashboard2.exploreBotTitle',
    descKey: 'dashboard2.exploreBotDesc',
    icon: TbMessageChatbot,
    color: '#0d9488',
    bg: '#f0fdfa',
    path: '/dashboard/chatbot/flows',
  },
];

const RESOURCE_ITEMS = [
  {
    titleKey: 'dashboard2.resourceHelpTitle',
    descKey: 'dashboard2.resourceHelpDesc',
    icon: HelpCircle,
    color: '#2563eb',
    bg: '#eff6ff',
    action: 'helpCenter',
  },
  {
    titleKey: 'dashboard2.resourceVideoTitle',
    descKey: 'dashboard2.resourceVideoDesc',
    icon: Video,
    color: '#ea580c',
    bg: '#fff7ed',
    action: 'demoVideo',
  },
  {
    titleKey: 'dashboard2.resourceCommunityTitle',
    descKey: 'dashboard2.resourceCommunityDesc',
    icon: FaWhatsapp,
    color: '#16a34a',
    bg: '#f0fdf4',
    href: 'https://chat.whatsapp.com/',
  },
  {
    titleKey: 'dashboard2.resourceSupportTitle',
    descKey: 'dashboard2.resourceSupportDesc',
    icon: Headphones,
    color: '#0d9488',
    bg: '#f0fdfa',
    action: 'contactSupport',
  },
];

/* ─── Visual assets ────────────────────────────────────────────────────────── */

const HeroDecorBg = () => (
  <>
    <div
      className="pointer-events-none absolute inset-0 opacity-90"
      style={{
        background:
          'radial-gradient(ellipse 55% 120% at 0% 50%, rgba(147,197,253,0.35) 0%, transparent 55%), radial-gradient(ellipse 45% 100% at 100% 40%, rgba(196,181,253,0.28) 0%, transparent 50%), radial-gradient(ellipse 40% 80% at 55% 100%, rgba(191,219,254,0.22) 0%, transparent 45%)',
      }}
      aria-hidden
    />
    <div className="d2-float-slow pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-[#c7d2fe]/25 blur-2xl" aria-hidden />
    <div className="d2-pulse-soft pointer-events-none absolute left-[38%] top-3 hidden h-1.5 w-1.5 rounded-full bg-[#60a5fa]/70 lg:block" aria-hidden />
    <div
      className="d2-pulse-soft pointer-events-none absolute bottom-3 right-[22%] hidden h-1 w-1 rounded-full bg-[#818cf8]/60 lg:block"
      style={{ animationDelay: '1.2s' }}
      aria-hidden
    />
  </>
);

const RobotIllustration = ({ className = '' }) => (
  <img
    src={dashboardRobot}
    alt=""
    className={`pointer-events-none select-none object-contain drop-shadow-[0_8px_18px_rgba(37,99,235,0.16)] ${className}`}
    draggable={false}
  />
);

const BrandGradient = () => (
  <span className="bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#7c3aed] bg-clip-text text-transparent">
    {BRAND}
  </span>
);

const WhyGrovitCard = () => {
  const { t } = useLanguage();
  const whyBefore = t('dashboard2.whyBefore');
  const whyAfter = t('dashboard2.whyAfter');

  return (
    <aside className="relative z-[1] w-full overflow-hidden rounded-[14px] bg-white/40 p-2 backdrop-blur-sm sm:p-2.5">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 100% 0%, rgba(99,102,241,0.06), transparent 55%), radial-gradient(ellipse 60% 50% at 0% 100%, rgba(59,130,246,0.05), transparent 50%)',
        }}
        aria-hidden
      />

      <div className="relative mb-1.5 flex items-center gap-2 sm:mb-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-[7px] bg-gradient-to-br from-[#3b82f6] to-[#6366f1]">
          <Sparkles size={11} className="text-white" strokeWidth={2.5} />
        </span>
        <div>
          <h2 className="text-[12px] font-bold leading-none tracking-[-0.02em] text-[#0f172a] sm:text-[13px]">
            {whyBefore ? <>{whyBefore}{' '}</> : null}
            <BrandGradient />
            {whyAfter || null}
          </h2>
          <p className="mt-0.5 hidden text-[10px] text-[#94a3b8] sm:block">
            {t('dashboard2.whySubtitle')}
          </p>
        </div>
      </div>

      <ul className="relative grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 sm:gap-y-2">
        {WHY_GROVIT_POINTS.map((point) => {
          const Icon = point.icon;
          return (
            <li key={point.titleKey} className="flex items-start gap-1.5">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px]"
                style={{ backgroundColor: point.bg }}
              >
                <Icon size={11} style={{ color: point.color }} strokeWidth={2.25} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold leading-snug text-[#1e293b] sm:text-[12px]">
                  {t(point.titleKey)}
                </p>
                <p className="mt-0.5 text-[10px] leading-[1.35] text-[#64748b] sm:text-[11px]">
                  {t(point.descKey)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
};

const StepArrow = () => (
  <div className="hidden shrink-0 items-center self-center px-1 lg:flex" aria-hidden>
    <div className="flex items-center gap-0.5">
      <span className="h-px w-2 bg-gradient-to-r from-transparent to-[#bfdbfe]" />
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#dbeafe] bg-[#eff6ff] text-[#60a5fa]">
        <ChevronRight size={12} strokeWidth={2.5} />
      </span>
      <span className="h-px w-2 bg-gradient-to-l from-transparent to-[#bfdbfe]" />
    </div>
  </div>
);

/* ─── UI blocks ────────────────────────────────────────────────────────────── */

const StepCard = ({ step, onAction }) => {
  const { t } = useLanguage();
  const Icon = step.icon;
  const stepLabel = t('dashboard2.stepLabel').replace('{n}', String(step.step));

  return (
    <article
      className="group relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] border p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,23,42,0.06)] sm:p-4"
      style={{
        backgroundColor: step.softBg,
        borderColor: step.border,
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, transparent, ${step.accent}66, transparent)`,
        }}
        aria-hidden
      />

      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
            style={{
              backgroundColor: step.accent,
              boxShadow: `0 2px 8px ${step.accent}33`,
            }}
            aria-label={stepLabel}
          >
            {step.step}
          </span>
          <div className="min-w-0">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.05em]"
              style={{ color: step.accent }}
            >
              {stepLabel}
            </p>
            <h3 className="mt-0.5 text-[12px] font-semibold leading-snug tracking-[-0.01em] text-[#1e293b] sm:text-[13px]">
              {t(step.titleKey)}
            </h3>
          </div>
        </div>
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-transform duration-300 group-hover:scale-105"
          style={{ backgroundColor: step.chipBg }}
        >
          <Icon size={15} style={{ color: step.accent }} strokeWidth={2} />
        </span>
      </div>

      <button
        type="button"
        onClick={() => onAction(step.path)}
        className="relative mt-3 inline-flex h-8 w-full items-center justify-center gap-1 rounded-[9px] border bg-white/85 px-2.5 text-[10px] font-semibold transition-all duration-200 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:text-[11px]"
        style={{
          borderColor: step.border,
          color: step.accent,
        }}
      >
        {t(step.buttonKey)}
        <ChevronRight size={12} strokeWidth={2.5} className="opacity-70 transition-transform group-hover:translate-x-0.5" />
      </button>
    </article>
  );
};

const QuickActionTile = ({ action, onClick }) => {
  const { t } = useLanguage();
  const Icon = action.icon;
  return (
    <button
      type="button"
      onClick={() => onClick(action.path)}
      className="group relative flex h-full min-h-[80px] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-[12px] border border-white/90 bg-white/80 px-1.5 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:min-h-[88px] sm:gap-2.5 sm:px-2 sm:py-3"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-200 group-hover:opacity-100"
        style={{ background: `radial-gradient(circle at 50% 0%, ${action.color}14, transparent 70%)` }}
        aria-hidden
      />
      <div
        className="relative flex h-11 w-11 items-center justify-center rounded-[11px] shadow-[0_1px_4px_rgba(15,23,42,0.05)] ring-1 ring-white/90 transition-all duration-200 group-hover:scale-105 sm:h-12 sm:w-12"
        style={{ backgroundColor: action.cardBg }}
      >
        <Icon size={22} style={{ color: action.color }} strokeWidth={2} />
      </div>
      <span className="relative text-center text-[10px] font-semibold leading-tight text-[#475569] transition-colors group-hover:text-[#0f172a] sm:text-[11px]">
        {t(action.labelKey)}
      </span>
    </button>
  );
};

const ListRow = ({ item, onNavigate, onDemoVideo, onContactSupport, onHelpCenter }) => {
  const { t } = useLanguage();
  const Icon = item.icon;
  const handleClick = () => {
    if (item.action === 'demoVideo') {
      onDemoVideo?.();
      return;
    }
    if (item.action === 'contactSupport') {
      onContactSupport?.();
      return;
    }
    if (item.action === 'helpCenter') {
      onHelpCenter?.();
      return;
    }
    if (item.href) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
      return;
    }
    onNavigate(item.path);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group flex w-full items-center gap-3 rounded-[12px] border border-white/90 bg-white/85 px-2.5 py-2.5 text-left shadow-[0_1px_4px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:shadow-[0_4px_14px_rgba(15,23,42,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:px-3 sm:py-3"
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] transition-transform duration-200 group-hover:scale-105"
        style={{ backgroundColor: item.bg }}
      >
        <Icon size={16} style={{ color: item.color }} />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-[12px] font-semibold leading-snug text-[#111b21] transition-colors group-hover:text-[#1d4ed8] sm:text-[13px]">
          {t(item.titleKey)}
        </p>
        <p className="line-clamp-1 text-[10px] leading-snug text-[#94a3b8] sm:text-[11px]">
          {t(item.descKey)}
        </p>
      </div>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f8fafc] text-[#cbd5e1] transition-all duration-200 group-hover:bg-[#eff6ff] group-hover:text-[#2563eb]">
        <ChevronRight size={13} strokeWidth={2.5} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
};

const Panel = ({ title, subtitle, children, className = '' }) => (
  <section
    className={`relative flex h-full flex-col overflow-hidden rounded-[16px] border border-[#e8ecf2] bg-[#f8fafc] ${className}`}
  >
    <header className="relative flex shrink-0 items-start gap-2 px-4 pb-0 pt-4 sm:px-5 sm:pt-5">
      <div className="min-w-0 space-y-0.5">
        <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#111b21] sm:text-[14px]">{title}</h2>
        <p className="text-[10px] text-[#94a3b8] sm:text-[11px]">{subtitle}</p>
      </div>
    </header>

    <div className="relative flex min-h-0 flex-1 flex-col p-3.5 sm:p-4">{children}</div>
  </section>
);

const DemoVideoModal = ({ open, onClose }) => {
  const { t } = useLanguage();
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!open) {
      if (video) {
        video.pause();
        video.currentTime = 0;
      }
      return undefined;
    }
    if (video) {
      video.play().catch(() => {});
    }
    return undefined;
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('dashboard2.demoModalTitle')}
      subtitle={t('dashboard2.demoModalSubtitle')}
      size="xl"
      bodyClassName="p-0"
    >
      <div className="bg-black">
        <video
          ref={videoRef}
          src={DEMO_VIDEO_URL}
          controls
          playsInline
          className="aspect-video w-full bg-black"
        >
          <track kind="captions" />
        </video>
      </div>
    </Modal>
  );
};

const ContactSupportModal = ({ open, onClose }) => {
  const { t } = useLanguage();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('dashboard2.supportModalTitle')}
      subtitle={t('dashboard2.supportModalSubtitle')}
      size="sm"
      bodyClassName="px-5 py-5"
    >
      <div className="space-y-3">
        <a
          href={`tel:${SUPPORT_PHONE.replace(/\s/g, '')}`}
          className="flex items-center gap-3 rounded-[12px] border border-[#f0f2f5] bg-[#f8fafc] px-4 py-3.5 transition-colors hover:bg-[#f1f5f9]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0fdfa]">
            <Phone size={18} className="text-[#0d9488]" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#667781]">{t('dashboard2.supportPhoneLabel')}</p>
            <p className="text-[14px] font-semibold text-[#111b21]">{SUPPORT_PHONE}</p>
          </div>
        </a>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex items-center gap-3 rounded-[12px] border border-[#f0f2f5] bg-[#f8fafc] px-4 py-3.5 transition-colors hover:bg-[#f1f5f9]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff]">
            <Mail size={18} className="text-[#2563eb]" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#667781]">{t('dashboard2.supportEmailLabel')}</p>
            <p className="text-[14px] font-semibold text-[#111b21]">{SUPPORT_EMAIL}</p>
          </div>
        </a>
      </div>
    </Modal>
  );
};

/* ─── Main ─────────────────────────────────────────────────────────────────── */

const Dashboard2 = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [demoVideoOpen, setDemoVideoOpen] = useState(false);
  const [contactSupportOpen, setContactSupportOpen] = useState(false);
  const [helpCenterOpen, setHelpCenterOpen] = useState(false);

  const handleNavigate = useCallback((path) => { if (path) navigate(path); }, [navigate]);

  const welcomeBefore = t('dashboard2.welcomeBefore');
  const welcomeAfter = t('dashboard2.welcomeAfter');

  return (
    <PageWrapper
      title={t('analytics.viewGetStarted')}
      subtitle={t('analytics.getStartedSubtitle')}
      icon={LayoutGrid}
      headerAfterTitle={<DashboardViewSwitcher />}
      contentClass="relative"
    >
      <style>{`
        @keyframes d2-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes d2-float-slow {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-4px) translateX(2px); }
        }
        @keyframes d2-pulse-soft {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        .d2-float { animation: d2-float 4.5s ease-in-out infinite; }
        .d2-float-slow { animation: d2-float-slow 7s ease-in-out infinite; }
        .d2-pulse-soft { animation: d2-pulse-soft 3s ease-in-out infinite; }
      `}</style>
      <div className="flex h-full min-h-0 flex-col overflow-y-auto" style={{ background: PAGE_BG }}>
        <div className="flex flex-col gap-5 p-4 sm:gap-6 sm:p-5">

          {/* ── Hero ─────────────────────────────────────────────────────── */}
          <section
            className={`relative overflow-hidden ${SURFACE.hero}`}
            style={{ background: 'linear-gradient(105deg, #dbeafe 0%, #eef2ff 42%, #f5f3ff 78%, #faf5ff 100%)' }}
          >
            <HeroDecorBg />

            {/* Desktop robot: pinned to section top/bottom — does not affect section height */}
            <div
              className="pointer-events-none absolute inset-y-0 left-[32%] z-[2] hidden w-[20%] items-center justify-center lg:flex xl:left-[30%] xl:w-[22%]"
              aria-hidden
            >
              <RobotIllustration className="h-full w-auto max-w-none" />
            </div>

            <div className="relative z-[1] flex flex-col gap-2 px-4 py-2.5 sm:px-5 sm:py-3 lg:flex-row lg:items-stretch lg:gap-0 lg:px-6 lg:py-3">
              {/* Left — welcome copy + CTAs */}
              <div className="flex min-w-0 flex-col justify-center gap-0 lg:w-[34%] lg:shrink-0 xl:w-[32%]">
                <h1 className="text-[17px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0f172a] sm:text-[19px] xl:text-[20px]">
                  {welcomeBefore ? <>{welcomeBefore}{' '}</> : null}
                  <BrandGradient />
                  {welcomeAfter || null}
                </h1>
                <p className="mt-0.5 max-w-[360px] text-[12px] leading-[1.4] text-[#64748b] sm:mt-1 sm:text-[13px]">
                  {t('dashboard2.welcomeSubtitle')}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-2.5">
                  <button
                    type="button"
                    onClick={() => handleNavigate('/dashboard/dashboard-view')}
                    className="group inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-gradient-to-r from-[#3b82f6] to-[#2563eb] px-3 text-[11px] font-semibold text-white shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(37,99,235,0.38)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:text-[12px]"
                  >
                    <LayoutGrid size={12} strokeWidth={2.5} className="transition-transform group-hover:rotate-12" />
                    {t('dashboard2.personalisedOverview')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoVideoOpen(true)}
                    className="inline-flex h-7 items-center gap-1.5 rounded-[8px] border border-white/80 bg-white/75 px-3 text-[11px] font-semibold text-[#1e293b] shadow-[0_1px_4px_rgba(15,23,42,0.05)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_2px_8px_rgba(15,23,42,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:text-[12px]"
                  >
                    <CirclePlay size={12} strokeWidth={2.5} className="text-[#2563eb]" />
                    {t('dashboard2.watchDemo')}
                  </button>
                </div>
              </div>

              {/* Spacer reserves room for the absolute robot */}
              <div className="hidden w-[20%] shrink-0 lg:block xl:w-[22%]" aria-hidden />

              {/* Right — Why GrovIT */}
              <div className="relative min-w-0 flex-1">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 z-[2] flex w-[120px] items-stretch justify-center sm:w-[140px] lg:hidden"
                  aria-hidden
                >
                  <RobotIllustration className="h-full w-auto max-w-full" />
                </div>
                <div className="pl-[112px] sm:pl-[130px] lg:pl-0">
                  <WhyGrovitCard />
                </div>
              </div>
            </div>
          </section>

          {/* ── 4 steps ────────────────────────────────────────────────── */}
          <section className="relative">
            <h2 className="mb-3 text-[13px] font-semibold tracking-[-0.01em] text-[#64748b] sm:text-[14px]">
              {t('dashboard2.stepsHeading')}
            </h2>

            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:flex lg:items-stretch lg:gap-0">
              {ONBOARDING_STEPS.map((step, i) => (
                <React.Fragment key={step.step}>
                  <StepCard step={step} onAction={handleNavigate} />
                  {i < ONBOARDING_STEPS.length - 1 && <StepArrow />}
                </React.Fragment>
              ))}
            </div>
          </section>

          {/* ── Bottom row: Quick actions wider + Explore + Resources ─── */}
          <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-4">
            <Panel
              title={t('dashboard2.quickActionsTitle')}
              subtitle={t('dashboard2.quickActionsSubtitle')}
              className="lg:col-span-5 xl:col-span-5"
            >
              <div className="grid h-full flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-2.5">
                {QUICK_ACTIONS.map((action) => (
                  <QuickActionTile key={action.labelKey} action={action} onClick={handleNavigate} />
                ))}
              </div>
            </Panel>

            <Panel
              title={t('dashboard2.exploreTitle')}
              subtitle={t('dashboard2.exploreSubtitle')}
              className="lg:col-span-4 xl:col-span-4"
            >
              <nav aria-label={t('dashboard2.exploreAria')} className="flex flex-1 flex-col gap-2.5">
                {EXPLORE_ITEMS.map((item) => (
                  <ListRow key={item.titleKey} item={item} onNavigate={handleNavigate} />
                ))}
              </nav>
            </Panel>

            <Panel
              title={t('dashboard2.resourcesTitle')}
              subtitle={t('dashboard2.resourcesSubtitle')}
              className="lg:col-span-3 xl:col-span-3"
            >
              <nav aria-label={t('dashboard2.resourcesAria')} className="flex flex-1 flex-col gap-2.5">
                {RESOURCE_ITEMS.map((item) => (
                  <ListRow
                    key={item.titleKey}
                    item={item}
                    onNavigate={handleNavigate}
                    onDemoVideo={() => setDemoVideoOpen(true)}
                    onContactSupport={() => setContactSupportOpen(true)}
                    onHelpCenter={() => setHelpCenterOpen(true)}
                  />
                ))}
              </nav>
            </Panel>
          </section>

          {/* ── Footer note ────────────────────────────────────────────── */}
          <section
            className={`relative overflow-hidden ${SURFACE.footer}`}
            style={{ background: 'linear-gradient(105deg, #eff6ff 0%, #f8fafc 55%, #f5f3ff 100%)' }}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 50% 120% at 0% 50%, rgba(147,197,253,0.22) 0%, transparent 55%), radial-gradient(ellipse 40% 100% at 100% 50%, rgba(196,181,253,0.14) 0%, transparent 50%)',
              }}
              aria-hidden
            />
            <div className="relative flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 items-start gap-3 sm:items-center">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3b82f6] to-[#6366f1] shadow-[0_2px_8px_rgba(37,99,235,0.25)]">
                  <Trophy size={16} className="text-white" strokeWidth={2.25} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold tracking-[-0.01em] text-[#0f172a] sm:text-[14px]">
                    {t('dashboard2.footerTitle')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-[1.45] text-[#64748b] sm:text-[12px]">
                    {t('dashboard2.footerSubtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleNavigate('/dashboard/meta-onboarding')}
                className="group inline-flex h-8 shrink-0 items-center justify-center gap-1 self-start rounded-[9px] border border-[#dbeafe] bg-white/80 px-3 text-[11px] font-semibold text-[#2563eb] shadow-[0_1px_4px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#bfdbfe] hover:bg-white hover:shadow-[0_3px_10px_rgba(37,99,235,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] sm:self-auto sm:text-[12px]"
              >
                {t('dashboard2.footerCta')}
                <ChevronRight size={13} strokeWidth={2.5} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </section>

          <div className="h-16 shrink-0" aria-hidden />
        </div>

        <DemoVideoModal open={demoVideoOpen} onClose={() => setDemoVideoOpen(false)} />
        <ContactSupportModal open={contactSupportOpen} onClose={() => setContactSupportOpen(false)} />
        <HelpCenterModal open={helpCenterOpen} onClose={() => setHelpCenterOpen(false)} />
      </div>
    </PageWrapper>
  );
};

export default Dashboard2;
