import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Lock, ArrowRight, Diamond, AlertTriangle, ShoppingBag, Sparkles, Mail, BarChart3, MessageSquare } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AppSidebar, AppTopNav } from '../SidebarNext';
import { RAIL_LABEL_KEYS } from '../SidebarNext/IconRail';
import { useLanguage } from '../../i18n';
import { EntitlementsProvider, useEntitlements } from '../../context/EntitlementsContext.jsx';
import { AddonPaymentSuccessProvider } from '../../context/AddonPaymentSuccessContext.jsx';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { ensureTenantConfigurationLoaded } from '../../stores/tenantDefaultsStore.js';
import { useToast } from '../shared/Toast';
import CatalogModuleUpgradeModal from '../Catalog/CatalogModuleUpgradeModal.jsx';
import EmailModuleUpgradeModal from '../Email/EmailModuleUpgradeModal.jsx';
import SmsModuleUpgradeModal from '../SMS/SmsModuleUpgradeModal.jsx';
import AdvancedAnalyticsModuleUpgradeModal from '../Marketing/AdvancedAnalyticsModuleUpgradeModal.jsx';
import { isAllContactsPath } from '../AllContacts/constants/routes';
import { isGetNewContactsPath } from '../GetNewContacts/constants/routes';
import { PageHeaderLeadProvider } from './PageHeaderLeadContext';
import { syncAppViewportHeight } from '../../utils/appViewportHeight.js';

