import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/shared/Toast';
import { FeedbackPopupProvider } from './components/shared/feedbackPopup';
const DashboardLayout = lazy(() => import('./components/Layout/DashboardLayout'));
const ReviewsDashboard = lazy(() => import('./components/Dashboard/ReviewsDashboard'));
const RequestReviewFlow = lazy(() => import('./components/Dashboard/RequestReviewFlow'));
const ReviewsManagement = lazy(() => import('./components/Dashboard/ReviewsManagement'));
const ReviewSharing = lazy(() => import('./components/Dashboard/ReviewSharing'));
const PaymentReturnPage = lazy(() => import('./components/Dashboard/PaymentReturnPage'));
const ContentDashboard = lazy(() => import('./components/Content/ContentDashboard'));
const ContentEditor = lazy(() => import('./components/Content/ContentEditor'));
const ContentLibrary = lazy(() => import('./components/Content/ContentLibrary'));
const ContentDistribution = lazy(() => import('./components/Content/ContentDistribution'));
const ContentPerformance = lazy(() => import('./components/Content/ContentPerformance'));
const BookingDashboard = lazy(() => import('./components/Booking/BookingDashboard'));
const BookingCalendar = lazy(() => import('./components/Booking/BookingCalendar'));
const ChatLayout = lazy(() => import('./components/Booking/Chat/ChatLayout'));
const LiveSession = lazy(() => import('./components/Booking/LiveSession'));
const SessionDetails = lazy(() => import('./components/Booking/SessionDetails'));
const BookingDetails = lazy(() => import('./components/Booking/BookingDetails'));
const CreateSession = lazy(() => import('./components/Booking/CreateSession'));
const ManualBookingPage = lazy(() => import('./components/Booking/ManualBookingPage'));
const UserProfile = lazy(() => import('./components/Dashboard/UserProfile'));
const RBACUsers = lazy(() => import('./components/Settings/RBACUsers'));
const PricingPlans = lazy(() => import('./components/Pricing/PricingPlans'));
const Login = lazy(() => import('./components/Auth/Login'));
const FinanceCallback = lazy(() => import('./components/Auth/FinanceCallback'));
const Register = lazy(() => import('./components/Auth/Register'));
const OnboardingFlow = lazy(() => import('./components/Onboarding/OnboardingFlow'));
const RegistrationSuccess = lazy(() => import('./components/Onboarding/RegistrationSuccess'));
import ProtectedRoute, { PublicRoute } from './components/Auth/ProtectedRoute';
const InfluencerLogin = lazy(() => import('./influencer/pages/InfluencerLogin'));
const InfluencerDashboard = lazy(() => import('./influencer/pages/InfluencerDashboard'));
import { InfluencerProtectedRoute, InfluencerPublicRoute } from './influencer/components/InfluencerProtectedRoute';
import { getAuthItem } from './utils/authSessionStorage.js';
import { renderDashboardStandalonePage } from './components/Billing/dashboardStandaloneRoutes.jsx';
const MetaOnboardingRoute = lazy(() => import('./components/MetaOnboarding/MetaOnboardingRoute.jsx'));
const CampaignPage = lazy(() => import('./components/Marketing/CampaignPage'));
const WhatsAppCampaignDetailPage = lazy(() => import('./components/Marketing/CampaignDetailPage'));
const CreateTemplate = lazy(() => import('./components/Marketing/CreateTemplate'));
const TemplateStatus = lazy(() => import('./components/Marketing/TemplateStatus'));
const CreateCampaign = lazy(() => import('./components/Marketing/CreateCampaign'));
const ConsentCampaignPage = lazy(() => import('./components/Marketing/ConsentCampaignPage'));
const MessagingSettingsPage = lazy(() => import('./components/Marketing/MessagingSettingsPage'));
const LandingPage = lazy(() => import('./components/Landing/LandingPage'));
const AstrologerToolsPage = lazy(() => import('./components/Landing/AstrologerToolsPage2'));
const PricingPage2 = lazy(() => import('./components/Landing/PricingPage2'));
const ContactPage = lazy(() => import('./components/Landing/ContactPage2'));
import { ALL_CONTACTS_PATH, isAllContactsPath } from './components/AllContacts/constants/routes';
import { GET_NEW_CONTACTS_PATH, isGetNewContactsPath } from './components/GetNewContacts/constants/routes';
const WhatsAppLogs = lazy(() => import('./components/Marketing/WhatsAppLogs'));
const AdvancedAnalytics = lazy(() => import('./components/Marketing/AdvancedAnalytics'));
const OverviewTab = lazy(() => import('./components/Marketing/AdvancedAnalytics/tabs/OverviewTab'));
const CampaignsTab = lazy(() => import('./components/Marketing/AdvancedAnalytics/tabs/CampaignsTab'));
const FunnelTab = lazy(() => import('./components/Marketing/AdvancedAnalytics/tabs/FunnelTab'));
const TemplateTab = lazy(() => import('./components/Marketing/AdvancedAnalytics/tabs/TemplateTab'));
const CombinedAnalyticsPage = lazy(() => import('./components/Marketing/AdvancedAnalytics/combined/CombinedAnalyticsPage'));
const AdvancedAnalytics2Page = lazy(() => import('./components/Marketing/AdvancedAnalytics/AdvancedAnalytics2Page'));
const MessageLogs = lazy(() => import('./components/Marketing/MessageLogs'));
const QrCodesPage = lazy(() => import('./components/Marketing/QrCodes/QrCodesPage'));
const EmailLayout = lazy(() => import('./components/Email/EmailLayout'));
const EmailTemplateList = lazy(() => import('./components/Email/EmailTemplateList'));
const EmailCreateTemplate = lazy(() => import('./components/Email/EmailCreateTemplate'));
const EmailEditTemplate = lazy(() => import('./components/Email/EmailEditTemplate'));
import { AdvancedEmailBuilderPage } from './components/Email/advanced';
const CreateEmailCampaign = lazy(() => import('./components/Email/campaign/CreateEmailCampaign'));
const EmailCampaignListPage = lazy(() => import('./components/Email/campaign/list/EmailCampaignListPage'));
const EmailCampaignDetailPage = lazy(() => import('./components/Email/campaign/list/EmailCampaignDetailPage'));
const EmailLogs = lazy(() => import('./components/Email/EmailLogs'));
const EmailSmtpRoute = lazy(() => import('./components/Email/EmailSmtpRoute'));
const EmailSmtpSetupPage = lazy(() => import('./components/Email/EmailSmtpSetupPage'));
import {
  SmsLayout,
  SmsTemplateList,
  CreateSmsCampaign,
  SmsCampaignListPage,
  SmsLogsPage,
} from './components/SMS';
const FeedbackReview = lazy(() => import('./components/Dashboard/FeedbackReview'));
const CatalogPage = lazy(() => import('./components/Catalog/CatalogPage'));
const CatalogProviderDetailsPage = lazy(() => import('./components/Catalog/CatalogProviderDetailsPage'));
const Catalogue2Page = lazy(() => import('./components/Catalogue2/Catalogue2Page'));
const ServiceDetailsPage = lazy(() => import('./components/Catalogue2/ServiceDetailsPage'));
const ProviderListPage = lazy(() => import('./components/Catalogue2/ProviderListPage'));
const Catalogue3Page = lazy(() => import('./components/Catalogue3/Catalogue3Page'));
const OffersPage = lazy(() => import('./components/Catalogue3/OffersPage'));
const SubServicesPage = lazy(() => import('./components/Catalogue3/SubServicesPage'));
const ProvidersPage = lazy(() => import('./components/Catalogue3/ProvidersPage'));
const VariantsPage = lazy(() => import('./components/Catalogue3/VariantsPage'));
const SoloVariantsPage = lazy(() => import('./components/Catalogue3/SoloVariantsPage'));
const CatalogDesignerPage = lazy(() => import('./components/CatalogueDesigner/CatalogDesignerPage'));
import './App.css';
const BookingMeetings = lazy(() => import('./components/Booking/BookingMeetings'));
const ScheduleManagement = lazy(() => import('./components/Booking/ScheduleManagement'));
const ReschedulePage = lazy(() => import('./components/Booking/ReschedulePage'));
const MiniDashboard = lazy(() => import('./components/Analytics/Dashboard'));
const Dashboard2 = lazy(() => import('./components/Analytics/Dashboard2'));
const Dashboard3 = lazy(() => import('./components/Analytics/Dashboard3'));
const HelpCenter = lazy(() => import('./components/Dashboard/HelpCenter'));
const CreateContent = lazy(() => import('./components/Content/CreateContent'));
const NotificationsPage = lazy(() => import('./components/Notifications/NotificationsPage'));
const TemplateLibrary = lazy(() => import('./components/Whatsapp/TemplateLibrary'));
import { FlowListPage, BuilderPage, AnalyticsPage, SessionsPage } from './components/ChatbotBuilder';
import {
  CtwaLayout,
  AccountOverviewPage,
  CampaignsListPage,
  CampaignDetailPage,
  CreateCampaignPage,
} from './components/CTWA';
import { DesignStudioPage, BrandSettingsPage, HistoryPage } from './components/DesignStudio';
const PrmotoLandingPage = lazy(() => import('./components/PrmotoLanding/Home_Page/Home_Page2'));
const PrmotoWhyPrmotoPage = lazy(() => import('./components/PrmotoLanding/Home_Page/WhyPrmoto'));
const PrmotoCompanyPage = lazy(() => import('./components/PrmotoLanding/Home_Page/Company'));
const PrmotoPartnersPage = lazy(() => import('./components/PrmotoLanding/Home_Page/Partners'));
const PrmotoSolutionsPage = lazy(() => import('./components/PrmotoLanding/Home_Page/Solutions'));
const PrivacyPolicy = lazy(() => import('./components/PrmotoLanding/Home_Page/Legal/PrivacyPolicy'));
const TermsAndConditions = lazy(() => import('./components/PrmotoLanding/Home_Page/Legal/TermsAndConditions'));
const RefundPolicy = lazy(() => import('./components/PrmotoLanding/Home_Page/Legal/RefundPolicy'));
const ClientChatPage = lazy(() => import('./components/ClientChat'));
const AllContactsPage = lazy(() => import('./components/AllContacts'));
const GetNewContactsPage = lazy(() => import('./components/GetNewContacts'));

