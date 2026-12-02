import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Phone,
  Building2,
  Globe,
  MapPin,
  Settings2,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Briefcase,
  Receipt,
  Languages,
  Link2,
  SlidersHorizontal,
  CalendarClock,
  CreditCard,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { Card, Badge, Button, SpinnerPage, Modal, Avatar } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import tenantService from '../../services/tenantService';
import {
  EMPTY_TENANT_PROFILE_FORM,
  mapTenantDetailsToForm,
  buildTenantUpdatePayload,
  mergeStoredBusiness,
  formatProfileLabel,
  pickTenantCode,
} from '../../utils/tenantProfileMapper';
import {
  EMPTY_TENANT_CONFIGURATION_FORM,
  mapTenantConfigurationToForm,
  buildTenantConfigurationPayload,
  formatConfigFlag,
  formatWeekStartDay,
  formatTimeFormat,
} from '../../utils/tenantConfigurationMapper';
import { useTenantDefaultsStore } from '../../stores/tenantDefaultsStore';
import { getStoredBusiness, getStoredUser, setAuthItem } from '../../utils/authSessionStorage';
import PaymentMethodFeesSection from './PaymentMethodFeesSection';

const INPUT_CLASS =
  'w-full px-2.5 py-1.5 rounded-lg border border-[#e9edef] bg-white text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:ring-2 focus:ring-[#1877F2]/20 focus:border-[#93c5fd]';

const SELECT_CLASS = `${INPUT_CLASS} appearance-none`;

const BUSINESS_TYPE_OPTIONS = [
  { value: '', labelKey: null },
  { value: 'COMPANY', labelKey: 'type_COMPANY' },
  { value: 'INDIVIDUAL', labelKey: 'type_INDIVIDUAL' },
  { value: 'PARTNERSHIP', labelKey: 'type_PARTNERSHIP' },
];

const BUSINESS_DOMAIN_OPTIONS = [
  { value: '', labelKey: null },
  { value: 'ASTROLOGY', labelKey: 'domain_ASTROLOGY' },
  { value: 'WELLNESS', labelKey: 'domain_WELLNESS' },
  { value: 'CONSULTING', labelKey: 'domain_CONSULTING' },
  { value: 'OTHER', labelKey: 'domain_OTHER' },
];

const LANGUAGE_OPTIONS = [
  { value: '', labelKey: null },
  { value: 'en', labelKey: 'langEnglish' },
  { value: 'hi', labelKey: 'langHindi' },
  { value: 'es', labelKey: 'langSpanish' },
  { value: 'pt', labelKey: 'langPortuguese' },
];

const TIME_FORMAT_OPTIONS = [
  { value: '24_HOUR', labelKey: 'time24Hour' },
  { value: '12_HOUR', labelKey: 'time12Hour' },
];

const WEEK_START_OPTIONS = [
  { value: '0', labelKey: 'daySunday' },
  { value: '1', labelKey: 'dayMonday' },
  { value: '2', labelKey: 'dayTuesday' },
  { value: '3', labelKey: 'dayWednesday' },
  { value: '4', labelKey: 'dayThursday' },
  { value: '5', labelKey: 'dayFriday' },
  { value: '6', labelKey: 'daySaturday' },
];

const PAYMENT_MODE_OPTIONS = [
  { value: 'FULL_PAYMENT', labelKey: 'paymentFull' },
  { value: 'PARTIAL_PAYMENT', labelKey: 'paymentPartial' },
  { value: 'PAY_LATER', labelKey: 'paymentLater' },
];

const YES_NO_OPTIONS = [
  { value: '1', labelKey: 'yes' },
  { value: '0', labelKey: 'no' },
];

const mapOptions = (options, pt) =>
  options.map((o) => ({
    value: o.value,
    label: o.labelKey ? pt(o.labelKey, o.value) : '—',
  }));

function DetailRow({ label, value, icon: Icon, href, emptyLabel = 'Not set' }) {
  const display = value != null && String(value).trim() !== '' ? String(value).trim() : null;
  const isLink = Boolean(href && display);

  return (
    <div className="min-w-0 py-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0] mb-0.5">{label}</p>
      <div className="flex items-start gap-1.5 min-w-0">
        {Icon && <Icon size={13} className="text-[#8696a0] shrink-0 mt-0.5" />}
        {isLink ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-medium text-[#1d4ed8] hover:underline truncate inline-flex items-center gap-1"
          >
            <span className="truncate">{display}</span>
            <ExternalLink size={11} className="shrink-0" />
          </a>
        ) : (
          <p className={`text-[13px] leading-snug break-words ${display ? 'font-medium text-[#111b21]' : 'text-[#aebac1] italic'}`}>
            {display || emptyLabel}
          </p>
        )}
      </div>
    </div>
  );
}