const DashboardLayoutContent = ({ children, currentPage, setCurrentPage }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { pathname: location } = useLocation();

  useEffect(() => {
    ensureTenantConfigurationLoaded().catch(() => {
      /* static / last-known defaults remain in the store */
    });
  }, []);

  const getInitialPrimary = () => {
    if (location.includes('/dashboard/dashboard-view')) return 'Dashboard';
    // Billing is top-nav only — do not highlight Settings in the sidebar rail
    if (
      location.includes('/dashboard/billing') ||
      location.includes('/dashboard/meta-onboarding') ||
      location.includes('/dashboard/payment-return')
    ) return '';
    if (location.includes('/dashboard/reviews') || location.includes('/dashboard/request-flow') || location.includes('/dashboard/management') || location.includes('/dashboard/sharing')) return 'Reviews';
    if (location.includes('/dashboard/content')) return 'Content';
    if (location.includes('/dashboard/client-chat') || location.includes('/dashboard/customer-management')) return 'ClientChat';
    if (location.includes('/dashboard/booking') || location.includes('/dashboard/calendar') || location.includes('/dashboard/manual-booking') || location.includes('/dashboard/schedule-management') || location.includes('/dashboard/reschedule') || location.includes('/dashboard/live') || location.includes('/dashboard/details') || location.includes('/dashboard/create')) return 'Booking';
    if (location.includes('/dashboard/analytics')) return 'Analytics';
    if (location.includes('/dashboard/orders/catalogue3') || location.includes('/dashboard/orders/catalogue2')) return 'Catalogue';
    if (location.includes('/dashboard/orders/catalogue')) return 'Catalogue';
    if (location.includes('/dashboard/ai-insights')) return 'AI Insights';
    if (location.includes('/dashboard/ai-design-studio')) return 'AI_Design_Studio';
    if (location.includes('/dashboard/profile') || location.includes('/dashboard/users') || location.includes('/dashboard/pricing')) return 'Settings';
    if (location.includes('/dashboard/ctwa')) return 'MetaAds';
    if (location.includes('/dashboard/email')) return 'Email';
    if (location.includes('/dashboard/sms')) return 'SMS';
    if (isAllContactsPath(location) || isGetNewContactsPath(location)) return 'ClientChat';
    if (location.includes('/dashboard/chatbot')) return 'GrovBot';
    if (location.includes('/dashboard/template') || location.includes('/dashboard/campaign') || location.includes('/dashboard/whatsapp')) return 'WhatsApp';
    return 'Dashboard';
  };

  const { entitlements, refresh } = useEntitlements();
  const toast = useToast();
  const [activePrimary, setActivePrimary] = useState(getInitialPrimary());

  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showRbacModal, setShowRbacModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [targetModule, setTargetModule] = useState('');
  const pageHeaderLeadRef = useRef(null);
  const pageHeaderLeadApi = useMemo(() => ({ leadSlotRef: pageHeaderLeadRef }), []);

  useLayoutEffect(() => {
    syncAppViewportHeight();
  }, [location]);

  const handleLockedClick = (target) => {
    const moduleId = typeof target === 'object' && target ? target.id : null;
    const moduleName = typeof target === 'object' && target ? target.label : target;
    const reason = typeof target === 'object' && target ? target.reason : null;

    if (reason === 'rbac') {
      setTargetModule(moduleName || '');
      setShowRbacModal(true);
      return;
    }

    if (moduleId === 'Catalogue') {
      setShowCatalogModal(true);
      return;
    }

    if (moduleId === 'Email') {
      setShowEmailModal(true);
      return;
    }

    if (moduleId === 'SMS') {
      setShowSmsModal(true);
      return;
    }

    if (moduleId === 'Analytics') {
      setShowAnalyticsModal(true);
      return;
    }

    setTargetModule(moduleName || '');
    setShowPremiumModal(true);
  };

  React.useEffect(() => {
    const primary = getInitialPrimary();
    if (primary !== activePrimary) setActivePrimary(primary);
  }, [location]);

  const handlePrimaryChange = (newPrimary) => {
    if (newPrimary === activePrimary) return;
    setActivePrimary(newPrimary);
  };

  return (
    <div className="app-shell bg-[#f0f2f5] font-sans text-[#111b21]">
      <AppSidebar
        activePrimary={activePrimary}
        onPrimaryChange={handlePrimaryChange}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        entitlements={entitlements}
        onLockedClick={handleLockedClick}
      />

      <main className="app-shell__main bg-[#f0f2f5] transition-all duration-300">
        {/* Single quiet SaaS chrome bar — title left, account right */}
        <header className="app-shell__chrome z-40 flex items-stretch border-b border-slate-200/90 bg-white">
          <div
            ref={pageHeaderLeadRef}
            className="flex min-w-0 flex-1 items-stretch overflow-visible"
          />
          <div className="flex shrink-0 items-center pl-2 pr-3 md:pl-3 md:pr-4">
            <AppTopNav />
          </div>
        </header>

        <PageHeaderLeadProvider value={pageHeaderLeadApi}>
          <div className="app-shell__content bg-[#f0f2f5]">
          {(() => {
            const moduleAccessMap = {
              Reviews:            'REVIEWS_MANAGEMENT',
              Content:            'CONTENT_MANAGEMENT',
              Booking:            'BOOKINGS_MANAGEMENT',
              ClientChat:            'BOOKINGS_MANAGEMENT',
              WhatsApp:           'WHATSAPP_MARKETING',
              Campaigns:          'WHATSAPP_MARKETING',
              Marketing:          'WHATSAPP_MARKETING',
              Template:           'WHATSAPP_MARKETING',
              Campaign:           'WHATSAPP_MARKETING',
              Grov_Bot:             'WHATSAPP_MARKETING',
              Email:              'EMAIL_MARKETING',
              SMS:                'SMS_MARKETING',
              Analytics:          'ADVANCE_ANALYTICS',
              Catalogue:          'CATALOG_MANAGEMENT',
              CTWA:               'WHATSAPP_MARKETING',
            };

            const requiredCode = moduleAccessMap[activePrimary];
            const isLocked = Array.isArray(entitlements) &&
                             requiredCode &&
                             !entitlements.some((e) => e.accessCode === requiredCode && e.isEnabled === true);

            if (isLocked) {
              if (activePrimary === 'Analytics') {
                return (
                  <div className="flex flex-col items-center justify-center h-full gap-6 px-6 sm:px-8 text-center">
                    <div className="w-[88px] h-[88px] rounded-[28px] bg-gradient-to-br from-[#ecfdf5] via-[#ccfbf1] to-[#99f6e4]/60 border border-[#99f6e4]/70 flex items-center justify-center shadow-[0_12px_32px_-10px_rgba(20,184,166,0.35)]">
                      <BarChart3 size={38} className="text-[#0f766e]" strokeWidth={1.7} />
                    </div>
                    <div className="max-w-md">
                      <h2 className="typo-h2 text-slate-900 mb-2">
                        {t('layout.analyticsModule.lockedTitle', 'Advanced Analytics awaits your data')}
                      </h2>
                      <p className="typo-body text-[#667781] leading-relaxed">
                        {t(
                          'layout.analyticsModule.lockedDesc',
                          'Unlock Advanced Analytics to measure campaign performance, track engagement, and optimize your marketing ROI.',
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAnalyticsModal(true)}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#0f766e] text-white px-7 py-3.5 rounded-lg font-semibold text-sm shadow-[0_8px_24px_-6px_rgba(20,184,166,0.55)] hover:from-[#115e59] hover:via-[#0f766e] hover:to-[#115e59] transition-all active:scale-[0.98]"
                    >
                      <Sparkles size={16} strokeWidth={2.2} />
                      {t('layout.analyticsModule.lockedCta', 'Unlock Advanced Analytics')}
                    </button>
                  </div>
                );
              }

              if (activePrimary === 'Email') {
                return (
                  <div className="flex flex-col items-center justify-center h-full gap-6 px-6 sm:px-8 text-center">
                    <div className="w-[88px] h-[88px] rounded-[28px] bg-gradient-to-br from-[#f5f3ff] via-[#ede9fe] to-[#ddd6fe]/60 border border-[#ddd6fe]/70 flex items-center justify-center shadow-[0_12px_32px_-10px_rgba(124,58,237,0.35)]">
                      <Mail size={38} className="text-[#7c3aed]" strokeWidth={1.7} />
                    </div>
                    <div className="max-w-md">
                      <h2 className="typo-h2 text-slate-900 mb-2">
                        {t('layout.emailModule.lockedTitle', 'Email Marketing is ready for you')}
                      </h2>
                      <p className="typo-body text-[#667781] leading-relaxed">
                        {t(
                          'layout.emailModule.lockedDesc',
                          'Unlock Email Marketing to create templates, send campaigns, and reach clients directly in their inbox.',
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEmailModal(true)}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-[#7c3aed] via-[#8b5cf6] to-[#7c3aed] text-white px-7 py-3.5 rounded-lg font-semibold text-sm shadow-[0_8px_24px_-6px_rgba(124,58,237,0.55)] hover:from-[#6d28d9] hover:via-[#7c3aed] hover:to-[#6d28d9] transition-all active:scale-[0.98]"
                    >
                      <Sparkles size={16} strokeWidth={2.2} />
                      {t('layout.emailModule.lockedCta', 'Unlock Email Marketing')}
                    </button>
                  </div>
                );
              }

              if (activePrimary === 'SMS') {
                return (
                  <div className="flex flex-col items-center justify-center h-full gap-6 px-6 sm:px-8 text-center">
                    <div className="w-[88px] h-[88px] rounded-[28px] bg-gradient-to-br from-[#eff6ff] via-[#dbeafe] to-[#bfdbfe]/60 border border-[#bfdbfe]/70 flex items-center justify-center shadow-[0_12px_32px_-10px_rgba(29,78,216,0.35)]">
                      <MessageSquare size={38} className="text-[#1d4ed8]" strokeWidth={1.7} />
                    </div>
                    <div className="max-w-md">
                      <h2 className="typo-h2 text-slate-900 mb-2">
                        {t('layout.smsModule.lockedTitle', 'SMS Marketing is ready for you')}
                      </h2>
                      <p className="typo-body text-[#667781] leading-relaxed">
                        {t(
                          'layout.smsModule.lockedDesc',
                          'Unlock SMS Marketing to import DLT templates, send campaigns, and reach clients instantly on their phones.',
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSmsModal(true)}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1d4ed8] text-white px-7 py-3.5 rounded-lg font-semibold text-sm shadow-[0_8px_24px_-6px_rgba(29,78,216,0.55)] hover:from-[#1e40af] hover:via-[#1d4ed8] hover:to-[#1e40af] transition-all active:scale-[0.98]"
                    >
                      <Sparkles size={16} strokeWidth={2.2} />
                      {t('layout.smsModule.lockedCta', 'Unlock SMS Marketing')}
                    </button>
                  </div>
                );
              }

              if (activePrimary === 'Catalogue') {
                return (
                  <div className="flex flex-col items-center justify-center h-full gap-6 px-6 sm:px-8 text-center">
                    <div className="w-[88px] h-[88px] rounded-[28px] bg-gradient-to-br from-[#eff6ff] via-[#dbeafe] to-[#bfdbfe]/60 border border-[#bfdbfe]/70 flex items-center justify-center shadow-[0_12px_32px_-10px_rgba(29,78,216,0.35)]">
                      <ShoppingBag size={38} className="text-[#1d4ed8]" strokeWidth={1.7} />
                    </div>
                    <div className="max-w-md">
                      <h2 className="typo-h2 text-slate-900 mb-2">
                        {t('layout.catalogModule.lockedTitle', 'Your Service Catalogue is ready to go live')}
                      </h2>
                      <p className="typo-body text-[#667781] leading-relaxed">
                        {t(
                          'layout.catalogModule.lockedDesc',
                          'Unlock the Catalogue module to list services, take bookings, and grow revenue — all from one powerful dashboard.',
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCatalogModal(true)}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1d4ed8] text-white px-7 py-3.5 rounded-lg font-semibold text-sm shadow-[0_8px_24px_-6px_rgba(29,78,216,0.55)] hover:from-[#1e40af] hover:via-[#1d4ed8] hover:to-[#1e40af] transition-all active:scale-[0.98]"
                    >
                      <Sparkles size={16} strokeWidth={2.2} />
                      {t('layout.catalogModule.lockedCta', 'Unlock Catalogue')}
                    </button>
                  </div>
                );
              }

              return (
                <div className="flex flex-col items-center justify-center h-full gap-6 px-8 text-center">
                  <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center">
                    <Lock size={36} className="text-slate-400" />
                  </div>
                  <div>
                    <h2 className="typo-h2 text-slate-900 mb-2">{t('layout.moduleLocked')}</h2>
                    <p className="typo-body text-[#667781] max-w-xs leading-relaxed">
                      {t('layout.moduleLockedDesc')}{' '}
                      <strong>
                        {t(RAIL_LABEL_KEYS[activePrimary] || '', activePrimary)}
                      </strong>
                      . {t('layout.upgradeSubscription')}
                    </p>
                  </div>
                  <button
                    onClick={() => { handlePrimaryChange('Settings'); setCurrentPage('pricing'); }}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold text-sm shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
                  >
                    {t('layout.viewPlans')} <ArrowRight size={16} />
                  </button>
                </div>
              );
            }

            if (activePrimary === 'Booking') {
              const karmeqId = getAuthItem('karmeq_id');
              if (!karmeqId) {
                return (
                  <div className="flex flex-col items-center justify-center h-full gap-8 px-8 text-center bg-slate-50/50">
                    <div className="w-24 h-24 rounded-full bg-amber-100 flex items-center justify-center relative">
                      <div className="absolute inset-0 bg-amber-400/20 rounded-full animate-ping" />
                      <AlertTriangle size={48} className="text-amber-600 relative z-10" />
                    </div>
                    <div className="max-w-md">
                      <h2 className="typo-h1 text-slate-900 mb-4 uppercase tracking-tight">
                        {t('layout.servicesDisabled')}
                      </h2>
                      <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-xl shadow-amber-50 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
                        <p className="typo-body text-slate-700 font-bold leading-relaxed">
                          {t('layout.enableKarmeqId')}
                        </p>
                      </div>
                      <p className="typo-body text-slate-500 mt-6 font-medium">
                        {t('layout.contactAdmin')}
                      </p>
                    </div>
                  </div>
                );
              }
            }

            return children;
          })()}
          </div>
        </PageHeaderLeadProvider>
      </main>

      {/* Premium Upgrade Modal */}
      <AnimatePresence>
        {showPremiumModal && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPremiumModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-md rounded-[40px] shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-10 flex flex-col items-center text-center">
                <h2 className="typo-display text-slate-900 mb-8">{t('layout.premiumFeature')}</h2>

                <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center mb-8 relative">
                  <div className="absolute inset-0 bg-amber-400/20 rounded-full animate-ping" />
                  <Diamond size={48} className="text-amber-500 relative z-10" fill="currentColor" />
                </div>

                <div className="space-y-4 mb-10">
                  <p className="typo-h3 text-slate-900">
                    <span className="text-blue-600">{targetModule}</span>{' '}
                    {t('layout.isPremiumTool')}
                  </p>
                  <p className="typo-body text-slate-500 leading-relaxed">
                    {t('layout.upgradePlanNow')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full">
                  <button
                    onClick={() => setShowPremiumModal(false)}
                    className="px-6 py-4 bg-slate-100 text-slate-600 rounded-lg font-black hover:bg-slate-200 transition-all active:scale-95"
                  >
                    {t('layout.notNow')}
                  </button>
                  <button
                    onClick={() => {
                      setShowPremiumModal(false);
                      handlePrimaryChange('Settings');
                      setCurrentPage('pricing');
                    }}
                    className="px-6 py-4 bg-blue-600 text-white rounded-lg font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95"
                  >
                    {t('layout.upgradeNow')}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RBAC Access Denied Modal */}
      <AnimatePresence>
        {showRbacModal && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRbacModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-md rounded-[40px] shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-10 flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                  <Lock size={36} className="text-slate-400" />
                </div>

                <h2 className="typo-display text-slate-900 mb-4">
                  {t('layout.rbacAccessDenied.title', 'Access Restricted')}
                </h2>

                <p className="typo-body text-slate-500 leading-relaxed mb-2">
                  {t(
                    'layout.rbacAccessDenied.message',
                    'You are not allowed to access this module.',
                  )}
                </p>
                <p className="typo-body text-slate-500 leading-relaxed mb-8">
                  {t(
                    'layout.rbacAccessDenied.contactAdmin',
                    'To get its access please contact your admin.',
                  )}
                </p>

                {targetModule && (
                  <p className="typo-body-sm text-slate-400 mb-6">
                    {t('layout.rbacAccessDenied.moduleLabel', 'Module')}:{' '}
                    <span className="font-semibold text-slate-600">{targetModule}</span>
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setShowRbacModal(false)}
                  className="w-full px-6 py-4 bg-blue-600 text-white rounded-lg font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95"
                >
                  {t('layout.rbacAccessDenied.ok', 'OK')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CatalogModuleUpgradeModal
        open={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        onUnlocked={async () => {
          setShowCatalogModal(false);
          await refresh();
          navigate('/dashboard/orders/catalogue3', { replace: true });
        }}
      />

      <EmailModuleUpgradeModal
        open={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        onUnlocked={async () => {
          setShowEmailModal(false);
          await refresh();
          navigate('/dashboard/email/templates', { replace: true });
        }}
      />

      <SmsModuleUpgradeModal
        open={showSmsModal}
        onClose={() => setShowSmsModal(false)}
        onUnlocked={async () => {
          setShowSmsModal(false);
          await refresh();
          navigate('/dashboard/sms/templates', { replace: true });
        }}
      />

      <AdvancedAnalyticsModuleUpgradeModal
        open={showAnalyticsModal}
        onClose={() => setShowAnalyticsModal(false)}
        onUnlocked={async () => {
          setShowAnalyticsModal(false);
          await refresh();
          navigate('/dashboard/analytics/overview', { replace: true });
        }}
      />
    </div>
  );
};

const DashboardLayout = (props) => (
  <EntitlementsProvider>
    <AddonPaymentSuccessProvider>
      <DashboardLayoutContent {...props} />
    </AddonPaymentSuccessProvider>
  </EntitlementsProvider>
);

export default DashboardLayout;
