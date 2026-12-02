import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  XCircle,
  LayoutGrid,
  Headphones,
  Zap,
  ExternalLink,
  ArrowRight,
  Pencil,
  CheckCircle2,
  Clock,
  ClipboardList,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { Card, Badge, Button, SubPageWrapper, SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import FacebookIcon from './FacebookIcon.jsx';
import ExecutiveOnboardingForm from './ExecutiveOnboardingForm.jsx';
import MetaEmbeddedSignup from './MetaEmbeddedSignup.jsx';
import OnboardingTabBar from './OnboardingTabBar.jsx';
import OnboardingTabHero from './OnboardingTabHero.jsx';
import {
  fetchMetaOnboarding,
  saveMetaOnboarding,
} from '../../services/metaOnboardingService.js';
import { getStoredBusiness } from '../../utils/authSessionStorage.js';
import { formatBillingDate } from '../../utils/billingDisplay.js';
import {
  EMPTY_META_FORM,
  mapMetaOnboardingToForm,
  buildMetaProgressSteps,
  buildDetailSections,
  buildSavedDetailsList,
  formatMetaOnboardingStatus,
  metaOnboardingStatusVariant,
} from '../../utils/metaOnboardingMapper.js';
import useBusinessProfileGate from '../../hooks/useBusinessProfileGate.js';
import BusinessProfileIncompleteCard from '../BusinessProfile/BusinessProfileIncompleteCard.jsx';

const TABS = [
  {
    id: 'overview',
    icon: LayoutGrid,
    label: 'Overview',
    sublabel: 'Status & progress',
    fullTitle: 'Overview',
  },
  {
    id: 'assisted',
    icon: Headphones,
    label: 'Manual',
    sublabel: 'Executive Team',
    fullTitle: 'Manual Onboarding (Executive Team)',
  },
  {
    id: 'self',
    icon: FacebookIcon,
    label: 'Automated',
    sublabel: 'Meta Signup',
    fullTitle: 'Automated Onboarding (Meta Embedded Signup)',
  },
];

const PATH_STORAGE_PREFIX = 'metaOnboardingPath_';

function readStoredPath(tenantId) {
  if (!tenantId) return null;
  try {
    const v = sessionStorage.getItem(`${PATH_STORAGE_PREFIX}${tenantId}`);
    return v === 'assisted' || v === 'self' ? v : null;
  } catch {
    return null;
  }
}

function storePath(tenantId, path) {
  if (!tenantId || !path) return;
  try {
    sessionStorage.setItem(`${PATH_STORAGE_PREFIX}${tenantId}`, path);
  } catch {
    /* ignore */
  }
}

function PathChoiceCard({ selected, onSelect, title, subtitle, description, badge, icon: Icon, accent }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left rounded-xl border p-4 transition-all duration-200 ${
        selected
          ? 'border-[#1d4ed8] bg-[#eff6ff] ring-1 ring-[#bfdbfe]'
          : 'border-[#e9edef] bg-white hover:border-[#93c5fd] hover:bg-[#f8fafc]'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
          <Icon size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[13px] font-semibold text-[#111b21]">{title}</h3>
            {badge && (
              <Badge variant="brand" size="sm">
                {badge}
              </Badge>
            )}
          </div>
          <p className="text-[11px] font-medium text-[#1d4ed8] mt-0.5">{subtitle}</p>
          <p className="text-[11px] text-[#667781] mt-1 leading-relaxed line-clamp-2">{description}</p>
        </div>
        <ArrowRight
          size={15}
          className={`shrink-0 mt-1 ${selected ? 'text-[#1d4ed8]' : 'text-[#cbd5e1]'}`}
        />
      </div>
    </button>
  );
}

const MetaOnboardingPage = () => {
  const { t } = useLanguage();
  const toast = useToast();
  const mt = (key, fallback) => {
    const v = t(`metaOnboarding.${key}`);
    return v && v !== `metaOnboarding.${key}` ? v : fallback;
  };

  const bpt = (key, fallback) => {
    const v = t(`businessProfile.${key}`);
    return v && v !== `businessProfile.${key}` ? v : fallback;
  };

  const {
    tenantId,
    profileError,
    handleProfileComplete,
    isChecking,
    isMissing,
    isReady,
    profileState,
  } = useBusinessProfileGate();

  const [activeTab, setActiveTab] = useState('overview');
  const [onboardingPath, setOnboardingPath] = useState(() => readStoredPath(getStoredBusiness()?.id));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_META_FORM });

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const selectPath = (path) => {
    setOnboardingPath(path);
    storePath(tenantId, path);
    setActiveTab(path === 'self' ? 'self' : 'assisted');
  };

  const loadDetails = useCallback(
    async (isRefresh = false) => {
      if (!tenantId) return;

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const data = await fetchMetaOnboarding(tenantId);
        setRecord(data);
        setForm(mapMetaOnboardingToForm(data));
      } catch (err) {
        setError(err?.message || mt('loadError', 'Failed to load Meta onboarding details.'));
        setRecord(null);
        setForm({ ...EMPTY_META_FORM });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tenantId, t],
  );

  const loadDetailsRef = useRef(loadDetails);
  loadDetailsRef.current = loadDetails;

  useEffect(() => {
    if (!isReady || !tenantId) return;
    const storedPath = readStoredPath(tenantId);
    if (storedPath) setOnboardingPath(storedPath);
    loadDetailsRef.current(false);
  }, [isReady, tenantId]);

  const onProfileComplete = useCallback(
    (business) => {
      handleProfileComplete(business);
      setLoading(true);
      setError('');
      const storedPath = readStoredPath(business.id);
      if (storedPath) setOnboardingPath(storedPath);
    },
    [handleProfileComplete],
  );

  const progress = useMemo(() => {
    const effectivePath = onboardingPath ?? (record ? 'assisted' : null);
    return buildMetaProgressSteps(record, effectivePath);
  }, [record, onboardingPath]);

  const detailSections = useMemo(() => buildDetailSections(form, record), [form, record]);
  const savedRows = useMemo(() => buildSavedDetailsList(form, record), [form, record]);

  const status = record?.onboardingStatus || 'NOT_STARTED';
  const displayPath = onboardingPath ?? (record ? 'assisted' : null);
  const progressPercent = Math.round((progress.completed / progress.total) * 100);
  const statusVariant = metaOnboardingStatusVariant(status);
  const completedSections = detailSections.filter((s) => s.complete).length;

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveMetaOnboarding({ ...form, tenantId });
      setRecord(saved);
      setForm(mapMetaOnboardingToForm(saved));
      if (!onboardingPath) selectPath('assisted');
      toast.success(mt('submitSuccess', 'Details submitted! Our executive team will complete your setup.'));
      setActiveTab('overview');
    } catch (err) {
      toast.error(err?.message || mt('saveError', 'Failed to save details.'));
    } finally {
      setSaving(false);
    }
  };

  const handleEmbeddedComplete = async (payload) => {
    if (payload?.switchToAssisted) {
      selectPath('assisted');
      return;
    }

    const merged = {
      ...form,
      whatsappPhone: payload.whatsappPhone || form.whatsappPhone,
      whatsappBusinessName: payload.whatsappBusinessName || form.whatsappBusinessName,
      metaBusinessManagerId: payload.metaBusinessManagerId || form.metaBusinessManagerId,
      facebookPageId: payload.facebookPageId || form.facebookPageId,
      hasFacebookPage: Boolean(payload.facebookPageId || form.hasFacebookPage),
    };

    setForm(merged);
    selectPath('self');

    try {
      setSaving(true);
      const saved = await saveMetaOnboarding({ ...merged, tenantId });
      setRecord(saved);
      setForm(mapMetaOnboardingToForm(saved));
      toast.success(mt('embeddedSaveSuccess', 'Automated onboarding saved successfully.'));
      setActiveTab('overview');
    } catch (err) {
      toast.error(err?.message || mt('saveError', 'Failed to save details.'));
    } finally {
      setSaving(false);
    }
  };

  const goToEditTab = () => setActiveTab(displayPath === 'self' ? 'self' : 'assisted');

  const headerToolbar = (
    <OnboardingTabBar
      tabs={TABS.map((tab) => ({
        ...tab,
        label:
          tab.id === 'overview'
            ? mt('tabOverview', tab.label)
            : tab.id === 'assisted'
              ? mt('tabAssisted', tab.label)
              : mt('tabSelf', tab.label),
        sublabel:
          tab.id === 'assisted'
            ? mt('tabAssistedSub', tab.sublabel)
            : tab.id === 'self'
              ? mt('tabSelfSub', tab.sublabel)
              : mt('tabOverviewSub', tab.sublabel),
        fullTitle:
          tab.id === 'assisted'
            ? mt('tabAssistedFull', tab.fullTitle)
            : tab.id === 'self'
              ? mt('tabSelfFull', tab.fullTitle)
              : mt('tabOverview', tab.label),
      }))}
      activeTab={activeTab}
      onChange={setActiveTab}
      mt={mt}
    />
  );

  const pageShell = (children) => (
    <PageWrapper
      title={mt('title', 'WhatsApp & Meta Setup')}
      subtitle={mt('subtitle', 'Connect WhatsApp for your business — choose Manual or Automated onboarding.')}
      icon={FacebookIcon}
      headerToolbar={headerToolbar}
      headerRight={
        <ActionBtn onClick={() => loadDetails(true)} title={mt('refresh', 'Refresh')} active={refreshing}>
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
        </ActionBtn>
      }
    >
      {children}
    </PageWrapper>
  );

  if (isChecking) {
    return pageShell(<SpinnerPage label={mt('loading', 'Loading your setup…')} />);
  }

  if (isMissing) {
    return pageShell(
      <SubPageWrapper>
        <BusinessProfileIncompleteCard
          subtitle={bpt(
            'metaOnboardingSubtitle',
            'Complete your business profile before you can set up WhatsApp and Meta onboarding.',
          )}
          onComplete={onProfileComplete}
        />
      </SubPageWrapper>,
    );
  }

  if (profileState === 'error' && profileError && !loading) {
    return pageShell(
      <SubPageWrapper>
        <Card padding="lg" className="max-w-lg mx-auto text-center">
          <XCircle size={32} className="mx-auto text-[#e53935] mb-3" />
          <p className="text-[14px] font-semibold text-[#111b21] mb-2">{profileError}</p>
          <Button variant="primary" size="sm" onClick={() => loadDetails(false)}>
            {mt('tryAgain', 'Try again')}
          </Button>
        </Card>
      </SubPageWrapper>,
    );
  }

  if (loading) return pageShell(<SpinnerPage label={mt('loading', 'Loading your setup…')} />);

  if (error) {
    return pageShell(
      <SubPageWrapper>
        <Card padding="lg" className="max-w-lg mx-auto text-center">
          <XCircle size={32} className="mx-auto text-[#e53935] mb-3" />
          <p className="text-[14px] font-semibold text-[#111b21] mb-2">{error}</p>
          <Button variant="primary" size="sm" onClick={() => loadDetails(false)}>
            {mt('tryAgain', 'Try again')}
          </Button>
        </Card>
      </SubPageWrapper>,
    );
  }

  return pageShell(
    <SubPageWrapper maxWidth="max-w-[960px]" innerClassName="space-y-3 pb-5 w-full">
      {activeTab === 'overview' && (
        <>
          {/* Compact status + progress */}
          <Card padding="md" className="border-[#e9edef] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <Badge variant={statusVariant} size="md" dot>
                    {formatMetaOnboardingStatus(status)}
                  </Badge>
                  {displayPath === 'assisted' && (
                    <Badge variant="violet" size="sm">{mt('pathAssistedBadge', 'Manual')}</Badge>
                  )}
                  {displayPath === 'self' && (
                    <Badge variant="sky" size="sm">{mt('pathSelfBadge', 'Automated')}</Badge>
                  )}
                </div>
                <p className="text-[15px] font-semibold text-[#111b21]">
                  {progressPercent === 100
                    ? mt('allDoneTitle', 'Setup complete')
                    : mt('progressTitle', 'Your WhatsApp setup progress')}
                </p>
                {record?.submittedAt && (
                  <p className="text-[11px] text-[#8696a0] mt-1 flex items-center gap-1">
                    <Clock size={11} />
                    {mt('submittedOn', 'Submitted')} {formatBillingDate(record.submittedAt)}
                  </p>
                )}
              </div>
              <div className="sm:text-right shrink-0">
                <p className="text-[22px] font-bold text-[#111b21] tabular-nums leading-none">{progressPercent}%</p>
                <p className="text-[10px] text-[#8696a0] mt-0.5">
                  {progress.completed}/{progress.total} {mt('stepsComplete', 'steps')}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-[#e9edef] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1877F2] to-[#1d4ed8] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
              {progress.steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-2 text-[10px] leading-snug ${
                    step.done ? 'bg-[#eff6ff] text-[#1e40af]' : 'bg-[#f8fafc] text-[#667781]'
                  }`}
                >
                  <span className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold bg-white border border-current mt-px">
                    {step.done ? <CheckCircle2 size={10} /> : index + 1}
                  </span>
                  <span className="font-medium">{step.label}</span>
                </div>
              ))}
            </div>
            {status === 'REJECTED' && record?.rejectionReason && (
              <div className="mt-3 rounded-lg border border-[#f9dddb] bg-[#fff5f5] px-3 py-2.5">
                <p className="text-[12px] font-semibold text-[#e53935]">{mt('rejectionTitle', 'Action needed')}</p>
                <p className="text-[11px] text-[#667781] mt-0.5">{record.rejectionReason}</p>
                <Button variant="primary" size="sm" className="mt-2" onClick={goToEditTab}>
                  {mt('fixDetails', 'Update details')}
                </Button>
              </div>
            )}
          </Card>

          {/* Onboarding type choice */}
          <Card padding="md" className="border-[#e9edef] shadow-sm">
            <p className="text-[13px] font-semibold text-[#111b21] mb-0.5">
              {mt('choosePathTitle', 'Select onboarding type')}
            </p>
            <p className="text-[11px] text-[#667781] mb-3">
              {mt('choosePathDesc', 'Manual = our team helps you. Automated = you connect directly on Meta.')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PathChoiceCard
                selected={displayPath === 'assisted'}
                onSelect={() => selectPath('assisted')}
                title={mt('assistedTitle', 'Manual Onboarding')}
                subtitle={mt('assistedSubtitle', 'Through Executive Team')}
                description={mt(
                  'assistedDesc',
                  'Share your business details. Our executive team will set up Facebook & WhatsApp for you.',
                )}
                badge={mt('recommended', 'Recommended')}
                icon={Headphones}
                accent="bg-[#f3e8ff] text-[#7c3aed]"
              />
              <PathChoiceCard
                selected={displayPath === 'self'}
                onSelect={() => selectPath('self')}
                title={mt('selfTitle', 'Automated Onboarding')}
                subtitle={mt('selfSubtitle', 'Through Meta Official Embedded Signup')}
                description={mt(
                  'selfDesc',
                  'Connect instantly using Meta’s official signup page — best if you can log in to Facebook.',
                )}
                icon={FacebookIcon}
                accent="bg-[#eff6ff] text-[#1d4ed8]"
              />
            </div>
          </Card>

          {/* Saved details — single compact block */}
          {record && savedRows.length > 0 && (
            <Card padding="md" className="border-[#e9edef] shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <ClipboardList size={16} className="text-[#1d4ed8] shrink-0" />
                  <div>
                    <p className="text-[13px] font-semibold text-[#111b21]">
                      {mt('savedDetailsTitle', 'Your submitted information')}
                    </p>
                    <p className="text-[10px] text-[#8696a0]">
                      {completedSections}/{detailSections.length} {mt('sectionsFilled', 'sections filled')}
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={goToEditTab}>
                  <Pencil size={12} className="mr-1" />
                  {mt('editSetup', 'Edit')}
                </Button>
              </div>

              <div className="divide-y divide-[#f0f2f5] rounded-xl border border-[#e9edef] overflow-hidden">
                {savedRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 px-3 py-2.5 bg-white even:bg-[#fafbfc]"
                  >
                    <p className="text-[11px] font-medium text-[#8696a0] sm:w-[140px] shrink-0">{row.label}</p>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {row.isLink ? (
                        <a
                          href={row.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[12px] font-medium text-[#1877F2] hover:underline truncate inline-flex items-center gap-1"
                        >
                          {row.value}
                          <ExternalLink size={10} className="shrink-0" />
                        </a>
                      ) : (
                        <p className={`text-[12px] font-semibold text-[#111b21] truncate ${row.mono ? 'font-mono' : ''}`}>
                          {row.value}
                        </p>
                      )}
                      {row.badge && (
                        <Badge variant="success" size="sm">
                          {row.badge}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {!record && (
            <p className="text-center text-[11px] text-[#8696a0] px-4">
              {mt('noDataHint', 'Select Manual or Automated onboarding above to get started.')}
            </p>
          )}
        </>
      )}

      {activeTab === 'assisted' && (
        <OnboardingTabHero variant="manual" mt={mt}>
          <ExecutiveOnboardingForm
            form={form}
            setField={setField}
            mt={mt}
            saving={saving}
            onSave={handleSave}
            onBack={() => setActiveTab('overview')}
          />
        </OnboardingTabHero>
      )}

      {activeTab === 'self' && (
        <OnboardingTabHero variant="automated" mt={mt}>
          <MetaEmbeddedSignup mt={mt} onComplete={handleEmbeddedComplete} disabled={saving} />
        </OnboardingTabHero>
      )}
    </SubPageWrapper>,
  );
};

export default MetaOnboardingPage;