// Loading Fallback Component
const PageLoader = () => (
  <div style={{
    // 100% alone collapses on public routes (no locked shell height).
    // --app-vh is set early by the viewport helper / index.html script.
    height: '100%',
    minHeight: 'var(--app-vh, 100svh)',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#ffffff',
    overflow: 'hidden',
    boxSizing: 'border-box',
  }}>
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

// ─── Entitlement-based Route Guard ───────────────────────────────────────────
// Reads entitlements from session storage (tab-scoped) on EVERY navigation synchronously.
// Default behavior is BLOCK — only allow if explicitly enabled.
const EntitledRoute = ({ element, moduleCode }) => {
  let entitlements = null;
  try {
    const raw = getAuthItem('entitlements');
    // raw === null: key never set → block
    // raw === '[]': explicitly empty → block
    entitlements = raw !== null ? JSON.parse(raw) : null;
  } catch { entitlements = null; }

  // No moduleCode = always accessible (profile, pricing etc.)
  if (!moduleCode) return element;

  // Not stored or empty array = no active subscription → redirect to profile
  if (!Array.isArray(entitlements) || entitlements.length === 0) {
    return <Navigate to="/dashboard/profile" replace />;
  }

  const hasAccess = entitlements.some(
    e => e.accessCode === moduleCode && e.isEnabled === true
  );

  return hasAccess ? element : <Navigate to="/dashboard/profile" replace />;
};

// ─── Smart default redirect ───────────────────────────────────────────────────
const DefaultRedirect = () => {
  let entitlements = null;
  try {
    const raw = getAuthItem('entitlements');
    entitlements = raw ? JSON.parse(raw) : null;
  } catch { entitlements = null; }

  if (!Array.isArray(entitlements)) return <Navigate to="/dashboard/profile" replace />;

  return <Navigate to="/dashboard/dashboard-view-2" replace />;
};

function App() {
  const navigate = useNavigate();
  const isAuthenticated = !!getAuthItem('accessToken');

  return (
    <ToastProvider>
      <FeedbackPopupProvider>
      <Routes>
       
        <Route path="/feedback-review" element={<FeedbackReview />} />
        {/* Landing Page - Publicly accessible at / */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <DefaultRedirect />
            ) : (
              <Suspense fallback={<PageLoader />}>
                <PrmotoLandingPage />
              </Suspense>
            )
          }
        />
        <Route path="/priviousLanding" element={<LandingPage />} />
        <Route path="/newlandingpage" element={<Navigate to="/" replace />} />
        <Route
          path="/why-grovit"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrmotoWhyPrmotoPage />
            </Suspense>
          }
        />
         <Route
          path="/privacy-policy"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrivacyPolicy />
            </Suspense>
          }
        />

         <Route
          path="/terms-conditions"
          element={
            <Suspense fallback={<PageLoader />}>
              <TermsAndConditions />
            </Suspense>
          }
        />

         <Route
          path="/refund-policy"
          element={
            <Suspense fallback={<PageLoader />}>
              <RefundPolicy />
            </Suspense>
          }
        />
        <Route
          path="/company"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrmotoCompanyPage />
            </Suspense>
          }
        />
        <Route
          path="/partners"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrmotoPartnersPage />
            </Suspense>
          }
        />
        <Route
          path="/solutions"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrmotoSolutionsPage />
            </Suspense>
          }
        />

        <Route path="/pricing" element={<PricingPage2 />} />
        <Route path="/advisor-tools" element={<AstrologerToolsPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Public Auth Routes */}
        {/* Outside PublicRoute: someone already signed in to Grovit may arrive here from Finance */}
        <Route path="/auth/finance/callback" element={<FinanceCallback />} />
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* ── Influencer Module (fully isolated) ─────────────────── */}
        <Route element={<InfluencerPublicRoute />}>
          <Route path="/influencer/login" element={<InfluencerLogin />} />
        </Route>
        <Route element={<InfluencerProtectedRoute />}>
          <Route path="/influencer/dashboard" element={<InfluencerDashboard />} />
        </Route>

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/onboarding"
            element={<OnboardingFlow onComplete={() => navigate("/success")} />}
          />
          <Route
            path="/success"
            element={<RegistrationSuccess onContinue={() => navigate("/")} />}
          />

          {/* Backwards compatible: old route redirects into dashboard */}
          <Route path="/Orders/Catalogue" element={<Navigate to="/dashboard/orders/catalogue" replace />} />
          <Route path="/WhatsApp/TemplateLibrary" element={<Navigate to="/dashboard/whatsapp/template-library" replace />} />
          <Route path="/WhatsApp/TemplateIdeas" element={<Navigate to="/dashboard/whatsapp/template-library" replace />} />

          <Route path="/dashboard/*" element={<DashboardRoutes />} />
        </Route>
      </Routes>
      </FeedbackPopupProvider>
    </ToastProvider>
  );
}

