import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  Lock,
  LogOut,
  RefreshCw,
  Settings,
  User,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import bookingService, { findBookingRowById } from '../../services/bookingService';
import notificationService from '../../services/notificationService';
import tenantService from '../../services/tenantService';
import { Avatar, brandScale } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { usePremiumLanguageAddon } from '../../hooks/usePremiumLanguageAddon.js';
import { usePortalPopover } from '../../hooks/usePortalPopover.js';
import LanguageFeatureUpgradeModal from './LanguageFeatureUpgradeModal.jsx';
import PremiumProBadge from '../shared/PremiumProBadge.jsx';
import {
  getAuthItem,
  getStoredBusiness,
  setAuthItem,
} from '../../utils/authSessionStorage.js';
import authService from '../../services/authService';
import FacebookIcon from '../MetaOnboarding/FacebookIcon.jsx';

const LANGUAGE_META = {
  en: { flagCode: 'us', label: 'English', nativeName: 'English' },
  hi: { flagCode: 'in', label: 'Hindi', nativeName: 'हिन्दी' },
  pt: { flagCode: 'br', label: 'Portuguese', nativeName: 'Português' },
  es: { flagCode: 'es', label: 'Spanish', nativeName: 'Español' },
};

const getFlagSrc = (flagCode) => `https://flagcdn.com/w40/${flagCode}.png`;

