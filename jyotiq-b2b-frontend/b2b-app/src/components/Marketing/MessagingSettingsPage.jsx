import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Moon,
  Info,
  Loader2,
  Check,
  AlertCircle,
  MoveRight,
  Clock,
  Gauge,
  RotateCcw,
  ArrowRight,
  Zap,
  TrendingUp,
} from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import TimePicker from '../ui/TimePicker';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import marketingService from '../../services/marketingService';
import {
  DAILY_MARKETING_LIMIT,
  WEEKLY_LIMIT_OPTIONS,
  DEFAULT_MESSAGING_SETTINGS,
  normalizeMessagingSettings,
  buildMessagingSettingsPayload,
  formatQuietTime,
  getMetaMessagingLimit,
  getNumberStatus,
  getBusinessHours,
  saveBusinessHours,
  resolveMetaTier,
  formatMetaTierLimit,
  META_MESSAGING_TIERS,
} from './messagingSettingsUtils';

const Toggle = ({ checked, onChange, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 disabled:opacity-50 disabled:cursor-not-allowed ${
      checked ? 'bg-[#1d4ed8]' : 'bg-slate-200 hover:bg-slate-300'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-1 ring-black/5 transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const PRESET_META = {
  2: { tagKey: 'presetRecommended', hintKey: 'presetRecommendedHint', tagClass: 'bg-emerald-100 text-emerald-700' },
  4: { tagKey: 'presetStandard', hintKey: 'presetStandardHint', tagClass: 'bg-slate-100 text-slate-500' },
  7: { tagKey: 'presetAggressive', hintKey: 'presetAggressiveHint', tagClass: 'bg-amber-100 text-amber-700' },
};

const minutesOf = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

/** 24h timeline bar — shades the muted window; overnight windows render as two segments. */
const QuietTimeline = ({ start, end }) => {
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s == null || e == null || s === e) return null;
  const pct = (min) => `${(min / 1440) * 100}%`;
  const segments = s < e ? [[s, e]] : [[s, 1440], [0, e]];
  return (
    <div className="mt-3">
      <div className="relative h-6 w-full overflow-hidden rounded-md bg-slate-100" role="img" aria-hidden="true">
        {segments.map(([a, b]) => (
          <div
            key={`${a}-${b}`}
            className="absolute inset-y-0 bg-indigo-300/70"
            style={{ left: pct(a), right: pct(1440 - b) }}
          />
        ))}
        {[360, 720, 1080].map((min) => (
          <div key={min} className="absolute inset-y-0 w-px bg-white/70" style={{ left: pct(min) }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[9px] font-medium tabular-nums text-slate-400">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
      </div>
    </div>
  );
};

const SectionCard = ({ icon: Icon, title, subtitle, badge, action, children }) => (
  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
    <div className="flex items-center gap-3 px-5 py-4">
      {Icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={17} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900 leading-tight">{title}</h3>
          {badge}
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{subtitle}</p>
      </div>
      {action}
    </div>
    {children && <div className="border-t border-slate-100 px-5 py-4">{children}</div>}
  </section>
);

const SummaryRow = ({ icon: Icon, label, value, accent = false }) => (
  <div className="flex items-center gap-3 px-4 py-2.5">
    <div
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
        accent ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {Icon && <Icon size={13} />}
    </div>
    <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-500">{label}</span>
    <span className="shrink-0 text-[11px] font-bold text-slate-900">{value}</span>
  </div>
);

const SkeletonRow = () => (
  <div className="flex items-center gap-3 px-4 py-2.5">
    <div className="h-7 w-7 shrink-0 animate-pulse rounded-lg bg-slate-100" />
    <div className="h-3 flex-1 animate-pulse rounded bg-slate-100" />
    <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
  </div>
);

/** Read-only card: Meta's portfolio-level daily messaging limit + full tier track. */
const MetaLimitCard = ({ meta, loading, failed, ms, numberStatus }) => {
  const { index } = resolveMetaTier(meta);
  const numericLimit = Number.isFinite(Number(meta?.limit)) ? Number(meta.limit) : null;
  // Raw tier label from the API (e.g. "TIER_250", "UNTIERED") — displayed as-is.
  const tierLabel = typeof meta?.tier === 'string' && meta.tier.trim() ? meta.tier.trim() : null;
  // No known tier, no raw label AND no numeric limit → nothing reliable to show.
  const unknown = index < 0 && numericLimit === null && !tierLabel;
  const tierValue = (t) => (!t ? '—' : formatMetaTierLimit(t.limit) ?? ms('metaUnlimitedValue'));

  return (
    <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <div className="flex items-center gap-3 px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Zap size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold leading-tight text-slate-900">{ms('metaTitle')}</h3>
            <span className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">
              {ms('metaBadge')}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{ms('metaSubtitle')}</p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-5 py-4">
        {loading ? (
          <div className="space-y-3">
            <div className="h-5 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
            <div className="h-[88px] w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : failed || !meta || unknown ? (
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <AlertCircle size={12} className="shrink-0" /> {ms('metaUnavailable')}
          </p>
        ) : (
          <>
            {numberStatus && Number(numberStatus.webhook_subscribed) !== 0 && (
              <div className="mb-3 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                  Number(numberStatus.webhook_subscribed) === 1
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : Number(numberStatus.webhook_subscribed) === 0
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : 'border-slate-300 bg-slate-50 text-slate-600'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${
                    Number(numberStatus.webhook_subscribed) === 1
                      ? 'bg-emerald-500'
                      : Number(numberStatus.webhook_subscribed) === 0
                        ? 'bg-rose-500'
                        : 'bg-slate-400'
                  }`} />
                  {Number(numberStatus.webhook_subscribed) === 1
                    ? ms('webhookHealthActive')
                    : Number(numberStatus.webhook_subscribed) === 0
                      ? ms('webhookHealthInactive')
                      : ms('webhookHealthUnknown')}
                </span>
                {numberStatus.connection_state ? (() => {
                  const friendly = {
                    CONNECTED: ms('stateConnected'),
                    FLAGGED: ms('stateFlagged'),
                    RESTRICTED: ms('stateRestricted'),
                    BANNED: ms('stateBanned'),
                  }[String(numberStatus.connection_state || '').toUpperCase()] || numberStatus.connection_state;
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600" title={numberStatus.connection_state}>
                      {friendly}
                    </span>
                  );
                })() : null}
              </div>
            )}
            {(numberStatus?.restriction_type || numberStatus?.ban_state) && (
              <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-rose-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-rose-900">{ms('restrictionTitle')}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-rose-800">
                    {ms('restrictionBody', { type: numberStatus.restriction_type || numberStatus.ban_state })}
                    {numberStatus.restriction_expiry ? ` · ${ms('restrictionExpiry', { date: new Date(numberStatus.restriction_expiry).toLocaleDateString() })}` : ''}
                    {numberStatus.violation_type ? ` · ${numberStatus.violation_type}` : ''}
                  </p>
                  <a
                    href="https://business.facebook.com/business-support-home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 underline hover:text-rose-900"
                  >
                    {ms('restrictionCta')}
                  </a>
                </div>
              </div>
            )}
            {meta?.warmup?.isWarmupActive && (
              <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-amber-900">
                    {ms('warmupBadge', { day: (meta.warmup.warmupDay ?? 0) + 1 })}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-amber-800">
                    {ms('warmupHint', { limit: meta.warmup.warmupDailyLimit ?? meta.effectiveDailyLimit ?? meta.limit ?? '—' })}
                  </p>
                </div>
              </div>
            )}
            {/* Full tier track — current tier elevated like WhatsApp Manager */}
            {index >= 0 ? (
              <div className="relative mt-4 flex min-h-[88px] rounded-xl bg-slate-100">
                {META_MESSAGING_TIERS.map((t, i) => (
                  <div
                    key={t.key}
                    className={`relative min-w-0 flex-1 ${i > 0 ? 'border-l border-slate-200' : ''}`}
                  >
                    {i === index ? (
                      <div className="absolute inset-x-1 -inset-y-2 z-10 flex min-w-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-2 text-center shadow-[0_6px_16px_rgba(15,23,42,0.10)]">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-emerald-700">
                          {ms('metaTierNow')}
                        </span>
                        <span className="mt-1.5 text-lg font-bold leading-none text-slate-900">
                          {tierValue(t)}
                        </span>
                        <span className="mt-1 hidden text-[9px] font-medium leading-snug text-slate-500 sm:block">
                          {ms('metaTierDesc')}
                        </span>
                      </div>
                    ) : (
                      <div className="flex h-full items-center justify-center px-1 text-center text-[12px] font-semibold text-slate-400">
                        <span className="truncate">{tierValue(t)}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              // Tier key not on the standard ladder (e.g. UNTIERED) — show Meta's raw label.
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-lg font-bold leading-none text-slate-900">{tierLabel ?? '—'}</span>
                {numericLimit !== null && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    ({ms('metaPerDay', { count: formatMetaTierLimit(numericLimit) })})
                  </span>
                )}
              </div>
            )}
            {index === META_MESSAGING_TIERS.length - 1 && (
              <p className="mt-2.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                <Check size={11} strokeWidth={3} /> {ms('metaTopTier')}
              </p>
            )}

            <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5">
              <li className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-500">
                <Info size={12} className="mt-px shrink-0 text-slate-400" />
                {ms('metaSharedNote')}
              </li>
              <li className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-500">
                <TrendingUp size={12} className="mt-px shrink-0 text-slate-400" />
                {ms('metaUpgradeNote')}
              </li>
            </ul>
          </>
        )}
      </div>
    </section>
  );
};

export default function MessagingSettingsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const toast = useToast();
  const ms = (key, vars) => {
    let text = t(`messagingSettings.${key}`);
    if (vars && typeof text === 'string') {
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), String(value));
      });
    }
    return text;
  };

  const [settings, setSettings] = useState(DEFAULT_MESSAGING_SETTINGS);
  const [savedSettings, setSavedSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [metaLimit, setMetaLimit] = useState(null);
  const [numberStatus, setNumberStatus] = useState(null);
  // Task #65: business hours + away auto-reply
  const [bizHours, setBizHours] = useState({ away_enabled: false, away_message: '', hours: { days: [1, 2, 3, 4, 5], open: '09:00', close: '18:00' } });
  const [bizHoursSaving, setBizHoursSaving] = useState(false);
  const [bizHoursSaved, setBizHoursSaved] = useState(false);

  const toggleBizDay = (d) => setBizHours((p) => {
    const cur = Array.isArray(p.hours?.days) ? p.hours.days : [];
    const days = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort((a, b) => a - b);
    return { ...p, hours: { ...(p.hours || {}), days } };
  });

  const saveBizHours = async () => {
    setBizHoursSaving(true);
    const ok = await saveBusinessHours({
      away_enabled: bizHours.away_enabled,
      away_message: bizHours.away_message,
      hours_json: bizHours.hours,
    });
    setBizHoursSaving(false);
    setBizHoursSaved(ok);
    if (ok) setTimeout(() => setBizHoursSaved(false), 2500);
  };
  const [metaLimitLoading, setMetaLimitLoading] = useState(true);
  const [metaLimitFailed, setMetaLimitFailed] = useState(false);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setLoadFailed(false);
    try {
      const res = await marketingService.getMessagingSettings();
      if (res?.responseCode === '00') {
        // The marketing cap is mandatory — always treat it as enabled even if an older record says otherwise.
        const normalized = { ...normalizeMessagingSettings(res), frequencyCapEnabled: true };
        setSettings(normalized);
        setSavedSettings(normalized);
      } else {
        setLoadFailed(true);
      }
    } catch {
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer the initial fetch past the effect body (setState must not run synchronously in effects).
    const id = setTimeout(loadSettings, 0);
    return () => clearTimeout(id);
  }, [loadSettings]);

  // Meta portfolio limit — independent of saved settings; read-only.
  useEffect(() => {
    let cancelled = false;
    getNumberStatus()
      .then((s) => { if (!cancelled) setNumberStatus(s); })
      .catch(() => { });
    getBusinessHours()
      .then((bh) => {
        if (!cancelled && bh) {
          const safeHours = bh.hours_json && typeof bh.hours_json === 'object' ? bh.hours_json : {};
          setBizHours({
            away_enabled: !!bh.away_enabled,
            away_message: bh.away_message || '',
            hours: {
              days: Array.isArray(safeHours.days) ? safeHours.days.map(Number).filter((n) => n >= 0 && n <= 6) : [1, 2, 3, 4, 5],
              open: typeof safeHours.open === 'string' ? safeHours.open : '09:00',
              close: typeof safeHours.close === 'string' ? safeHours.close : '18:00',
            },
          });
        }
      })
      .catch(() => { });
    getMetaMessagingLimit()
      .then((data) => {
        if (!cancelled) setMetaLimit(data);
      })
      .catch(() => {
        if (!cancelled) setMetaLimitFailed(true);
      })
      .finally(() => {
        if (!cancelled) setMetaLimitLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sidebar summary — Meta tier value ('2,000' | 'Unlimited' | raw tier label | '…' | '—').
  const metaTierInfo = resolveMetaTier(metaLimit).tier;
  const metaLimitLabel = metaLimitLoading
    ? '…'
    : metaLimitFailed
      ? '—'
      : metaTierInfo
        ? formatMetaTierLimit(metaTierInfo.limit) ?? ms('metaUnlimitedValue')
        : metaLimit?.tier || '—';

  const quietTimesValid =
    !settings.quietHoursEnabled || settings.quietHoursStart !== settings.quietHoursEnd;

  // Compare normalized payloads so cosmetic differences never fake a dirty state.
  const isDirty =
    savedSettings !== null &&
    JSON.stringify(buildMessagingSettingsPayload({ ...settings, frequencyCapEnabled: true }))
      !== JSON.stringify(buildMessagingSettingsPayload(savedSettings));

  const canSave = !isLoading && !isSaving && !loadFailed && quietTimesValid && isDirty;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = buildMessagingSettingsPayload({ ...settings, frequencyCapEnabled: true });
      const res = await marketingService.saveMessagingSettings(payload);
      if (res?.responseCode === '00') {
        toast.success(ms('saveSuccess'));
        setSavedSettings({ ...normalizeMessagingSettings(payload), frequencyCapEnabled: true });
      } else {
        toast.error(res?.responseMessage || ms('saveFailed'));
      }
    } catch {
      toast.error(ms('saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (savedSettings) setSettings(savedSettings);
  };

  return (
    <PageWrapper title={ms('pageTitle')} icon={ShieldCheck} contentClass="overflow-y-auto">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-5">
        {loadFailed && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertCircle size={15} className="shrink-0 text-amber-600" />
            <p className="flex-1">{ms('loadFailed')}</p>
            <button
              type="button"
              onClick={loadSettings}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[10px] font-bold text-amber-800 transition-colors hover:bg-amber-100"
            >
              <RotateCcw size={11} /> {ms('retry')}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* ─── Main column: configuration controls ─── */}
          <div className="space-y-4 lg:col-span-9">
            {/* Meta daily messaging limit (read-only, portfolio-level) */}
            <MetaLimitCard
              meta={metaLimit}
              loading={metaLimitLoading}
              failed={metaLimitFailed}
              ms={ms}
              numberStatus={numberStatus}
            />

            {/* Per-contact marketing frequency cap (mandatory) */}
            <SectionCard
              icon={ShieldCheck}
              title={ms('capTitle')}
              subtitle={ms('capSubtitle')}
              badge={
                <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700">
                  {ms('applied')}
                </span>
              }
            >
              {isLoading ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-[104px] animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : (
                <div
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                  role="radiogroup"
                  aria-label={ms('capTitle')}
                >
                  {WEEKLY_LIMIT_OPTIONS.map((limit) => {
                    const selected = settings.weeklyLimit === limit;
                    const preset = PRESET_META[limit];
                    return (
                      <button
                        key={limit}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isSaving}
                        onClick={() => setSettings((prev) => ({ ...prev, weeklyLimit: limit }))}
                        className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                          selected
                            ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm'
                            : 'border-[#e9edef] bg-white hover:border-[#93c5fd] hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${preset?.tagClass || 'bg-slate-100 text-slate-500'}`}>
                            {preset ? ms(preset.tagKey) : ''}
                          </span>
                          <span
                            className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 transition-colors ${
                              selected ? 'border-[#1d4ed8] bg-[#1d4ed8]' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <Check size={10} strokeWidth={3.5} className="text-white" />}
                          </span>
                        </div>
                        <p className={`mt-3 text-2xl font-bold leading-none ${selected ? 'text-[#1d4ed8]' : 'text-slate-900'}`}>
                          {limit}
                          <span className="ml-1 text-[11px] font-semibold text-slate-500">{ms('perWeekSuffix')}</span>
                        </p>
                        <p className="mt-1.5 text-[10px] leading-snug text-slate-500">{preset ? ms(preset.hintKey) : ''}</p>
                      </button>
                    );
                  })}
                </div>
              )}
              <ul className="mt-4 space-y-1.5">
                <li className="flex items-start gap-1.5 text-[11px] text-slate-500">
                  <Info size={12} className="mt-0.5 shrink-0 text-slate-400" />
                  {ms('dailyGuardrail', { count: DAILY_MARKETING_LIMIT })}
                </li>
                <li className="flex items-start gap-1.5 text-[11px] text-slate-500">
                  <Info size={12} className="mt-0.5 shrink-0 text-slate-400" />
                  {ms('replyExempt')}
                </li>
                <li className="flex items-start gap-1.5 text-[11px] text-slate-500">
                  <Info size={12} className="mt-0.5 shrink-0 text-slate-400" />
                  {ms('utilityExempt')}
                </li>
              </ul>
            </SectionCard>

            {/* Quiet hours (optional) */}
            <SectionCard
              icon={Moon}
              title={ms('quietTitle')}
              subtitle={ms('quietSubtitle')}
              action={
                <Toggle
                  checked={settings.quietHoursEnabled}
                  disabled={isLoading || isSaving}
                  onChange={(v) => setSettings((prev) => ({ ...prev, quietHoursEnabled: v }))}
                />
              }
            >
              {settings.quietHoursEnabled && (
                <>
                  <div className="flex items-end gap-3">
                    <div className="flex-1 space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {ms('quietFrom')}
                      </label>
                      <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-[12px] font-semibold text-slate-900">
                        <TimePicker
                          value={settings.quietHoursStart}
                          onChange={(v) => setSettings((prev) => ({ ...prev, quietHoursStart: v }))}
                          compact
                          aria-label={ms('quietFrom')}
                        />
                      </div>
                    </div>
                    <MoveRight size={16} className="mb-3 shrink-0 text-slate-400" />
                    <div className="flex-1 space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {ms('quietUntil')}
                      </label>
                      <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-[12px] font-semibold text-slate-900">
                        <TimePicker
                          value={settings.quietHoursEnd}
                          onChange={(v) => setSettings((prev) => ({ ...prev, quietHoursEnd: v }))}
                          compact
                          aria-label={ms('quietUntil')}
                        />
                      </div>
                    </div>
                  </div>
                  {quietTimesValid ? (
                    <>
                      <QuietTimeline start={settings.quietHoursStart} end={settings.quietHoursEnd} />
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">
                        <Moon size={11} />
                        {ms('quietSummary', {
                          start: formatQuietTime(settings.quietHoursStart),
                          end: formatQuietTime(settings.quietHoursEnd),
                        })}
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#e53935]">
                      <AlertCircle size={11} /> {ms('quietSameTimeError')}
                    </p>
                  )}
                  <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-slate-500">
                    <Info size={12} className="mt-0.5 shrink-0 text-slate-400" />
                    {ms('quietNote')}
                  </p>
                </>
              )}
            </SectionCard>

            {/* Task #65: Business hours + away auto-reply */}
            <SectionCard icon={Clock} title={ms('businessHoursTitle')} subtitle={ms('businessHoursSub')}>
              <div className="px-5 py-4 space-y-4">
                {/* Toggle row — pill switch + status */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-800">{ms('awayReplyToggle')}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {bizHours.away_enabled ? ms('awayStatusOn') : ms('awayStatusOff')}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bizHours.away_enabled}
                    onClick={() => setBizHours((p) => ({ ...p, away_enabled: !p.away_enabled }))}
                    className={`flex h-6 w-11 shrink-0 items-center overflow-hidden rounded-full px-0.5 transition-colors ${bizHours.away_enabled ? 'justify-end bg-emerald-500' : 'justify-start bg-slate-300'}`}
                  >
                    <span className="h-5 w-5 rounded-full bg-white shadow" />
                  </button>
                </div>

                {bizHours.away_enabled && (
                  <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5">
                    {/* Business days — full width */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{ms('businessDays')}</label>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(ms('dayLabels') || '').split(' ').filter(Boolean).map((lbl, d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => toggleBizDay(d)}
                            className={`h-8 min-w-9 flex-1 rounded-lg border text-[10px] font-bold transition-colors ${(Array.isArray(bizHours.hours?.days) ? bizHours.hours.days : []).includes(d) ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700'}`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    {/* Hours — full width, aligned row */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{ms('businessHoursLabel')}</label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input type="time" value={bizHours.hours.open}
                          onChange={(e) => setBizHours((p) => ({ ...p, hours: { ...p.hours, open: e.target.value } }))}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40" />
                        <span className="shrink-0 text-[10px] font-semibold text-slate-400">{ms('toSeparator')}</span>
                        <input type="time" value={bizHours.hours.close}
                          onChange={(e) => setBizHours((p) => ({ ...p, hours: { ...p.hours, close: e.target.value } }))}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40" />
                      </div>
                    </div>
                    {/* Away message — full width */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{ms('awayMessageLabel')}</label>
                      <textarea
                        value={bizHours.away_message}
                        onChange={(e) => setBizHours((p) => ({ ...p, away_message: e.target.value }))}
                        rows={2}
                        maxLength={500}
                        placeholder={ms('awayMessagePlaceholder')}
                        className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <p className="text-[10px] font-semibold text-emerald-600">{bizHoursSaved ? ms('businessHoursSaved') : ''}</p>
                  <button
                    type="button"
                    onClick={saveBizHours}
                    disabled={bizHoursSaving}
                    className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:opacity-50"
                  >
                    {bizHoursSaving ? '...' : ms('saveBusinessHours')}
                  </button>
                </div>
              </div>
            </SectionCard>

            {/* Save — sticky so it's always reachable */}
            <div className="sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-5 py-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.08)] backdrop-blur">
              <div className="flex items-center gap-2.5">
                <p className="text-[11px] text-slate-400">{ms('saveHint')}</p>
                {isDirty && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    {ms('unsavedChanges')}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RotateCcw size={13} /> {ms('reset')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1d4ed8] px-6 py-2.5 text-[12px] font-bold text-white shadow-sm transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : null}
                  {isSaving ? ms('saving') : ms('save')}
                </button>
              </div>
            </div>
          </div>

          {/* ─── Side column: context + live summary ─── */}
          <aside className="space-y-4 lg:col-span-3 lg:sticky lg:top-0">
            {/* Why limits matter */}
            <section className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/80 to-white px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Gauge size={17} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 leading-tight">{ms('whyTitle')}</h3>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-600">{ms('whyBody')}</p>
              <ul className="mt-3 space-y-2">
                {['whyPoint1', 'whyPoint2', 'whyPoint3'].map((key) => (
                  <li key={key} className="flex items-start gap-2 text-[11px] font-medium text-slate-700">
                    <Check size={12} strokeWidth={3} className="mt-0.5 shrink-0 text-emerald-600" />
                    {ms(key)}
                  </li>
                ))}
              </ul>
            </section>

            {/* Live protection summary */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {ms('protectionTitle')}
                </h3>
              </div>
              {isLoading ? (
                <div className="divide-y divide-slate-100">
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  <SummaryRow
                    icon={Zap}
                    label={ms('protectionMeta')}
                    value={metaLimitLabel}
                  />
                  <SummaryRow
                    icon={ShieldCheck}
                    label={ms('protectionWeekly')}
                    value={ms('protectionWeeklyValue', { count: settings.weeklyLimit })}
                    accent
                  />
                  <SummaryRow
                    icon={Clock}
                    label={ms('protectionDaily')}
                    value={ms('protectionDailyValue', { count: DAILY_MARKETING_LIMIT })}
                  />
                  <SummaryRow
                    icon={Moon}
                    label={ms('protectionQuiet')}
                    value={
                      settings.quietHoursEnabled
                        ? `${formatQuietTime(settings.quietHoursStart)} – ${formatQuietTime(settings.quietHoursEnd)} IST`
                        : ms('protectionQuietOff')
                    }
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => navigate('/dashboard/whatsapp/logs')}
                className="flex w-full items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-left text-[10px] font-semibold text-blue-600 transition-colors hover:bg-slate-100/70 hover:text-blue-700"
              >
                {ms('viewSkipped')}
                <ArrowRight size={12} />
              </button>
            </section>
          </aside>
        </div>
      </div>
    </PageWrapper>
  );
}