function LegacyClientChatRedirect() {
  const location = useLocation();
  const tab = new URLSearchParams(location.search).get('tab');
  if (!tab || tab === 'customers') {
    return <Navigate to="/dashboard/client-chat" replace />;
  }
  return <Navigate to={`/dashboard/client-chat?tab=${tab}`} replace />;
}

function DashboardRoutes() {
  const navigate = useNavigate();
  const location = useLocation();

  const userID = (() => {
    try {
      const u = JSON.parse(getAuthItem('user') || '{}');
      // Follow PRMoto pattern used elsewhere in this app (chatService/marketingService)
      return u?.prmoto_id ?? u?.userid ?? u?.user_id ?? u?.id ?? u?.userId ?? '';
    } catch {
      return '';
    }
  })();

  const getActivePage = () => {
    const pathname = location.pathname;
    const searchParams = new URLSearchParams(location.search);
    const customerTab = searchParams.get('tab');

    if (pathname.includes('/dashboard/client-chat') || pathname.includes('/dashboard/customer-management')) {
      if (customerTab === 'bookings') return 'client-chat-bookings';
      if (customerTab === 'delegation') return 'client-chat-delegations';
      return 'client-chat-clients';
    }

    if (pathname.includes('/dashboard/help-center')) return 'help-center';
    if (pathname.includes('/dashboard/ai-design-studio/history')) return 'ai-studio-history';
    if (pathname.includes('/dashboard/ai-design-studio/brand-settings')) return 'ai-studio-settings';
    if (pathname.includes('/dashboard/ai-design-studio')) return 'ai-studio-home';
    if (pathname.includes('/dashboard/chatbot')) return 'chatbot-flows';
    if (pathname.includes('/dashboard/dashboard-view-3')) return 'dashboard-view-3';
    if (pathname.includes('/dashboard/dashboard-view-2')) return 'dashboard-view-2';
    if (pathname.includes('/dashboard/dashboard-view')) return 'dashboard-view';
    if (pathname.includes('/dashboard/reviews')) return 'reviews-dashboard';
    if (pathname.includes('/dashboard/request-flow')) return 'request-flow';
    if (pathname.includes('/dashboard/management')) return 'management';
    if (pathname.includes('/dashboard/sharing')) return 'sharing';
    if (pathname.includes('/dashboard/content-dashboard')) return 'content-dashboard';
    if (pathname.includes('/dashboard/content-editor')) return 'content-editor';
    if (pathname.includes('/dashboard/content-library')) return 'content-library';
    if (pathname.includes('/dashboard/content-distribution')) return 'content-distribution';
    if (pathname.includes('/dashboard/content-performance')) return 'content-performance';
    if (pathname.includes('/dashboard/billing')) return 'billing';
    if (pathname.includes('/dashboard/meta-onboarding')) return 'meta-onboarding';
    if (pathname.includes('/dashboard/manual-booking')) return 'manual-booking';
    if (pathname.includes('/dashboard/booking_details')) return 'booking-dashboard';
    if (pathname.includes('/dashboard/booking')) return 'booking-dashboard';
    if (pathname.includes('/dashboard/calendar')) return 'booking-calendar';
    if (pathname.includes('/dashboard/schedule-management')) return 'schedule-management';
    if (pathname.includes('/dashboard/reschedule')) return 'booking-reschedule';
    if (pathname.includes('/dashboard/live')) return 'live-session';
    if (pathname.includes('/dashboard/details')) return 'sessions-details';
    if (pathname.includes('/dashboard/create')) return 'create-session';
    if (pathname.includes('/dashboard/booking-chat')) return 'booking-chat';
    if (pathname.includes('/dashboard/booking-meetings')) return 'booking-meetings';
    if (pathname.includes('/dashboard/template/create')) return 'create-template';
    if (pathname.includes('/dashboard/template/list')) return 'template-list';
    if (
      pathname.match(/\/dashboard\/campaign\/[^/]+$/)
      && !pathname.includes('/dashboard/campaign/list')
      && !pathname.includes('/dashboard/campaign/create')
      && !pathname.includes('/dashboard/campaign/consent')
      && !pathname.includes('/dashboard/campaign/settings')
    ) return 'campaign-list';
    if (pathname.includes('/dashboard/campaign/consent')) return 'create-campaign';
    if (pathname.includes('/dashboard/campaign/settings')) return 'messaging-settings';
    if (pathname.includes('/dashboard/campaign/list')) return 'campaign-list';
    if (pathname.includes('/dashboard/analytics/advanced-analytics')) return 'analytics-advanced-analytics';
    if (pathname.includes('/dashboard/analytics/combined')) return 'analytics-advanced-analytics';
    if (pathname.includes('/dashboard/analytics/template')) return 'analytics-template';
    if (pathname.includes('/dashboard/analytics/funnel')) return 'analytics-funnel';
    if (pathname.includes('/dashboard/analytics/campaigns')) return 'analytics-campaigns';
    if (pathname.includes('/dashboard/analytics/overview')) return 'analytics-overview';
    if (pathname.includes('/dashboard/analytics') || pathname.includes('/dashboard/whatsapp/advanced-analytics')) return 'analytics-advanced-analytics';
    if (isAllContactsPath(pathname)) return 'contact-list';
    if (isGetNewContactsPath(pathname)) return 'get-new-contacts';
    if (pathname.includes('/dashboard/whatsapp/template-library')) return 'template-library';
    if (pathname.includes('/dashboard/orders/catalogue3/designer')) return 'catalogue-designer';
    if (pathname.includes('/dashboard/orders/catalogue3/offers')) return 'catalogue-offers';
    if (pathname.includes('/dashboard/orders/catalogue3')) return 'catalogue3';
    if (pathname.includes('/dashboard/orders/catalogue2')) return 'catalogue2';
    if (pathname.includes('/dashboard/orders/catalogue')) return 'catalogue';
    if (pathname.includes('/dashboard/whatsapp/logs')) return 'whatsapp-logs';
    if (pathname.includes('/dashboard/whatsapp/messages')) return 'message-logs';
    if (pathname.includes('/dashboard/whatsapp/qr-codes')) return 'whatsapp-qr-codes';
    if (pathname.includes('/dashboard/email/setup')) return 'email-setup';
    if (pathname.includes('/dashboard/sms/campaigns/create')) return 'sms-create-campaign';
    if (pathname.includes('/dashboard/sms/campaigns')) return 'sms-campaign-list';
    if (pathname.includes('/dashboard/sms/logs')) return 'sms-logs';
    if (pathname.includes('/dashboard/sms')) return 'sms-templates';
    if (pathname.includes('/dashboard/email/logs')) return 'email-logs';
    if (pathname.includes('/dashboard/email/builder')) return 'email-builder';
    if (pathname.includes('/dashboard/email/create')) return 'email-create';
    if (pathname.includes('/dashboard/email/edit')) return 'email-edit';
    if (pathname.includes('/dashboard/email/send')) return 'email-send';
    if (pathname.includes('/dashboard/email/campaigns')) return 'email-campaign-list';
    if (pathname.includes('/dashboard/ctwa/campaigns/create')) return 'ctwa-create-campaign';
    if (pathname.match(/\/dashboard\/ctwa\/campaigns\/.+/)) return 'ctwa-campaigns';
    if (pathname.includes('/dashboard/ctwa/campaigns')) return 'ctwa-campaigns';
    if (pathname.includes('/dashboard/ctwa')) return 'ctwa-account';
    if (pathname.includes('/dashboard/email')) return 'email-templates';
    if (pathname.includes('/dashboard/template')) return 'template';
    if (pathname.includes('/dashboard/campaign')) return 'campaign';
    if (pathname.includes('/dashboard/profile')) return 'profile';
    if (pathname.includes('/dashboard/pricing')) return 'pricing';
    if (pathname.includes('/dashboard/users')) return 'users';
    return 'dashboard-view';
  };

  const activePage = getActivePage();

  const setCurrentPage = (page) => {
    const routeMap = {
      'reviews-dashboard': '/dashboard/reviews',
      'request-flow': '/dashboard/request-flow',
      'management': '/dashboard/management',
      'sharing': '/dashboard/sharing',
      'content-dashboard': '/dashboard/content-dashboard',
      'content-editor': '/dashboard/content-editor',
      'content-library': '/dashboard/content-library',
      'content-distribution': '/dashboard/content-distribution',
      'content-performance': '/dashboard/content-performance',
      'booking-dashboard': '/dashboard/booking',
      'booking-calendar': '/dashboard/calendar',
      'manual-booking': '/dashboard/manual-booking',
      'schedule-management': '/dashboard/schedule-management',
      'booking-reschedule': '/dashboard/reschedule',
      'client-chat': '/dashboard/client-chat',
      'client-chat-clients': '/dashboard/client-chat',
      'client-chat-bookings': '/dashboard/client-chat?tab=bookings',
      'client-chat-delegations': '/dashboard/client-chat?tab=delegation',
      'customer-management': '/dashboard/client-chat',
      'customer-management-clients': '/dashboard/client-chat',
      'customer-management-bookings': '/dashboard/client-chat?tab=bookings',
      'customer-management-delegations': '/dashboard/client-chat?tab=delegation',
      'live-session': '/dashboard/live',
      'sessions-details': '/dashboard/details',
      'create-session': '/dashboard/create',
      'booking-chat': '/dashboard/booking-chat',
      'booking-meetings': '/dashboard/booking-meetings',
      'create-template': '/dashboard/template/create',
      'template-list': '/dashboard/template/list',
      'create-campaign': '/dashboard/campaign/create',
      'campaign-list': '/dashboard/campaign/list',
      'advanced-analytics': '/dashboard/analytics/advanced-analytics',
      'analytics-overview': '/dashboard/analytics/overview',
      'analytics-campaigns': '/dashboard/analytics/campaigns',
      'analytics-funnel': '/dashboard/analytics/funnel',
      'analytics-template': '/dashboard/analytics/template',
      'analytics-advanced-analytics': '/dashboard/analytics/advanced-analytics',
      'contact-list': ALL_CONTACTS_PATH,
      'get-new-contacts': GET_NEW_CONTACTS_PATH,
      'template-library': '/dashboard/whatsapp/template-library',
      'catalogue': '/dashboard/orders/catalogue',
      'catalogue2': '/dashboard/orders/catalogue2',
      'catalogue3': '/dashboard/orders/catalogue3',
      'catalogue-offers': '/dashboard/orders/catalogue3/offers',
      'catalogue-designer': '/dashboard/orders/catalogue3/designer',
      'template': ALL_CONTACTS_PATH,
      'campaign': '/dashboard/campaign/list',
      'whatsapp-logs': '/dashboard/whatsapp/logs',
      'message-logs': '/dashboard/whatsapp/messages',
      'whatsapp-qr-codes': '/dashboard/whatsapp/qr-codes',
      'messaging-settings': '/dashboard/campaign/settings',
      'email-templates': '/dashboard/email/templates',
      'email-builder': '/dashboard/email/builder',
      'email-create': '/dashboard/email/create',
      'email-edit': '/dashboard/email/templates',
      'email-send': '/dashboard/email/send',
      'email-campaign-list': '/dashboard/email/campaigns',
      'email-logs': '/dashboard/email/logs',
      'email-setup': '/dashboard/email/setup',
      'sms-templates': '/dashboard/sms/templates',
      'sms-create-campaign': '/dashboard/sms/campaigns/create',
      'sms-campaign-list': '/dashboard/sms/campaigns',
      'sms-logs': '/dashboard/sms/logs',
      'profile': '/dashboard/profile',
      'billing': '/dashboard/billing',
      'meta-onboarding': '/dashboard/meta-onboarding',
      'pricing': '/dashboard/pricing',
      'users': '/dashboard/users',
      'dashboard-view': '/dashboard/dashboard-view',
      'dashboard-view-2': '/dashboard/dashboard-view-2',
      'dashboard-view-3': '/dashboard/dashboard-view-3',
      'help-center': '/dashboard/help-center',
      'chatbot-flows': '/dashboard/chatbot/flows',
      'chatbot-builder': '/dashboard/chatbot/flows',
      'chatbot-sessions': '/dashboard/chatbot/sessions/1',
      'chatbot-analytics': '/dashboard/chatbot/analytics/1',
      'ai-studio-home': '/dashboard/ai-design-studio',
      'ai-studio-history': '/dashboard/ai-design-studio/history',
      'ai-studio-settings': '/dashboard/ai-design-studio/brand-settings',
      'ctwa-account': '/dashboard/ctwa/account',
      'ctwa-campaigns': '/dashboard/ctwa/campaigns',
      'ctwa-create-campaign': '/dashboard/ctwa/campaigns/create',
    };
    navigate(routeMap[page] || '/dashboard/profile');
  };

  const standalonePage = renderDashboardStandalonePage(location.pathname);

  if (standalonePage) {
    return (
      <DashboardLayout currentPage={activePage} setCurrentPage={setCurrentPage}>
        {standalonePage}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout currentPage={activePage} setCurrentPage={setCurrentPage}>
      <Routes>
        {/* Reviews — requires REVIEWS_MANAGEMENT */}
        <Route path="dashboard-view" element={<MiniDashboard />} />
        <Route path="dashboard-view-2" element={<Dashboard2 />} />
        <Route path="dashboard-view-3" element={<Dashboard3 />} />
        <Route path="help-center" element={<HelpCenter />} />
        <Route path="reviews" element={<EntitledRoute moduleCode="REVIEWS_MANAGEMENT" element={<ReviewsDashboard />} />} />
        <Route path="request-flow" element={<EntitledRoute moduleCode="REVIEWS_MANAGEMENT" element={<RequestReviewFlow />} />} />
        <Route path="management" element={<EntitledRoute moduleCode="REVIEWS_MANAGEMENT" element={<ReviewsManagement />} />} />
        <Route path="sharing" element={<EntitledRoute moduleCode="REVIEWS_MANAGEMENT" element={<ReviewSharing />} />} />

        {/* Content — requires CONTENT_MANAGEMENT */}
        <Route path="content-dashboard" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<ContentDashboard />} />} />
        <Route path="content-editor" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<ContentEditor />} />} />
        <Route path="create-content" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<CreateContent />} />} />
        <Route path="content-library" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<ContentLibrary />} />} />
        <Route path="content-distribution" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<ContentDistribution />} />} />
        <Route path="content-performance" element={<EntitledRoute moduleCode="CONTENT_MANAGEMENT" element={<ContentPerformance />} />} />

        {/* Booking — requires BOOKINGS_MANAGEMENT */}
        <Route path="booking" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<BookingDashboard />} />} />
        <Route path="calendar" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<BookingCalendar />} />} />
        <Route path="manual-booking" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<ManualBookingPage />} />} />
        <Route path="schedule-management" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<ScheduleManagement />} />} />
        <Route path="reschedule" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<ReschedulePage />} />} />
        <Route path="live" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<LiveSession />} />} />
        <Route path="details" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<SessionDetails />} />} />
        <Route path="booking_details/:orderId" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<BookingDetails />} />} />
        <Route path="create" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<CreateSession />} />} />
        <Route path="booking-chat" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<ChatLayout />} />} />
        <Route path="booking-meetings" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<BookingMeetings />} />} />
        <Route path="client-chat" element={<EntitledRoute moduleCode="BOOKINGS_MANAGEMENT" element={<Suspense fallback={<PageLoader />}><ClientChatPage /></Suspense>} />} />
        <Route path="customer-management" element={<LegacyClientChatRedirect />} />

        {/* Marketing — requires WHATSAPP_MARKETING */}
        <Route
          path="template/create"
          element={
            <EntitledRoute
              moduleCode="WHATSAPP_MARKETING"
              element={
                <MetaOnboardingRoute>
                  <CreateTemplate />
                </MetaOnboardingRoute>
              }
            />
          }
        />
        <Route path="template/list" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<TemplateStatus />} />} />
        <Route
          path="campaign/create"
          element={
            <EntitledRoute
              moduleCode="WHATSAPP_MARKETING"
              element={
                <MetaOnboardingRoute>
                  <CreateCampaign />
                </MetaOnboardingRoute>
              }
            />
          }
        />
        <Route
          path="campaign/consent"
          element={
            <EntitledRoute
              moduleCode="WHATSAPP_MARKETING"
              element={
                <MetaOnboardingRoute>
                  <ConsentCampaignPage />
                </MetaOnboardingRoute>
              }
            />
          }
        />
        <Route
          path="campaign/settings"
          element={
            <EntitledRoute
              moduleCode="WHATSAPP_MARKETING"
              element={
                <MetaOnboardingRoute>
                  <MessagingSettingsPage />
                </MetaOnboardingRoute>
              }
            />
          }
        />
        <Route path="campaign/list" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<CampaignPage />} />} />
        <Route path="campaign/:campaignId" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<WhatsAppCampaignDetailPage />} />} />
        <Route
          path="analytics/advanced-analytics"
          element={<EntitledRoute moduleCode="ADVANCE_ANALYTICS" element={<CombinedAnalyticsPage />} />}
        />
        <Route
          path="analytics/advanced-analytics-2"
          element={<EntitledRoute moduleCode="ADVANCE_ANALYTICS" element={<AdvancedAnalytics2Page />} />}
        />
        <Route path="analytics/combined" element={<Navigate to="/dashboard/analytics/advanced-analytics" replace />} />
        <Route
          path="analytics"
          element={<EntitledRoute moduleCode="ADVANCE_ANALYTICS" element={<AdvancedAnalytics />} />}
        >
          <Route index element={<Navigate to="/dashboard/analytics/advanced-analytics" replace />} />
          <Route path="overview" element={<OverviewTab />} />
          <Route path="campaigns" element={<CampaignsTab />} />
          <Route path="funnel" element={<FunnelTab />} />
          <Route path="template" element={<TemplateTab />} />
        </Route>
        <Route path="whatsapp/advanced-analytics" element={<Navigate to="/dashboard/analytics/advanced-analytics" replace />} />
        <Route path="whatsapp/audience" element={<Navigate to={ALL_CONTACTS_PATH} replace />} />
        <Route path="whatsapp/allcontacts" element={<Navigate to={ALL_CONTACTS_PATH} replace />} />
        <Route path="allcontacts" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<Suspense fallback={<PageLoader />}><AllContactsPage /></Suspense>} />} />
        <Route path="get-new-contacts" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<Suspense fallback={<PageLoader />}><GetNewContactsPage /></Suspense>} />} />
        <Route path="whatsapp/logs" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<WhatsAppLogs />} />} />
        <Route path="whatsapp/messages" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<MessageLogs />} />} />
        <Route path="whatsapp/qr-codes" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<QrCodesPage />} />} />
        <Route
          path="whatsapp/template-library"
          element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<TemplateLibrary userID={userID} />} />}
        />

        {/* Email marketing — requires EMAIL_MARKETING */}
        <Route
          path="email/setup"
          element={
            <EntitledRoute moduleCode="EMAIL_MARKETING" element={<EmailSmtpSetupPage />} />
          }
        />
        <Route
          path="email/campaigns"
          element={
            <EntitledRoute
              moduleCode="EMAIL_MARKETING"
              element={
                <EmailSmtpRoute>
                  <EmailCampaignListPage />
                </EmailSmtpRoute>
              }
            />
          }
        />
        <Route
          path="email/campaigns/:campaignId"
          element={
            <EntitledRoute
              moduleCode="EMAIL_MARKETING"
              element={
                <EmailSmtpRoute>
                  <EmailCampaignDetailPage />
                </EmailSmtpRoute>
              }
            />
          }
        />
        <Route
          path="email/logs"
          element={
            <EntitledRoute
              moduleCode="EMAIL_MARKETING"
              element={
                <EmailSmtpRoute>
                  <EmailLogs />
                </EmailSmtpRoute>
              }
            />
          }
        />
        <Route
          path="email"
          element={
            <EntitledRoute
              moduleCode="EMAIL_MARKETING"
              element={
                <EmailSmtpRoute>
                  <EmailLayout />
                </EmailSmtpRoute>
              }
            />
          }
        >
          <Route index element={<Navigate to="templates" replace />} />
          <Route path="templates" element={<EmailTemplateList />} />
          <Route path="create" element={<EmailCreateTemplate />} />
          <Route path="builder" element={<AdvancedEmailBuilderPage />} />
          <Route path="builder/:templateId" element={<AdvancedEmailBuilderPage />} />
          <Route path="edit/:templateId" element={<EmailEditTemplate />} />
          <Route path="send" element={<CreateEmailCampaign />} />
        </Route>

        {/* SMS marketing */}
        <Route
          path="sms"
          element={<EntitledRoute moduleCode="SMS_MARKETING" element={<SmsLayout />} />}
        >
          <Route index element={<Navigate to="templates" replace />} />
          <Route path="templates" element={<SmsTemplateList />} />
          <Route path="campaigns/create" element={<CreateSmsCampaign />} />
          <Route path="campaigns" element={<SmsCampaignListPage />} />
          <Route path="logs" element={<SmsLogsPage />} />
        </Route>

        <Route
          path="orders/catalogue"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<CatalogPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue/provider/:providerId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<CatalogProviderDetailsPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue2"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<Catalogue2Page userID={userID} />} />}
        />
        <Route
          path="orders/catalogue2/service/:serviceId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<ServiceDetailsPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue2/service/:serviceId/duration/:durationId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<ProviderListPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/offers"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<OffersPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/designer"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<CatalogDesignerPage />} />}
        />
        <Route
          path="orders/catalogue3"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<Catalogue3Page userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/service/:serviceId/variants"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<SoloVariantsPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/service/:serviceId/provider/:providerId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<VariantsPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/service/:serviceId/subservice/:subServiceId/provider/:providerId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<VariantsPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/service/:serviceId/subservice/:subServiceId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<ProvidersPage userID={userID} />} />}
        />
        <Route
          path="orders/catalogue3/service/:serviceId"
          element={<EntitledRoute moduleCode="CATALOG_MANAGEMENT" element={<SubServicesPage userID={userID} />} />}
        />

        {/* Always accessible */}

        <Route path="notifications" element={<NotificationsPage />} />

        {/* CTWA Ads — requires WHATSAPP_MARKETING */}
        <Route
          path="ctwa"
          element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<CtwaLayout />} />}
        >
          <Route index element={<Navigate to="account" replace />} />
          <Route path="account" element={<AccountOverviewPage />} />
          <Route path="campaigns" element={<CampaignsListPage />} />
          <Route path="campaigns/create" element={<CreateCampaignPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
        </Route>

        {/* Chatbot Builder routes — no entitlement guard */}
        <Route path="chatbot/flows" element={<FlowListPage />} />
        <Route path="chatbot/builder/:flowId" element={<BuilderPage />} />
        <Route path="chatbot/analytics/:flowId" element={<AnalyticsPage />} />
        <Route path="chatbot/sessions/:flowId" element={<SessionsPage />} />
        <Route path="chatbot" element={<FlowListPage />} />
      
        {/* AI Design Studio — requires WHATSAPP_MARKETING */}
        <Route path="ai-design-studio" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<DesignStudioPage />} />} />
        <Route path="ai-design-studio/history" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<HistoryPage />} />} />
        {/* <Route path="ai-design-studio/brand-settings" element={<EntitledRoute moduleCode="WHATSAPP_MARKETING" element={<BrandSettingsPage />} />} /> */}

        <Route path="profile" element={<UserProfile />} />
        <Route path="pricing" element={<PricingPlans hideHeader={true} />} />
        <Route path="ai-insights" element={<div className="p-8 text-2xl font-bold">AI Insights Module</div>} />
        <Route path="users" element={<RBACUsers />} />

        {/* Catch-all fallback */}
        <Route path="*" element={<DefaultRedirect />} />
      </Routes>
    </DashboardLayout>
  );
}

export default App;