function DetailSection({ title, icon: Icon, children }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0 border-b border-[#f0f2f5] last:border-0">
      <div className="flex items-center gap-1.5 mb-2">
        {Icon && <Icon size={14} className="text-[#1e40af] shrink-0" />}
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#54656f]">{title}</h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-0">{children}</div>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-[#667781] mb-0.5">
        {label}
        {required && <span className="text-[#e53935]"> *</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={INPUT_CLASS}
      />
    </div>
  );
}

function FormSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-[#667781] mb-0.5">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={SELECT_CLASS}>
        {options.map((opt) => (
          <option key={opt.value || '_'} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

function FormSection({ title, children }) {
  return (
    <div className="space-y-2.5 pb-3 mb-3 border-b border-[#f0f2f5] last:border-0 last:mb-0 last:pb-0">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#54656f]">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">{children}</div>
    </div>
  );
}

const UserProfile = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const toast = useToast();
  const storedUser = getStoredUser();
  const tenantId = getStoredBusiness()?.id;
  const setFromApiConfiguration = useTenantDefaultsStore((s) => s.setFromApiConfiguration);
  const hydrateForTenant = useTenantDefaultsStore((s) => s.hydrateForTenant);

  const [profile, setProfile] = useState({ ...EMPTY_TENANT_PROFILE_FORM });
  const [draft, setDraft] = useState({ ...EMPTY_TENANT_PROFILE_FORM });
  const [configuration, setConfiguration] = useState({ ...EMPTY_TENANT_CONFIGURATION_FORM });
  const [configDraft, setConfigDraft] = useState({ ...EMPTY_TENANT_CONFIGURATION_FORM });
  const [tenantCode, setTenantCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configSaving, setConfigSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [configEditOpen, setConfigEditOpen] = useState(false);
  const [error, setError] = useState('');
  const [configError, setConfigError] = useState('');
  const [noTenant, setNoTenant] = useState(false);

  const pt = (key, fallback) => {
    const v = t(`profile.${key}`);
    return v && v !== `profile.${key}` ? v : fallback;
  };

  const notSet = pt('notSet', 'Not set');

  const applyConfigurationData = useCallback(
    (raw) => {
      const mapped = mapTenantConfigurationToForm(raw);
      setConfiguration(mapped);
      if (tenantId != null) {
        setFromApiConfiguration(tenantId, raw && typeof raw === 'object' ? raw : mapped);
      }
      return mapped;
    },
    [tenantId, setFromApiConfiguration],
  );

  const loadDetails = useCallback(
    async (isRefresh = false) => {
      if (!tenantId) {
        setNoTenant(true);
        setLoading(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      setConfigError('');
      setNoTenant(false);

      try {
        const [detailsResult, configResult] = await Promise.allSettled([
          tenantService.getTenantDetails(tenantId),
          tenantService.getTenantConfiguration(tenantId),
        ]);

        if (detailsResult.status === 'fulfilled') {
          const res = detailsResult.value;
          const details = res?.data ?? res;
          const mapped = mapTenantDetailsToForm(details);
          setProfile(mapped);
          setTenantCode(pickTenantCode(details));
        } else {
          setError(
            detailsResult.reason?.message || pt('failedToLoad', 'Failed to load profile details.'),
          );
          setProfile({ ...EMPTY_TENANT_PROFILE_FORM });
        }

        if (configResult.status === 'fulfilled') {
          const res = configResult.value;
          const configData = res?.data ?? res;
          applyConfigurationData(configData);
          setConfigError('');
        } else {
          hydrateForTenant(tenantId);
          setConfiguration({ ...EMPTY_TENANT_CONFIGURATION_FORM });
          setConfigError(
            configResult.reason?.message || pt('configLoadFailed', 'Could not load workspace defaults.'),
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tenantId, t, applyConfigurationData, hydrateForTenant],
  );

  useEffect(() => {
    loadDetails(false);
  }, [loadDetails]);

  const openEdit = () => {
    setDraft({ ...profile });
    setEditOpen(true);
  };

  const closeEdit = () => {
    setDraft({ ...profile });
    setEditOpen(false);
  };

  const openConfigEdit = () => {
    setConfigDraft({ ...configuration });
    setConfigEditOpen(true);
  };

  const closeConfigEdit = () => {
    setConfigDraft({ ...configuration });
    setConfigEditOpen(false);
  };

  const setDraftField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const setConfigDraftField = (key, value) => {
    setConfigDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!tenantId) return;

    if (!draft.tenantName.trim()) {
      toast.error(pt('tenantNameRequired', 'Business name is required.'));
      return;
    }
    if (!draft.email.trim()) {
      toast.error(pt('emailRequired', 'Business email is required.'));
      return;
    }

    setSaving(true);
    try {
      const payload = buildTenantUpdatePayload(draft);
      const res = await tenantService.updateTenantDetails(tenantId, payload);
      const details = res?.data ?? payload;
      const mapped = mapTenantDetailsToForm({ ...details, ...payload });
      setProfile(mapped);
      setTenantCode(pickTenantCode(details) || tenantCode);

      const merged = mergeStoredBusiness(getStoredBusiness(), mapped, details);
      setAuthItem('business', JSON.stringify(merged));

      setEditOpen(false);
      toast.success(pt('saveSuccess', 'Profile updated successfully.'));
    } catch (err) {
      toast.error(err?.message || pt('saveFailed', 'Failed to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfigSave = async () => {
    if (!tenantId) return;

    if (!configDraft.defaultCurrencyCode.trim()) {
      toast.error(
        pt('fieldRequired', '{field} is required.').replace(
          '{field}',
          pt('defaultCurrencyCode', 'Currency code'),
        ),
      );
      return;
    }

    setConfigSaving(true);
    try {
      const payload = buildTenantConfigurationPayload(configDraft);
      const res = await tenantService.updateTenantConfiguration(tenantId, payload);
      const saved = res?.data && typeof res.data === 'object' ? { ...payload, ...res.data } : payload;
      applyConfigurationData(saved);
      setConfigError('');
      setConfigEditOpen(false);
      toast.success(pt('configSaveSuccess', 'Workspace defaults updated.'));
    } catch (err) {
      toast.error(err?.message || pt('configSaveFailed', 'Failed to save workspace defaults.'));
    } finally {
      setConfigSaving(false);
    }
  };

  const profileDisplayName = useMemo(
    () =>
      profile.tenantName?.trim() ||
      profile.legalName?.trim() ||
      storedUser?.fullName?.trim() ||
      storedUser?.full_name?.trim() ||
      storedUser?.name?.trim() ||
      storedUser?.email?.trim() ||
      '',
    [profile.tenantName, profile.legalName, storedUser],
  );

  const fullAddress = useMemo(() => {
    const parts = [
      profile.addressLine1,
      profile.addressLine2,
      [profile.city, profile.state].filter(Boolean).join(', '),
      profile.postalCode,
      profile.billingCountryCode,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : '';
  }, [profile]);

  const headerRefresh = tenantId && !noTenant && !loading && !error ? (
    <ActionBtn
      title={pt('refresh', 'Refresh')}
      onClick={(e) => {
        e.stopPropagation();
        loadDetails(true);
      }}
      disabled={refreshing || saving || configSaving}
    >
      <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
    </ActionBtn>
  ) : null;

  if (loading) {
    return (
      <PageWrapper title={pt('title', 'Profile')} subtitle={pt('subtitle', 'Your business profile')} icon={User}>
        <SpinnerPage label={pt('loadingProfile', 'Loading profile…')} />
      </PageWrapper>
    );
  }

  if (noTenant) {
    return (
      <PageWrapper title={pt('title', 'Profile')} subtitle={pt('subtitle', 'Your business profile')} icon={User}>
        <div className="flex-1 overflow-y-auto bg-[#f0f2f5] p-4 custom-scrollbar flex items-center justify-center">
          <Card padding="lg" className="max-w-md w-full flex flex-col sm:flex-row items-center gap-4">
            <div className="w-12 h-12 bg-[#fef3c7] rounded-xl flex items-center justify-center shrink-0">
              <AlertCircle size={24} className="text-[#f59e0b]" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h4 className="text-[14px] font-semibold text-[#111b21] mb-1">{pt('completeOnboarding', 'Complete Your Onboarding')}</h4>
              <p className="text-[12px] text-[#667781] mb-3">{pt('setupBusinessDesc', 'Set up your business profile to unlock all B2B features.')}</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/onboarding')}>
                {pt('setUpBusiness', 'Set Up Business')}
                <ArrowRight size={13} />
              </Button>
            </div>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper
        title={pt('title', 'Profile')}
        subtitle={pt('subtitle', 'Your business profile')}
        icon={User}
        headerRight={
          <ActionBtn title={pt('retry', 'Retry')} onClick={(e) => { e.stopPropagation(); loadDetails(true); }}>
            <RefreshCw size={16} />
          </ActionBtn>
        }
      >
        <div className="flex-1 flex items-center justify-center bg-[#f0f2f5] p-4">
          <div className="bg-[#fdecea] text-[#e53935] px-5 py-3 rounded-xl border border-[#f9dddb] text-[12px] font-medium max-w-sm text-center">
            {error}
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={pt('title', 'Profile')}
      subtitle={pt('subtitle', 'Your business profile')}
      icon={User}
      headerRight={headerRefresh}
    >
      <div className="flex-1 overflow-y-auto bg-[#f0f2f5] px-3 py-3 sm:px-4 sm:py-4 custom-scrollbar">
        <div className="max-w-5xl mx-auto space-y-3">

          {/* Summary strip */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <Card padding="md" className="!p-4 sm:!p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar
                    name={profileDisplayName}
                    src={profile.logoUrl}
                    size="2xl"
                    shape="rounded"
                    className="shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[17px] font-bold text-[#111b21] truncate leading-tight">
                      {profile.tenantName || pt('businessName', 'Business')}
                    </h2>
                    {profile.legalName && (
                      <p className="text-[12px] text-[#667781] truncate mt-0.5">{profile.legalName}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {tenantCode && (
                        <Badge variant="neutral" size="sm">{tenantCode}</Badge>
                      )}
                      {profile.businessType && (
                        <Badge variant="info" size="sm">
                          {formatProfileLabel('businessType', profile.businessType)}
                        </Badge>
                      )}
                      {profile.businessDomain && (
                        <Badge variant="brand" size="sm">
                          {formatProfileLabel('businessDomain', profile.businessDomain)}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
                  <Button variant="secondary" size="md" onClick={openConfigEdit} className="w-full sm:w-auto">
                    <SlidersHorizontal size={15} />
                    {pt('editWorkspaceDefaults', 'Edit defaults')}
                  </Button>
                  <Button variant="primary" size="md" onClick={openEdit} className="w-full sm:w-auto">
                    <Settings2 size={15} />
                    {pt('edit', 'Edit profile')}
                  </Button>
                </div>
              </div>
              <p className="text-[11px] text-[#8696a0] mt-3 pt-3 border-t border-[#f0f2f5] leading-relaxed">
                {pt('viewModeHint', 'Review your workspace details below. Use Edit configuration to make changes.')}
              </p>
            </Card>
          </motion.div>

          {/* Business profile — read-only */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.04 }}>
            <Card padding="md" className="!px-4 !py-3 sm:!px-5">
              <DetailSection title={pt('businessDetails', 'Business')} icon={Building2}>
                <DetailRow label={pt('businessName', 'Business name')} value={profile.tenantName} icon={Building2} emptyLabel={notSet} />
                <DetailRow label={pt('legalEntity', 'Legal entity')} value={profile.legalName} emptyLabel={notSet} />
                <DetailRow
                  label={pt('businessType', 'Business type')}
                  value={formatProfileLabel('businessType', profile.businessType)}
                  icon={Briefcase}
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('businessDomain', 'Industry')}
                  value={formatProfileLabel('businessDomain', profile.businessDomain)}
                  emptyLabel={notSet}
                />
                <DetailRow label={pt('taxNumber', 'Tax / GST')} value={profile.taxNumber} icon={Receipt} emptyLabel={notSet} />
              </DetailSection>

              <DetailSection title={pt('contactDetails', 'Contact')} icon={Mail}>
                <DetailRow label={pt('email', 'Email')} value={profile.email} icon={Mail} emptyLabel={notSet} />
                <DetailRow label={pt('mobile', 'Mobile')} value={profile.mobile} icon={Phone} emptyLabel={notSet} />
                <DetailRow label={pt('billingEmail', 'Billing email')} value={profile.billingEmail} icon={Mail} emptyLabel={notSet} />
              </DetailSection>

              <DetailSection title={pt('localeSettings', 'Region & language')} icon={Globe}>
                <DetailRow label={pt('countryCode', 'Country')} value={profile.countryCode} emptyLabel={notSet} />
                <DetailRow label={pt('currencyCode', 'Currency')} value={profile.currencyCode} emptyLabel={notSet} />
                <DetailRow
                  label={pt('timezone', 'Timezone')}
                  value={formatProfileLabel('timezone', profile.timezone)}
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('languageCode', 'Language')}
                  value={formatProfileLabel('language', profile.languageCode)}
                  icon={Languages}
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('websiteUrl', 'Website')}
                  value={profile.websiteUrl}
                  href={profile.websiteUrl}
                  icon={Link2}
                  emptyLabel={notSet}
                />
              </DetailSection>

              <DetailSection title={pt('address', 'Address')} icon={MapPin}>
                <DetailRow label={pt('addressLine1', 'Street')} value={profile.addressLine1} emptyLabel={notSet} />
                <DetailRow label={pt('addressLine2', 'Street (line 2)')} value={profile.addressLine2} emptyLabel={notSet} />
                <DetailRow label={pt('city', 'City')} value={profile.city} emptyLabel={notSet} />
                <DetailRow label={pt('state', 'State')} value={profile.state} emptyLabel={notSet} />
                <DetailRow label={pt('postalCode', 'Postal code')} value={profile.postalCode} emptyLabel={notSet} />
                <DetailRow label={pt('billingCountryCode', 'Country')} value={profile.billingCountryCode} emptyLabel={notSet} />
                {fullAddress && (
                  <div className="sm:col-span-2 xl:col-span-3 pt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0] mb-0.5">
                      {pt('fullAddress', 'Full address')}
                    </p>
                    <p className="text-[12px] text-[#111b21] leading-relaxed">{fullAddress}</p>
                  </div>
                )}
              </DetailSection>
            </Card>
          </motion.div>

          {/* Workspace defaults from /configuration */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.08 }}>
            <Card padding="md" className="!px-4 !py-3 sm:!px-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-1">
                <div>
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal size={14} className="text-[#1e40af] shrink-0" />
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#54656f]">
                      {pt('workspaceDefaults', 'Workspace defaults')}
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#8696a0] mt-1 leading-relaxed">
                    {pt('workspaceDefaultsHint', 'Operational defaults used across booking, payments, tax, and formatting.')}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={openConfigEdit} className="shrink-0 self-start">
                  <SlidersHorizontal size={14} />
                  {pt('editWorkspaceDefaults', 'Edit defaults')}
                </Button>
              </div>

              {configError && (
                <div className="mb-2 rounded-lg border border-[#f9dddb] bg-[#fdecea] px-3 py-2 text-[11px] text-[#e53935]">
                  {configError}
                </div>
              )}

              <DetailSection title={pt('configLocale', 'Locale & formats')} icon={Globe}>
                <DetailRow label={pt('defaultCurrencyCode', 'Currency code')} value={configuration.defaultCurrencyCode} emptyLabel={notSet} />
                <DetailRow label={pt('defaultCurrencySymbol', 'Currency symbol')} value={configuration.defaultCurrencySymbol} emptyLabel={notSet} />
                <DetailRow label={pt('defaultTimezone', 'Timezone')} value={formatProfileLabel('timezone', configuration.defaultTimezone)} emptyLabel={notSet} />
                <DetailRow label={pt('defaultLanguageCode', 'Language')} value={formatProfileLabel('language', configuration.defaultLanguageCode)} emptyLabel={notSet} />
                <DetailRow label={pt('defaultLocale', 'Locale')} value={configuration.defaultLocale} emptyLabel={notSet} />
                <DetailRow label={pt('dateFormat', 'Date format')} value={configuration.dateFormat} emptyLabel={notSet} />
                <DetailRow
                  label={pt('timeFormat', 'Time format')}
                  value={
                    configuration.timeFormat === '12_HOUR' || configuration.timeFormat === '12H'
                      ? pt('time12Hour', '12-hour')
                      : configuration.timeFormat === '24_HOUR' || configuration.timeFormat === '24H'
                        ? pt('time24Hour', '24-hour')
                        : formatTimeFormat(configuration.timeFormat)
                  }
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('weekStartDay', 'Week starts on')}
                  value={
                    WEEK_START_OPTIONS.find((d) => d.value === String(configuration.weekStartDay))
                      ? pt(
                          WEEK_START_OPTIONS.find((d) => d.value === String(configuration.weekStartDay)).labelKey,
                          formatWeekStartDay(configuration.weekStartDay),
                        )
                      : formatWeekStartDay(configuration.weekStartDay)
                  }
                  emptyLabel={notSet}
                />
                <DetailRow label={pt('defaultDecimalPlaces', 'Decimal places')} value={configuration.defaultDecimalPlaces} emptyLabel={notSet} />
                <DetailRow label={pt('defaultThousandSeparator', 'Thousand separator')} value={configuration.defaultThousandSeparator} emptyLabel={notSet} />
                <DetailRow label={pt('defaultDecimalSeparator', 'Decimal separator')} value={configuration.defaultDecimalSeparator} emptyLabel={notSet} />
              </DetailSection>

              <DetailSection title={pt('configPhone', 'Phone & WhatsApp')} icon={Phone}>
                <DetailRow label={pt('defaultMobileCountryIso2', 'Mobile country (ISO)')} value={configuration.defaultMobileCountryIso2} emptyLabel={notSet} />
                <DetailRow label={pt('defaultCountryCode', 'Phone country code')} value={configuration.defaultCountryCode} emptyLabel={notSet} />
                <DetailRow label={pt('defaultWhatsappCountryCode', 'WhatsApp country code')} value={configuration.defaultWhatsappCountryCode} emptyLabel={notSet} />
              </DetailSection>

              <DetailSection title={pt('configTax', 'Tax defaults')} icon={Receipt}>
                <DetailRow label={pt('defaultTaxCountryCode', 'Tax country')} value={configuration.defaultTaxCountryCode} emptyLabel={notSet} />
                <DetailRow label={pt('defaultTaxName', 'Tax name')} value={configuration.defaultTaxName} emptyLabel={notSet} />
                <DetailRow label={pt('defaultTaxPercentage', 'Tax %')} value={configuration.defaultTaxPercentage} emptyLabel={notSet} />
              </DetailSection>

              <DetailSection title={pt('configBooking', 'Booking defaults')} icon={CalendarClock}>
                <DetailRow label={pt('bookingSlotIntervalMinutes', 'Slot interval (min)')} value={configuration.bookingSlotIntervalMinutes} emptyLabel={notSet} />
                <DetailRow label={pt('bookingBufferBeforeMinutes', 'Buffer before (min)')} value={configuration.bookingBufferBeforeMinutes} emptyLabel={notSet} />
                <DetailRow label={pt('bookingBufferAfterMinutes', 'Buffer after (min)')} value={configuration.bookingBufferAfterMinutes} emptyLabel={notSet} />
                <DetailRow
                  label={pt('allowGuestBooking', 'Allow guest booking')}
                  value={formatConfigFlag(configuration.allowGuestBooking) === 'Yes' ? pt('yes', 'Yes') : pt('no', 'No')}
                  emptyLabel={notSet}
                />
              </DetailSection>

              <DetailSection title={pt('configPayment', 'Payment defaults')} icon={CreditCard}>
                <DetailRow
                  label={pt('allowOnlinePayment', 'Allow online payment')}
                  value={formatConfigFlag(configuration.allowOnlinePayment) === 'Yes' ? pt('yes', 'Yes') : pt('no', 'No')}
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('defaultPaymentMode', 'Payment mode')}
                  value={
                    PAYMENT_MODE_OPTIONS.find((o) => o.value === configuration.defaultPaymentMode)
                      ? pt(
                          PAYMENT_MODE_OPTIONS.find((o) => o.value === configuration.defaultPaymentMode).labelKey,
                          configuration.defaultPaymentMode,
                        )
                      : configuration.defaultPaymentMode
                  }
                  emptyLabel={notSet}
                />
                <DetailRow
                  label={pt('staticPaymentQrUrl', 'Payment QR URL')}
                  value={configuration.staticPaymentQrUrl}
                  href={configuration.staticPaymentQrUrl}
                  emptyLabel={notSet}
                />
              </DetailSection>
            </Card>
          </motion.div>

          {/* Payment method fees from product-catalog */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.1 }}>
            <PaymentMethodFeesSection tenantId={tenantId} />
          </motion.div>

          {storedUser && (
            <p className="text-center text-[10px] text-[#aebac1] pb-1">
              {pt('signedInAs', 'Signed in as')} <span className="font-medium text-[#8696a0]">{storedUser.fullName || storedUser.email}</span>
            </p>
          )}
        </div>
      </div>

      {/* Edit business profile modal */}
      <Modal
        open={editOpen}
        onClose={closeEdit}
        title={pt('edit', 'Edit profile')}
        subtitle={pt('editConfigurationSub', 'Update your workspace settings. Changes apply immediately after save.')}
        size="xl"
        headerAccent
        bodyClassName="px-4 py-3 sm:px-5"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={closeEdit} disabled={saving}>
              {pt('cancel', 'Cancel')}
            </Button>
            <Button variant="primary" size="md" onClick={handleSave} loading={saving} disabled={saving}>
              {pt('saveChanges', 'Save changes')}
            </Button>
          </>
        }
      >
        <FormSection title={pt('businessDetails', 'Business')}>
          <FormField
            label={pt('businessName', 'Business name')}
            value={draft.tenantName}
            onChange={(v) => setDraftField('tenantName', v)}
            required
            placeholder={pt('businessNamePh', 'Your brand name')}
          />
          <FormField
            label={pt('legalEntity', 'Legal entity')}
            value={draft.legalName}
            onChange={(v) => setDraftField('legalName', v)}
            placeholder={pt('legalEntityPh', 'Registered legal name')}
          />
          <FormSelect
            label={pt('businessType', 'Business type')}
            value={draft.businessType}
            onChange={(v) => setDraftField('businessType', v)}
            options={mapOptions(BUSINESS_TYPE_OPTIONS, pt)}
          />
          <FormSelect
            label={pt('businessDomain', 'Industry')}
            value={draft.businessDomain}
            onChange={(v) => setDraftField('businessDomain', v)}
            options={mapOptions(BUSINESS_DOMAIN_OPTIONS, pt)}
          />
          <FormField
            label={pt('taxNumber', 'Tax / GST')}
            value={draft.taxNumber}
            onChange={(v) => setDraftField('taxNumber', v)}
          />
          <FormField
            label={pt('logoUrl', 'Logo URL')}
            value={draft.logoUrl}
            onChange={(v) => setDraftField('logoUrl', v)}
            type="url"
            placeholder="https://..."
          />
        </FormSection>

        <FormSection title={pt('contactDetails', 'Contact')}>
          <FormField label={pt('email', 'Email')} type="email" value={draft.email} onChange={(v) => setDraftField('email', v)} required />
          <FormField label={pt('mobile', 'Mobile')} type="tel" value={draft.mobile} onChange={(v) => setDraftField('mobile', v)} placeholder="+91..." />
          <FormField label={pt('billingEmail', 'Billing email')} type="email" value={draft.billingEmail} onChange={(v) => setDraftField('billingEmail', v)} />
        </FormSection>

        <FormSection title={pt('localeSettings', 'Region & language')}>
          <FormField label={pt('countryCode', 'Country')} value={draft.countryCode} onChange={(v) => setDraftField('countryCode', v)} placeholder="IN" />
          <FormField label={pt('currencyCode', 'Currency')} value={draft.currencyCode} onChange={(v) => setDraftField('currencyCode', v)} placeholder="INR" />
          <FormField label={pt('timezone', 'Timezone')} value={draft.timezone} onChange={(v) => setDraftField('timezone', v)} placeholder="Asia/Kolkata" />
          <FormSelect label={pt('languageCode', 'Language')} value={draft.languageCode} onChange={(v) => setDraftField('languageCode', v)} options={mapOptions(LANGUAGE_OPTIONS, pt)} />
          <FormField label={pt('websiteUrl', 'Website')} type="url" value={draft.websiteUrl} onChange={(v) => setDraftField('websiteUrl', v)} />
        </FormSection>

        <FormSection title={pt('address', 'Address')}>
          <div className="sm:col-span-2">
            <FormField label={pt('addressLine1', 'Street')} value={draft.addressLine1} onChange={(v) => setDraftField('addressLine1', v)} />
          </div>
          <div className="sm:col-span-2">
            <FormField label={pt('addressLine2', 'Street (line 2)')} value={draft.addressLine2} onChange={(v) => setDraftField('addressLine2', v)} />
          </div>
          <FormField label={pt('city', 'City')} value={draft.city} onChange={(v) => setDraftField('city', v)} />
          <FormField label={pt('state', 'State')} value={draft.state} onChange={(v) => setDraftField('state', v)} />
          <FormField label={pt('postalCode', 'Postal code')} value={draft.postalCode} onChange={(v) => setDraftField('postalCode', v)} />
          <FormField label={pt('billingCountryCode', 'Country')} value={draft.billingCountryCode} onChange={(v) => setDraftField('billingCountryCode', v)} placeholder="IN" />
        </FormSection>
      </Modal>

      {/* Edit workspace defaults modal */}
      <Modal
        open={configEditOpen}
        onClose={closeConfigEdit}
        title={pt('editWorkspaceDefaults', 'Edit defaults')}
        subtitle={pt('editWorkspaceDefaultsSub', 'Update tenant configuration. Saved values are used across the app.')}
        size="xl"
        headerAccent
        bodyClassName="px-4 py-3 sm:px-5"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={closeConfigEdit} disabled={configSaving}>
              {pt('cancel', 'Cancel')}
            </Button>
            <Button variant="primary" size="md" onClick={handleConfigSave} loading={configSaving} disabled={configSaving}>
              {pt('saveChanges', 'Save changes')}
            </Button>
          </>
        }
      >
        <FormSection title={pt('configLocale', 'Locale & formats')}>
          <FormField label={pt('defaultCurrencyCode', 'Currency code')} value={configDraft.defaultCurrencyCode} onChange={(v) => setConfigDraftField('defaultCurrencyCode', v)} placeholder="BRL" required />
          <FormField label={pt('defaultCurrencySymbol', 'Currency symbol')} value={configDraft.defaultCurrencySymbol} onChange={(v) => setConfigDraftField('defaultCurrencySymbol', v)} placeholder="R$" />
          <FormField label={pt('defaultTimezone', 'Timezone')} value={configDraft.defaultTimezone} onChange={(v) => setConfigDraftField('defaultTimezone', v)} placeholder="America/Sao_Paulo" />
          <FormSelect label={pt('defaultLanguageCode', 'Language')} value={configDraft.defaultLanguageCode} onChange={(v) => setConfigDraftField('defaultLanguageCode', v)} options={mapOptions(LANGUAGE_OPTIONS, pt)} />
          <FormField label={pt('defaultLocale', 'Locale')} value={configDraft.defaultLocale} onChange={(v) => setConfigDraftField('defaultLocale', v)} placeholder="pt-BR" />
          <FormField label={pt('dateFormat', 'Date format')} value={configDraft.dateFormat} onChange={(v) => setConfigDraftField('dateFormat', v)} placeholder="DD-MM-YYYY" />
          <FormSelect label={pt('timeFormat', 'Time format')} value={configDraft.timeFormat} onChange={(v) => setConfigDraftField('timeFormat', v)} options={mapOptions(TIME_FORMAT_OPTIONS, pt)} />
          <FormSelect label={pt('weekStartDay', 'Week starts on')} value={configDraft.weekStartDay} onChange={(v) => setConfigDraftField('weekStartDay', v)} options={mapOptions(WEEK_START_OPTIONS, pt)} />
          <FormField label={pt('defaultDecimalPlaces', 'Decimal places')} type="number" value={configDraft.defaultDecimalPlaces} onChange={(v) => setConfigDraftField('defaultDecimalPlaces', v)} />
          <FormField label={pt('defaultThousandSeparator', 'Thousand separator')} value={configDraft.defaultThousandSeparator} onChange={(v) => setConfigDraftField('defaultThousandSeparator', v)} placeholder="." />
          <FormField label={pt('defaultDecimalSeparator', 'Decimal separator')} value={configDraft.defaultDecimalSeparator} onChange={(v) => setConfigDraftField('defaultDecimalSeparator', v)} placeholder="," />
        </FormSection>

        <FormSection title={pt('configPhone', 'Phone & WhatsApp')}>
          <FormField label={pt('defaultMobileCountryIso2', 'Mobile country (ISO)')} value={configDraft.defaultMobileCountryIso2} onChange={(v) => setConfigDraftField('defaultMobileCountryIso2', v)} placeholder="BR" />
          <FormField label={pt('defaultCountryCode', 'Phone country code')} value={configDraft.defaultCountryCode} onChange={(v) => setConfigDraftField('defaultCountryCode', v)} placeholder="55" />
          <FormField label={pt('defaultWhatsappCountryCode', 'WhatsApp country code')} value={configDraft.defaultWhatsappCountryCode} onChange={(v) => setConfigDraftField('defaultWhatsappCountryCode', v)} placeholder="55" />
        </FormSection>

        <FormSection title={pt('configTax', 'Tax defaults')}>
          <FormField label={pt('defaultTaxCountryCode', 'Tax country')} value={configDraft.defaultTaxCountryCode} onChange={(v) => setConfigDraftField('defaultTaxCountryCode', v)} placeholder="BR" />
          <FormField label={pt('defaultTaxName', 'Tax name')} value={configDraft.defaultTaxName} onChange={(v) => setConfigDraftField('defaultTaxName', v)} placeholder="VAT" />
          <FormField label={pt('defaultTaxPercentage', 'Tax %')} type="number" value={configDraft.defaultTaxPercentage} onChange={(v) => setConfigDraftField('defaultTaxPercentage', v)} />
        </FormSection>

        <FormSection title={pt('configBooking', 'Booking defaults')}>
          <FormField label={pt('bookingSlotIntervalMinutes', 'Slot interval (min)')} type="number" value={configDraft.bookingSlotIntervalMinutes} onChange={(v) => setConfigDraftField('bookingSlotIntervalMinutes', v)} />
          <FormField label={pt('bookingBufferBeforeMinutes', 'Buffer before (min)')} type="number" value={configDraft.bookingBufferBeforeMinutes} onChange={(v) => setConfigDraftField('bookingBufferBeforeMinutes', v)} />
          <FormField label={pt('bookingBufferAfterMinutes', 'Buffer after (min)')} type="number" value={configDraft.bookingBufferAfterMinutes} onChange={(v) => setConfigDraftField('bookingBufferAfterMinutes', v)} />
          <FormSelect label={pt('allowGuestBooking', 'Allow guest booking')} value={configDraft.allowGuestBooking} onChange={(v) => setConfigDraftField('allowGuestBooking', v)} options={mapOptions(YES_NO_OPTIONS, pt)} />
        </FormSection>

        <FormSection title={pt('configPayment', 'Payment defaults')}>
          <FormSelect label={pt('allowOnlinePayment', 'Allow online payment')} value={configDraft.allowOnlinePayment} onChange={(v) => setConfigDraftField('allowOnlinePayment', v)} options={mapOptions(YES_NO_OPTIONS, pt)} />
          <FormSelect label={pt('defaultPaymentMode', 'Payment mode')} value={configDraft.defaultPaymentMode} onChange={(v) => setConfigDraftField('defaultPaymentMode', v)} options={mapOptions(PAYMENT_MODE_OPTIONS, pt)} />
          <div className="sm:col-span-2">
            <FormField label={pt('staticPaymentQrUrl', 'Payment QR URL')} type="url" value={configDraft.staticPaymentQrUrl} onChange={(v) => setConfigDraftField('staticPaymentQrUrl', v)} placeholder="https://..." />
          </div>
        </FormSection>
      </Modal>
    </PageWrapper>
  );
};

export default UserProfile;