const formatDisplayRole = (role) => {
  if (typeof role !== 'string') return '';
  const trimmed = role.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

const toInitials = (name) =>
  String(name || '')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const menuItemClass =
  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors text-slate-700 hover:bg-slate-50';

/**
 * Minimal SaaS topnav: notifications + language + account.
 * Billing, Meta, settings live inside the account menu.
 */
const AppTopNav = () => {
  const navigate = useNavigate();
  const { t, language, setLanguage, languages } = useLanguage();
  const toast = useToast();
  const {
    isLanguageUnlocked,
    startPremiumLanguagePayment,
    paymentProcessing: langPaymentProcessing,
    paymentError: langPaymentError,
    clearPaymentError: clearLangPaymentError,
    isPremiumLanguageCode,
  } = usePremiumLanguageAddon(toast);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRootRef = useRef(null);
  const langRootRef = useRef(null);
  const profileRootRef = useRef(null);
  const notifPanelId = useId();
  const langPanelId = useId();
  const profilePanelId = useId();
  const notifPos = usePortalPopover({
    open: isNotifOpen,
    onOpenChange: setIsNotifOpen,
    panelId: notifPanelId,
    rootRef: notifRootRef,
    panelWidth: 360,
    align: 'right',
  });
  const langPos = usePortalPopover({
    open: isLangOpen,
    onOpenChange: setIsLangOpen,
    panelId: langPanelId,
    rootRef: langRootRef,
    panelWidth: 224,
    align: 'right',
  });
  const profilePos = usePortalPopover({
    open: isProfileOpen,
    onOpenChange: setIsProfileOpen,
    panelId: profilePanelId,
    rootRef: profileRootRef,
    panelWidth: 224,
    align: 'right',
  });
  const [premiumModalLang, setPremiumModalLang] = useState(null);
  const [notifications, setNotifications] = useState(0);
  const [notifItems, setNotifItems] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState('');
  const [userData, setUserData] = useState(() => {
    try {
      const stored = getAuthItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [businessData, setBusinessData] = useState(() => getStoredBusiness());

  useEffect(() => {
    const storedUser = getAuthItem('user');
    if (storedUser) {
      try {
        setUserData(JSON.parse(storedUser));
      } catch {
        setUserData(null);
      }
    }

    const storedBusiness = getStoredBusiness();
    if (storedBusiness) setBusinessData(storedBusiness);

    const syncTenant = async () => {
      try {
        const res = await tenantService.getBusinessAccount();
        if (res?.responseCode !== '00' || !res?.data) return;
        const tenant = Array.isArray(res.data) ? res.data[0] : res.data;
        if (!tenant || typeof tenant !== 'object') return;
        setAuthItem('business', JSON.stringify(tenant));
        setBusinessData(tenant);
      } catch {
        /* keep session value */
      }
    };

    if (!storedBusiness?.tenant_name) syncTenant();

    const fetchData = async () => {
      try {
        const unreadRes = await notificationService.fetchUnreadCount();
        setNotifications(Number(unreadRes?.data?.unreadCount) || 0);
      } catch {
        setNotifications(0);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  // Outside-click dismiss is handled by usePortalPopover for each menu.

  const handleLogout = () => {
    // Revokes the session on the server; a Finance / Pandit Sathi session also signs out there.
    authService.logout();
  };

  const userDisplayName = userData?.fullName || userData?.full_name || userData?.name || 'User';
  const tenantDisplayName =
    businessData?.tenant_name ||
    businessData?.tenantName ||
    businessData?.legal_name ||
    'Business';
  const displayRole = formatDisplayRole(userData?.role);
  const tenantInitials = toInitials(tenantDisplayName);
  const userInitials = toInitials(userDisplayName);
  const currentLangMeta = LANGUAGE_META[language] || LANGUAGE_META.en;
  const unreadDot = notifications > 0;

  const tt = (key, fallback) => {
    const v = t(key);
    if (!v || v === key) return fallback;
    return v;
  };

  const formatWhen = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  };

  const loadNotifications = async () => {
    try {
      setNotifError('');
      setNotifLoading(true);
      const res = await notificationService.fetchMyNotifications({ limit: 20, offset: 0 });
      if (res?.notModified) return;
      const list = res?.data?.notifications ?? [];
      setNotifItems(Array.isArray(list) ? list : []);
      if (res?.data?.unreadCount !== undefined) {
        setNotifications(Number(res.data.unreadCount) || 0);
      }
    } catch (e) {
      setNotifError(e?.message || 'Failed to load notifications');
    } finally {
      setNotifLoading(false);
    }
  };

  const markSeen = async (n) => {
    const id = n?.id;
    if (!id || n?.isSeen) return;

    setNotifItems((prev) =>
      prev.map((x) => (x?.id === id ? { ...x, isSeen: true, seenAt: new Date().toISOString() } : x)),
    );
    setNotifications((c) => Math.max(0, c - 1));
    try {
      await notificationService.markNotificationSeen(id);
      const unreadRes = await notificationService.fetchUnreadCount();
      setNotifications(Number(unreadRes?.data?.unreadCount) || 0);
    } catch {
      setNotifItems((prev) => prev.map((x) => (x?.id === id ? { ...x, isSeen: false, seenAt: null } : x)));
      const unreadRes = await notificationService.fetchUnreadCount();
      setNotifications(Number(unreadRes?.data?.unreadCount) || 0);
    }
  };

  const openNotification = async (n) => {
    const parseBookingIdFromActionUrl = (url) => {
      if (!url || typeof url !== 'string') return null;
      const m = url.match(/^\/bookings\/(\d+)(?:\/)?$/);
      if (!m) return null;
      const id = Number(m[1]);
      return Number.isFinite(id) ? id : null;
    };

    const bookingId = n?.metadata?.bookingId ?? parseBookingIdFromActionUrl(n?.actionUrl);
    if (bookingId != null && bookingId !== '') {
      try {
        const res = await bookingService.fetchAppointments();
        if (res?.status === 0 && res?.data?.bookings) {
          const row = findBookingRowById(res.data.bookings, bookingId);
          if (row) {
            setIsNotifOpen(false);
            navigate('/dashboard/details', { state: { booking: row } });
            return;
          }
        }
      } catch {
        /* fall through */
      }
    }

    const actionUrl = typeof n?.actionUrl === 'string' ? n.actionUrl.trim() : '';
    if (actionUrl && !actionUrl.startsWith('/bookings/')) {
      setIsNotifOpen(false);
      navigate(actionUrl);
      return;
    }

    setIsNotifOpen(false);
    navigate('/dashboard/booking');
  };

  const notifHeaderLabel = useMemo(() => {
    if (notifications > 0) return `${notifications} unread`;
    return 'All caught up';
  }, [notifications]);

  const go = (path) => {
    setIsProfileOpen(false);
    setIsLangOpen(false);
    navigate(path);
  };

  const handleLangClick = (lang) => {
    const isPremium = isPremiumLanguageCode(lang);
    const langUnlocked = isLanguageUnlocked(lang);
    if (isPremium && !langUnlocked) {
      clearLangPaymentError();
      setPremiumModalLang(lang);
      setIsProfileOpen(false);
      setIsLangOpen(false);
      return;
    }
    setLanguage(lang);
    setIsLangOpen(false);
  };

  return (
    <>
      <nav
        aria-label={tt('topNav.toolbar', 'Application toolbar')}
        className="flex h-full items-center gap-1"
        role="navigation"
      >
        <div className="mr-1.5 h-5 w-px shrink-0 bg-slate-200" aria-hidden />

        {/* Notifications */}
        <div ref={notifRootRef} className="relative">
          <button
            type="button"
            onClick={async () => {
              setIsNotifOpen((v) => !v);
              setIsProfileOpen(false);
              setIsLangOpen(false);
              if (!isNotifOpen) await loadNotifications();
            }}
            className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              isNotifOpen
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
            title={tt('topNav.notifications', 'Notifications')}
            aria-expanded={isNotifOpen}
            aria-haspopup="dialog"
          >
            <Bell size={18} strokeWidth={1.75} />
            {unreadDot && (
              <span
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full ring-2 ring-white"
                style={{ backgroundColor: brandScale.DEFAULT }}
              />
            )}
          </button>

          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    id={notifPanelId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    style={{
                      position: 'fixed',
                      top: notifPos.top,
                      left: notifPos.left,
                      width: notifPos.width,
                      zIndex: 1600,
                    }}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_-12px_rgba(15,23,42,0.2)]"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <div>
                        <p className="text-[13px] font-semibold text-slate-900">
                          {tt('topNav.notifications', 'Notifications')}
                        </p>
                        <p className="mt-0.5 text-[12px] text-slate-500">
                          {notifications > 0
                            ? `${notifications} ${tt('topNav.unread', 'unread')}`
                            : tt('topNav.allCaughtUp', notifHeaderLabel)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadNotifications}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                        title={tt('common.refresh', 'Refresh')}
                      >
                        <RefreshCw size={14} className={notifLoading ? 'animate-spin' : ''} />
                      </button>
                    </div>

                    <div className="custom-scrollbar max-h-[420px] overflow-y-auto">
                      {notifLoading ? (
                        <div className="space-y-2 p-3">
                          <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                          <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                        </div>
                      ) : notifError ? (
                        <div className="p-4">
                          <p className="text-[13px] font-medium text-rose-600">{notifError}</p>
                        </div>
                      ) : notifItems.length === 0 ? (
                        <div className="px-4 py-10 text-center">
                          <Bell size={22} className="mx-auto text-slate-300" />
                          <p className="mt-3 text-[13px] font-medium text-slate-800">
                            {tt('topNav.notificationsEmptyTitle', 'No notifications')}
                          </p>
                          <p className="mt-1 text-[12px] text-slate-500">
                            {tt('topNav.notificationsEmptyDesc', 'You’ll see updates here.')}
                          </p>
                        </div>
                      ) : (
                        <div className="p-1.5">
                          {notifItems.map((n) => {
                            const seen = Boolean(n?.isSeen);
                            const when = formatWhen(n?.createdAt);
                            return (
                              <button
                                key={n.id}
                                type="button"
                                onClick={async () => {
                                  await markSeen(n);
                                  await openNotification(n);
                                }}
                                className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                  seen ? 'hover:bg-slate-50' : 'bg-slate-50/80 hover:bg-slate-100'
                                }`}
                              >
                                <Avatar name={n?.title || 'N'} size="sm" className="mt-0.5" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="truncate text-[13px] font-medium text-slate-900">
                                      {n?.title || 'Notification'}
                                    </p>
                                    {when && (
                                      <span className="shrink-0 text-[11px] text-slate-400">{when}</span>
                                    )}
                                  </div>
                                  {n?.message && (
                                    <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">
                                      {n.message}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body,
            )}
        </div>

        {/* Language */}
        <div ref={langRootRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsLangOpen((v) => !v);
              setIsProfileOpen(false);
              setIsNotifOpen(false);
            }}
            className={`flex h-9 items-center gap-1.5 rounded-lg pl-1.5 pr-2 transition-colors ${
              isLangOpen
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            title={t('topNav.language')}
            aria-expanded={isLangOpen}
            aria-haspopup="listbox"
          >
            <img
              src={getFlagSrc(currentLangMeta.flagCode)}
              alt={currentLangMeta.label}
              className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
            <span className="hidden text-[12px] font-medium leading-none sm:block">
              {t(`lang.${language}`, currentLangMeta.nativeName)}
            </span>
            <span className="text-[12px] font-medium leading-none sm:hidden">
              {currentLangMeta.label}
            </span>
            <ChevronDown
              size={13}
              strokeWidth={2}
              className={`text-slate-400 transition-transform ${isLangOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {isLangOpen && (
                  <motion.div
                    id={langPanelId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    style={{
                      position: 'fixed',
                      top: langPos.top,
                      left: langPos.left,
                      width: langPos.width,
                      zIndex: 1600,
                    }}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_-12px_rgba(15,23,42,0.2)]"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5">
                      <Globe size={14} className="text-slate-400" />
                      <p className="text-[13px] font-semibold text-slate-800">
                        {t('topNav.selectLanguage')}
                      </p>
                    </div>
                    <div className="space-y-0.5 p-1.5">
                      {languages.map((lang) => {
                        const meta = LANGUAGE_META[lang];
                        const isActive = lang === language;
                        const isPremium = isPremiumLanguageCode(lang);
                        const langUnlocked = isLanguageUnlocked(lang);

                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => handleLangClick(lang)}
                            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              isActive
                                ? 'bg-slate-50 text-[#1d4ed8]'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="relative shrink-0">
                              <img
                                src={getFlagSrc(meta.flagCode)}
                                alt=""
                                className="h-4 w-[22px] rounded-sm object-cover ring-1 ring-slate-200"
                              />
                              {isPremium && !langUnlocked && (
                                <span className="absolute -right-1 -top-1 flex h-3 w-3 items-center justify-center rounded-full bg-[#1d4ed8]">
                                  <Lock size={7} className="text-white" strokeWidth={3} />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-[12px] font-semibold leading-tight">
                                  {meta.label}
                                </p>
                                {isPremium && (
                                  <PremiumProBadge unlocked={langUnlocked} size="sm" showLabel />
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                                {t(`lang.${lang}`, meta.nativeName)}
                              </p>
                            </div>
                            {isActive && (
                              <Check size={14} className="shrink-0 text-[#1d4ed8]" strokeWidth={2.5} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body,
            )}
        </div>

        <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden />

        {/* Account */}
        <div ref={profileRootRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen((v) => !v);
              setIsNotifOpen(false);
              setIsLangOpen(false);
            }}
            className={`flex h-9 max-w-[13rem] items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors md:max-w-[15rem] ${
              isProfileOpen ? 'bg-slate-100' : 'hover:bg-slate-100'
            }`}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
          >
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: brandScale.DEFAULT }}
            >
              <span className="text-[10px] font-semibold tracking-tight">{tenantInitials}</span>
            </div>
            <div className="hidden min-w-0 text-left min-[560px]:block">
              <p className="truncate text-[13px] font-medium leading-tight text-slate-900">
                {tenantDisplayName}
              </p>
              {displayRole ? (
                <p className="mt-px truncate text-[11px] leading-tight text-slate-500">{displayRole}</p>
              ) : null}
            </div>
            <ChevronDown
              size={14}
              strokeWidth={2}
              className={`hidden shrink-0 text-slate-400 transition-transform min-[560px]:block ${
                isProfileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    id={profilePanelId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    style={{
                      position: 'fixed',
                      top: profilePos.top,
                      left: profilePos.left,
                      width: profilePos.width,
                      zIndex: 1600,
                    }}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_-12px_rgba(15,23,42,0.2)]"
                    role="menu"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2.5 border-b border-slate-100 px-3.5 py-2.5">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: brandScale.DEFAULT }}
                      >
                        <span className="text-[11px] font-semibold">{userInitials}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-slate-800">
                          {userDisplayName}
                        </p>
                        {displayRole ? (
                          <p className="truncate text-[11px] text-slate-400">{displayRole}</p>
                        ) : userData?.email ? (
                          <p className="truncate text-[11px] text-slate-400">{userData.email}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-0.5 p-1.5">
                      <button type="button" className={menuItemClass} onClick={() => go('/dashboard/profile')}>
                        <Settings size={15} className="shrink-0 text-slate-400" />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold leading-tight">
                          {t('nav.settings')}
                        </span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => go('/dashboard/billing')}>
                        <CreditCard size={15} className="shrink-0 text-slate-400" />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold leading-tight">
                          {t('topNav.billing')}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={menuItemClass}
                        onClick={() => go('/dashboard/meta-onboarding')}
                      >
                        <FacebookIcon size={15} className="shrink-0 text-[#1d4ed8]" />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold leading-tight">
                          {t('topNav.metaOnboarding')}
                        </span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => go('/dashboard/users')}>
                        <User size={15} className="shrink-0 text-slate-400" />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold leading-tight">
                          {t('topNav.users')}
                        </span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <LogOut size={15} className="shrink-0 text-slate-400" />
                        <span className="text-[12px] font-semibold leading-tight">
                          {t('topNav.logout')}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body,
            )}
        </div>
      </nav>

      <LanguageFeatureUpgradeModal
        open={Boolean(premiumModalLang) && !isLanguageUnlocked(premiumModalLang)}
        langCode={premiumModalLang}
        onClose={() => {
          if (langPaymentProcessing) return;
          setPremiumModalLang(null);
          clearLangPaymentError();
        }}
        onUnlock={() => startPremiumLanguagePayment(premiumModalLang)}
        processing={langPaymentProcessing}
        checkoutError={langPaymentError}
      />
    </>
  );
};

export default AppTopNav;
