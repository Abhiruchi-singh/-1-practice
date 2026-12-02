import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  Maximize2,
  Megaphone,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { COUNTRY_CODES, resolveContactCountryCode, resolveContactDisplayName } from '../../constants/countryCodes';
import { useLanguage } from '../../i18n';
import {
  AUDIENCE_MODE,
  AUDIENCE_MODE_OPTIONS,
  AUDIENCE_SEGMENT_SOURCE,
  MEMBERSHIP_CAMPAIGN_ACTION,
  buildSelectedContactKeySet,
  countAdvancedAudienceFilters,
  DEFAULT_AUDIENCE_FILTERS,
  formatCampaignDate,
  getAudienceDateLocale,
  getCampaignDisplayName,
  getCampaignIdValue,
  getContactOptInState,
  hasActiveAudienceFilters,
  isContactEligibleForConsentMode,
  isContactInAudienceSelection,
  normalizeAudienceFiltersInput,
  sortCampaignsByDateDesc,
} from './campaignAudienceUtils';

function useCampaignFormT() {
  const { t } = useLanguage();
  return useCallback((key, vars) => {
    const fullKey = `marketing.createCampaignForm.${key}`;
    let text = t(fullKey);
    // LanguageContext returns the key path when missing — treat that as unresolved.
    if (typeof text !== 'string' || text === fullKey) {
      text = key;
    }
    if (vars && typeof text === 'string') {
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), String(value));
      });
    }
    return text;
  }, [t]);
}

function useCampaignFormDateLocale() {
  const { language } = useLanguage();
  return getAudienceDateLocale(language);
}

export const CAMPAIGN_CONTACT_PICKER_GRID_COMPACT =
  'grid grid-cols-[32px_minmax(0,1fr)_minmax(120px,220px)_minmax(140px,200px)] items-center gap-x-3';

export const CAMPAIGN_CONTACT_PICKER_GRID_FOCUS =
  'grid grid-cols-[32px_minmax(0,1.2fr)_minmax(160px,280px)_minmax(160px,220px)] items-center gap-x-4';

export const CAMPAIGN_CONTACT_PICKER_GRID_FILTERED =
  'grid grid-cols-[32px_minmax(108px,1.2fr)_minmax(72px,0.85fr)_minmax(88px,1fr)_minmax(96px,1fr)] items-center gap-x-3';

export const CAMPAIGN_CONTACT_PICKER_GRID_FILTERED_FOCUS =
  'grid grid-cols-[32px_minmax(128px,1.5fr)_minmax(80px,1fr)_minmax(96px,1.1fr)_minmax(104px,1.15fr)] items-center gap-x-3 lg:gap-x-4';

const CAMPAIGN_CONTACTS_H_TRACK_WRAP_CLASS =
  'contacts-table-h-track-wrap border-t border-[#e2e8f0] bg-[#f8fafc]/95 backdrop-blur-sm px-4 py-2.5';

/** Synced horizontal scroll track — matches Audience / AllContactsTable behavior. */
const CampaignContactPickerHorizontalScrollShell = ({
  scrollContainerRef,
  scrollContainerEl = null,
  contentKey,
  fixedTrackZIndex = 40,
  /** When true, always show synced track (Audience-style). When false, only when columns overflow. */
  alwaysShowHorizontalScroll = false,
  children,
}) => {
  const ft = useCampaignFormT();
  const shellRef = useRef(null);
  const bodyRef = useRef(null);
  const contentRef = useRef(null);
  const trackRef = useRef(null);
  const fixedTrackRef = useRef(null);
  const trackAnchorRef = useRef(null);
  const isSyncingScroll = useRef(false);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [useFixedTrack, setUseFixedTrack] = useState(false);
  const [trackLayout, setTrackLayout] = useState({ left: 0, width: 0, bottom: 0 });

  const measureScrollMetrics = useCallback(() => {
    const contentEl = contentRef.current;
    const bodyEl = bodyRef.current;
    const shellEl = shellRef.current;
    if (contentEl) {
      setScrollWidth(contentEl.scrollWidth);
    }
    setViewportWidth(bodyEl?.clientWidth ?? shellEl?.clientWidth ?? 0);
  }, []);

  const hasColumnOverflow = viewportWidth > 0 && scrollWidth > viewportWidth + 1;
  const showHorizontalScroll = alwaysShowHorizontalScroll || hasColumnOverflow;
  const trackClassName = alwaysShowHorizontalScroll
    ? 'contacts-table-h-track'
    : 'contacts-table-h-track contacts-table-h-track--auto';

  useLayoutEffect(() => {
    measureScrollMetrics();
    const contentEl = contentRef.current;
    const bodyEl = bodyRef.current;
    const shellEl = shellRef.current;
    if (!contentEl && !bodyEl && !shellEl) return undefined;

    const observer = new ResizeObserver(measureScrollMetrics);
    if (contentEl) observer.observe(contentEl);
    if (bodyEl) observer.observe(bodyEl);
    if (shellEl) observer.observe(shellEl);
    window.addEventListener('resize', measureScrollMetrics);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureScrollMetrics);
    };
  }, [contentKey, measureScrollMetrics]);

  useLayoutEffect(() => {
    if (!showHorizontalScroll && bodyRef.current) {
      bodyRef.current.scrollLeft = 0;
    }
    measureScrollMetrics();
  }, [showHorizontalScroll, measureScrollMetrics]);

  const syncHorizontalScroll = useCallback((source, scrollLeft) => {
    if (isSyncingScroll.current) return;
    isSyncingScroll.current = true;
    if (source !== 'body' && bodyRef.current) {
      bodyRef.current.scrollLeft = scrollLeft;
    }
    if (source !== 'track' && trackRef.current) {
      trackRef.current.scrollLeft = scrollLeft;
    }
    if (source !== 'fixed' && fixedTrackRef.current) {
      fixedTrackRef.current.scrollLeft = scrollLeft;
    }
    isSyncingScroll.current = false;
  }, []);

  const resolveScrollContainer = useCallback(
    () => scrollContainerEl ?? scrollContainerRef?.current ?? null,
    [scrollContainerEl, scrollContainerRef],
  );

  const updateTrackPlacement = useCallback(() => {
    const scrollEl = resolveScrollContainer();
    const shellEl = shellRef.current;
    const anchorEl = trackAnchorRef.current;

    if (!scrollEl || !shellEl || !anchorEl || !showHorizontalScroll) {
      setUseFixedTrack(false);
      return;
    }

    const scrollRect = scrollEl.getBoundingClientRect();
    const shellRect = shellEl.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();

    const tableInView = shellRect.top < scrollRect.bottom && shellRect.bottom > scrollRect.top;
    const anchorBelowViewport = anchorRect.top >= scrollRect.bottom - 2;

    setUseFixedTrack(tableInView && anchorBelowViewport);
    setTrackLayout({
      left: anchorRect.left,
      width: anchorRect.width,
      bottom: Math.max(0, window.innerHeight - scrollRect.bottom),
    });
  }, [resolveScrollContainer, showHorizontalScroll]);

  useLayoutEffect(() => {
    updateTrackPlacement();
    const scrollEl = resolveScrollContainer();
    const shellEl = shellRef.current;
    if (!scrollEl) return undefined;

    scrollEl.addEventListener('scroll', updateTrackPlacement, { passive: true });
    window.addEventListener('resize', updateTrackPlacement);

    let shellObserver;
    if (shellEl) {
      shellObserver = new ResizeObserver(updateTrackPlacement);
      shellObserver.observe(shellEl);
    }

    return () => {
      scrollEl.removeEventListener('scroll', updateTrackPlacement);
      window.removeEventListener('resize', updateTrackPlacement);
      shellObserver?.disconnect();
    };
  }, [resolveScrollContainer, updateTrackPlacement, contentKey, scrollContainerEl, showHorizontalScroll]);

  useLayoutEffect(() => {
    const scrollLeft = bodyRef.current?.scrollLeft ?? 0;
    if (useFixedTrack && fixedTrackRef.current) {
      fixedTrackRef.current.scrollLeft = scrollLeft;
    } else if (!useFixedTrack && trackRef.current) {
      trackRef.current.scrollLeft = scrollLeft;
    }
  }, [useFixedTrack, scrollWidth]);

  const renderHorizontalTrack = (ref, source) => (
    <div
      ref={ref}
      className={trackClassName}
      onScroll={(event) => syncHorizontalScroll(source, event.currentTarget.scrollLeft)}
      role="scrollbar"
      aria-orientation="horizontal"
      aria-label={ft('scrollContactTable')}
    >
      <div style={{ width: scrollWidth || '100%', height: 1 }} aria-hidden />
    </div>
  );

  // Prefer full available width so wide focus layouts don't leave empty space on the right.
  // Keep a 720px floor so narrow viewports still get horizontal scroll.
  const contentClassName = showHorizontalScroll
    ? alwaysShowHorizontalScroll
      ? 'w-full min-w-[720px]'
      : 'w-max min-w-full'
    : 'w-full min-w-0';

  return (
    <div ref={shellRef} className="contacts-table-shell w-full min-w-0">
      <div
        ref={bodyRef}
        className={showHorizontalScroll ? 'contacts-table-body-scroll' : 'w-full min-w-0'}
        onScroll={
          showHorizontalScroll
            ? (event) => syncHorizontalScroll('body', event.currentTarget.scrollLeft)
            : undefined
        }
      >
        <div ref={contentRef} className={contentClassName}>
          {children}
        </div>
      </div>

      {showHorizontalScroll ? (
        <>
          <div
            ref={trackAnchorRef}
            className={`${CAMPAIGN_CONTACTS_H_TRACK_WRAP_CLASS} ${useFixedTrack ? 'invisible' : ''}`}
          >
            {!useFixedTrack ? (
              renderHorizontalTrack(trackRef, 'track')
            ) : (
              <div className={trackClassName} aria-hidden>
                <div style={{ width: scrollWidth || '100%', height: 1 }} />
              </div>
            )}
          </div>

          {useFixedTrack && typeof document !== 'undefined' ? createPortal(
            <div
              className={`${CAMPAIGN_CONTACTS_H_TRACK_WRAP_CLASS} contacts-table-h-track-wrap--fixed`}
              style={{
                position: 'fixed',
                left: trackLayout.left,
                width: trackLayout.width,
                bottom: trackLayout.bottom,
                zIndex: fixedTrackZIndex,
              }}
            >
              {renderHorizontalTrack(fixedTrackRef, 'fixed')}
            </div>,
            resolveScrollContainer()?.closest('[role="dialog"]') ?? document.body,
          ) : null}
        </>
      ) : null}
    </div>
  );
};

export const CampaignAudienceSectionHeader = ({ title, count, tone = 'primary' }) => {
  const toneClasses = {
    primary: {
      wrap: 'border-[#bfdbfe] bg-[#eff6ff]',
      text: 'text-[#1e40af]',
    },
    danger: {
      wrap: 'border-[#fecaca] bg-[#fef2f2]',
      text: 'text-[#b91c1c]',
    },
    muted: {
      wrap: 'border-[#e9edef] bg-[#f8fafc]',
      text: 'text-[#667781]',
    },
  };
  const styles = toneClasses[tone] || toneClasses.primary;

  return (
  <div
    className={`sticky top-0 z-[1] border-b px-4 py-2 ${styles.wrap}`}
  >
    <p className={`text-[11px] font-semibold ${styles.text}`}>
      {title}
      {typeof count === 'number' ? (
        <span className="ml-1.5 font-bold tabular-nums">({count})</span>
      ) : null}
    </p>
  </div>
  );
};

const getAudienceModeBadge = (optionId, excludedTotal, includedTotal, filteredTotal = 0) => {
  if (optionId === AUDIENCE_MODE.EXCEPT && excludedTotal > 0) return excludedTotal;
  if (optionId === AUDIENCE_MODE.ONLY_THESE && includedTotal > 0) return includedTotal;
  if (optionId === AUDIENCE_MODE.CUSTOM_FILTER && filteredTotal > 0) return filteredTotal;
  return null;
};

const AUDIENCE_MODE_ICONS = {
  [AUDIENCE_MODE.ALL]: Users,
  [AUDIENCE_MODE.EXCEPT]: UserMinus,
  [AUDIENCE_MODE.ONLY_THESE]: UserCheck,
  [AUDIENCE_MODE.CUSTOM_FILTER]: Filter,
};

const AUDIENCE_MODE_ICON_THEMES = {
  [AUDIENCE_MODE.ALL]: {
    iconBg: 'bg-[#eff6ff]',
    iconColor: 'text-[#2563eb]',
  },
  [AUDIENCE_MODE.EXCEPT]: {
    iconBg: 'bg-[#fff7ed]',
    iconColor: 'text-[#ea580c]',
  },
  [AUDIENCE_MODE.ONLY_THESE]: {
    iconBg: 'bg-[#f0fdf4]',
    iconColor: 'text-[#16a34a]',
  },
  [AUDIENCE_MODE.CUSTOM_FILTER]: {
    iconBg: 'bg-[#faf5ff]',
    iconColor: 'text-[#9333ea]',
  },
};

const AudienceModeRadioCircle = ({ isActive, compact = false }) => (
  <span
    aria-hidden
    className={`flex shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
      compact ? 'mt-1 h-4 w-4' : 'mt-0.5 h-[18px] w-[18px]'
    } ${
      isActive
        ? 'border-[#2563eb] bg-white'
        : 'border-[#d1d5db] bg-white group-hover:border-[#93c5fd]'
    }`}
  >
    {isActive ? (
      <span className={`rounded-full bg-[#2563eb] ${compact ? 'h-2 w-2' : 'h-[9px] w-[9px]'}`} />
    ) : null}
  </span>
);

const AudienceModeSidebarItem = ({
  optionId,
  isActive,
  label,
  description,
  badge,
  icon: Icon,
  onSelect,
  recommendedLabel = 'Recommended',
}) => {
  const theme = AUDIENCE_MODE_ICON_THEMES[optionId] || AUDIENCE_MODE_ICON_THEMES[AUDIENCE_MODE.ALL];
  const showRecommendedBadge = optionId === AUDIENCE_MODE.CUSTOM_FILTER;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isActive}
      onClick={onSelect}
      className={`group flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-all duration-200 ${
        isActive
          ? 'border-[#2563eb] bg-[#f8fbff] shadow-[0_0_0_1px_rgba(37,99,235,0.18)]'
          : 'border-[#e5e7eb] bg-white hover:border-[#bfdbfe] hover:bg-[#fafbff]'
      }`}
    >
      <AudienceModeRadioCircle isActive={isActive} compact />

      <span
        aria-hidden
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.iconBg}`}
      >
        <Icon size={16} strokeWidth={2.25} className={theme.iconColor} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-1.5">
          <span className="flex min-w-0 flex-wrap items-center gap-1">
            <span className="text-[12px] font-semibold leading-tight text-[#111827]">
              {label}
            </span>
            {showRecommendedBadge ? (
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#eff6ff] px-1.5 py-px text-[9px] font-semibold leading-none text-[#2563eb]">
                {recommendedLabel}
              </span>
            ) : null}
          </span>
          {badge != null ? (
            <span className="inline-flex min-h-[16px] min-w-[16px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] px-1.5 text-[9px] font-bold leading-none tabular-nums text-white">
              {badge}
            </span>
          ) : null}
        </span>

        <span className="mt-0.5 block line-clamp-2 text-[10px] leading-snug text-[#6b7280]">
          {description}
        </span>
      </span>
    </button>
  );
};

const AudienceModeRadio = ({ isActive, label, description, badge, onSelect }) => (
  <button
    type="button"
    role="radio"
    aria-checked={isActive}
    onClick={onSelect}
    className={`group relative flex min-w-[152px] flex-1 snap-start flex-col gap-1.5 rounded-xl border px-2.5 py-2.5 text-left transition-all duration-200 sm:min-w-0 sm:px-3 sm:py-3 ${
      isActive
        ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.35),0_4px_14px_rgba(29,78,216,0.08)]'
        : 'border-[#e9edef] bg-white hover:border-[#bfdbfe] hover:bg-[#f8fbff]'
    }`}
  >
    {isActive ? (
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-2.5 top-0 h-0.5 rounded-b-full bg-[#1d4ed8] sm:inset-x-3"
      />
    ) : null}

    <span className="flex items-start gap-2">
      <AudienceModeRadioCircle isActive={isActive} />

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1">
          <span className={`text-[11px] font-semibold leading-tight sm:text-[12px] ${isActive ? 'text-[#1e3a8a]' : 'text-[#111b21]'}`}>
            {label}
          </span>
          {badge != null ? (
            <span className="inline-flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#1d4ed8] px-1.5 text-[9px] font-bold tabular-nums text-white">
              {badge}
            </span>
          ) : null}
        </span>
      </span>
    </span>

    <span className={`pl-[26px] text-[9px] leading-snug sm:text-[10px] ${
      isActive ? 'text-[#475569]' : 'text-[#667781]'
    }`}
    >
      {description}
    </span>
  </button>
);

export const CampaignAudienceModeSelector = ({
  audienceMode,
  onAudienceModeChange,
  excludedTotal = 0,
  includedTotal = 0,
  filteredTotal = 0,
  variant = 'horizontal',
}) => {
  const ft = useCampaignFormT();
  if (variant === 'sidebar') {
    return (
      <div className="flex flex-col border-b border-[#e9edef] bg-white px-3 py-2.5">
        <p className="mb-2 px-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8696a0]">
          {ft('whoReceivesCampaign')}
        </p>
        <div className="space-y-1.5" role="radiogroup" aria-label={ft('audienceSelectionMode')}>
          {AUDIENCE_MODE_OPTIONS.map((option) => {
            const Icon = AUDIENCE_MODE_ICONS[option.id] || Users;
            return (
              <AudienceModeSidebarItem
                key={option.id}
                optionId={option.id}
                isActive={audienceMode === option.id}
                label={ft(option.labelKey)}
                description={ft(option.descriptionKey)}
                icon={Icon}
                badge={getAudienceModeBadge(option.id, excludedTotal, includedTotal, filteredTotal)}
                onSelect={() => onAudienceModeChange?.(option.id)}
                recommendedLabel={ft('recommended')}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
  <div className="border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 sm:px-4 sm:py-3">
    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8696a0]">
      {ft('whoReceivesCampaign')}
    </p>

    <div
      className="flex flex-nowrap gap-2 overflow-x-auto snap-x snap-mandatory pb-0.5 [scrollbar-width:thin] sm:gap-2.5 sm:overflow-visible sm:snap-none"
      role="radiogroup"
      aria-label={ft('audienceSelectionMode')}
    >
      {AUDIENCE_MODE_OPTIONS.map((option) => (
        <AudienceModeRadio
          key={option.id}
          isActive={audienceMode === option.id}
          label={ft(option.labelKey)}
          description={ft(option.descriptionKey)}
          badge={getAudienceModeBadge(option.id, excludedTotal, includedTotal, filteredTotal)}
          onSelect={() => onAudienceModeChange?.(option.id)}
        />
      ))}
    </div>
  </div>
  );
};

const filterChipClass = (active) =>
  `rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all ${
    active
      ? 'border-[#6366f1] bg-gradient-to-r from-[#eef2ff] to-[#e0e7ff] text-[#3730a3] shadow-sm'
      : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#c7d2fe] hover:bg-[#f8fafc]'
  }`;

const filterFieldClass =
  'h-8 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-2.5 text-[11px] text-[#111b21] outline-none transition-all placeholder:text-[#94a3b8] focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/15';

const filterLabelClass = 'mb-1 block text-[10px] font-semibold text-[#64748b]';

const filterGroupTitleClass =
  'text-[11px] font-bold text-[#334155]';

const filterSectionClass =
  'overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]';

const filterSectionHeaderClass =
  'border-b border-[#eef2f6] bg-gradient-to-r from-[#f8fafc] to-white px-3 py-2 sm:px-4';

const filterSectionBodyClass =
  'flex flex-wrap items-end gap-x-3 gap-y-3 px-3 py-3 sm:gap-x-4 sm:px-4';

const filterItemMdClass = 'w-full min-w-[128px] flex-1 basis-[150px] sm:max-w-[200px]';
const filterItemChipClass = 'w-full min-w-[200px] flex-1 basis-[220px] sm:max-w-[320px]';
const filterItemRangeClass = 'w-full min-w-[180px] flex-1 basis-[200px] sm:max-w-[260px]';

const FilterSection = ({ title, children }) => (
  <section className={filterSectionClass}>
    <div className={filterSectionHeaderClass}>
      <p className={filterGroupTitleClass}>{title}</p>
    </div>
    <div className={filterSectionBodyClass}>{children}</div>
  </section>
);

const FilterRangeRow = ({ label, minId, maxId, minValue, maxValue, onMinChange, onMaxChange, min = 0, max, ft }) => (
  <div className={filterItemRangeClass}>
    <span className={filterLabelClass}>{label}</span>
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        min={min}
        max={max}
        id={minId}
        value={minValue ?? ''}
        onChange={onMinChange}
        placeholder={ft('min')}
        aria-label={`${label} ${ft('min').toLowerCase()}`}
        className={filterFieldClass}
      />
      <span className="shrink-0 text-[10px] font-medium text-[#94a3b8]">–</span>
      <input
        type="number"
        min={min}
        max={max}
        id={maxId}
        value={maxValue ?? ''}
        onChange={onMaxChange}
        placeholder={ft('max')}
        aria-label={`${label} ${ft('max').toLowerCase()}`}
        className={filterFieldClass}
      />
    </div>
  </div>
);

const FilterChipGroup = ({ label, children }) => (
  <div className={filterItemChipClass}>
    <span className={filterLabelClass}>{label}</span>
    <div className="flex flex-wrap gap-1">{children}</div>
  </div>
);

const GENDER_FILTER_OPTIONS = [
  { value: 'All', labelKey: 'genderAll' },
  { value: 'Male', labelKey: 'genderMale' },
  { value: 'Female', labelKey: 'genderFemale' },
  { value: 'Other', labelKey: 'genderOther' },
];

const EMAIL_FILTER_OPTIONS = [
  { id: 'any', labelKey: 'any' },
  { id: 'yes', labelKey: 'hasEmail' },
  { id: 'no', labelKey: 'noEmail' },
];

const AudienceFilterSelect = ({ id, label, value, onChange, options = [], placeholder, className = filterItemMdClass }) => {
  const ft = useCampaignFormT();
  const resolvedPlaceholder = placeholder || ft('any');
  return (
  <div className={className}>
    <label htmlFor={id} className={filterLabelClass}>{label}</label>
    <select
      id={id}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className={`${filterFieldClass} cursor-pointer`}
    >
      <option value="">{resolvedPlaceholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
  );
};

const splitTagDraft = (value) =>
  String(value || '')
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean);

/** Compact multi-tag input — brand-aligned suggestions dropdown (campaign blue). */
const AudienceMultiTagInput = ({
  tags = [],
  onTagsChange,
  tagOptions = [],
  tagsLoading = false,
  ft,
}) => {
  const [draft, setDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const blurTimerRef = useRef(null);

  const selectedLookup = useMemo(
    () => new Set(tags.map((tag) => tag.toLowerCase())),
    [tags],
  );

  const suggestions = useMemo(() => {
    const query = draft.trim().toLowerCase();
    const available = tagOptions.filter((tag) => !selectedLookup.has(String(tag).toLowerCase()));
    if (!query) return available.slice(0, 14);
    return available
      .filter((tag) => String(tag).toLowerCase().includes(query))
      .slice(0, 14);
  }, [draft, tagOptions, selectedLookup]);

  const clearBlurTimer = () => {
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  };

  const addTags = (incoming) => {
    const nextParts = splitTagDraft(incoming);
    if (!nextParts.length) return;
    const merged = [...tags];
    nextParts.forEach((part) => {
      const exists = merged.some((tag) => tag.toLowerCase() === part.toLowerCase());
      if (!exists) merged.push(part);
    });
    onTagsChange?.(merged);
    setDraft('');
    setActiveIndex(-1);
  };

  const addSuggestion = (tag) => {
    const value = String(tag || '').trim();
    if (!value) return;
    clearBlurTimer();
    if (!selectedLookup.has(value.toLowerCase())) {
      onTagsChange?.([...tags, value]);
    }
    setDraft('');
    setActiveIndex(-1);
    setMenuOpen(true);
    inputRef.current?.focus();
  };

  const openMenu = () => {
    setMenuOpen(true);
    setActiveIndex((prev) => (prev >= 0 ? prev : suggestions.length > 0 ? 0 : -1));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!menuOpen) openMenu();
      if (suggestions.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!menuOpen) openMenu();
      if (suggestions.length === 0) return;
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      return;
    }
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      if (menuOpen && activeIndex >= 0 && suggestions[activeIndex]) {
        addSuggestion(suggestions[activeIndex]);
        return;
      }
      if (suggestions.length === 1 && draft.trim()) {
        addSuggestion(suggestions[0]);
        return;
      }
      addTags(draft);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'Backspace' && !draft && tags.length > 0) {
      onTagsChange?.(tags.slice(0, -1));
    }
  };

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData('text');
    if (!/[\s,]/.test(pasted)) return;
    event.preventDefault();
    addTags(`${draft}${pasted}`.trim());
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setMenuOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [menuOpen]);

  useEffect(() => () => clearBlurTimer(), []);

  useEffect(() => {
    if (!menuOpen || activeIndex < 0) return;
    const optionEl = listRef.current?.querySelector(`[data-tag-option-index="${activeIndex}"]`);
    optionEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    if (suggestions.length === 0) {
      setActiveIndex(-1);
      return;
    }
    setActiveIndex((prev) => (prev >= suggestions.length ? 0 : prev < 0 ? 0 : prev));
  }, [suggestions, menuOpen]);

  const query = draft.trim().toLowerCase();
  const showSuggestions = menuOpen && (tagsLoading || tagOptions.length > 0 || draft.trim().length > 0);

  const renderHighlightedTag = (tag) => {
    if (!query) return tag;
    const lower = String(tag).toLowerCase();
    const start = lower.indexOf(query);
    if (start < 0) return tag;
    const end = start + query.length;
    return (
      <>
        {tag.slice(0, start)}
        <span className="font-bold text-[#1d4ed8]">{tag.slice(start, end)}</span>
        {tag.slice(end)}
      </>
    );
  };

  return (
    <div className="relative min-w-0 flex-1" ref={rootRef}>
      <div className="mb-1">
        <span className={filterLabelClass}>{ft('tags')}</span>
      </div>

      <div
        className={`flex min-h-[32px] flex-wrap items-center gap-1 rounded-lg border bg-white px-2 py-1 transition-all ${
          menuOpen
            ? 'border-[#1d4ed8] ring-2 ring-[#dbeafe]'
            : 'border-[#e9edef] focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#dbeafe]'
        }`}
        onClick={() => {
          inputRef.current?.focus();
          openMenu();
        }}
        role="combobox"
        aria-expanded={showSuggestions}
        aria-haspopup="listbox"
        aria-label={ft('tagsFilter')}
      >
        <Tag size={12} className={`shrink-0 ${menuOpen ? 'text-[#1d4ed8]' : 'text-[#8696a0]'}`} aria-hidden />
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-full items-center gap-0.5 rounded-full border border-[#bfdbfe] bg-[#eff6ff] py-0.5 pl-2 pr-0.5 text-[10px] font-semibold text-[#1e40af]"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onTagsChange?.(tags.filter((item) => item !== tag));
              }}
              className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[#1d4ed8] transition-colors hover:bg-[#dbeafe]"
              aria-label={ft('removeTag', { tag })}
            >
              <X size={9} aria-hidden />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            openMenu();
          }}
          onFocus={openMenu}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => {
            clearBlurTimer();
            blurTimerRef.current = window.setTimeout(() => {
              if (draft.trim()) addTags(draft);
            }, 140);
          }}
          placeholder={tags.length ? ft('addTagPlaceholder') : ft('tagExamplesPlaceholder')}
          className="min-w-[88px] flex-1 border-0 bg-transparent py-0.5 text-[11px] text-[#111b21] outline-none placeholder:text-[#8696a0]"
          aria-label={ft('addTagPlaceholder')}
          aria-autocomplete="list"
          aria-controls="audience-tag-suggestions"
          aria-activedescendant={activeIndex >= 0 ? `audience-tag-option-${activeIndex}` : undefined}
        />
        <ChevronDown
          size={14}
          aria-hidden
          className={`ml-auto shrink-0 text-[#8696a0] transition-transform ${menuOpen ? 'rotate-180 text-[#1d4ed8]' : ''}`}
        />
      </div>

      {showSuggestions ? (
        <div
          id="audience-tag-suggestions"
          ref={listRef}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)]"
          role="listbox"
          aria-label={ft('tags')}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#667781]">
              {ft('tagSuggestions')}
            </p>
            {!tagsLoading && suggestions.length > 0 ? (
              <span className="rounded-full bg-[#eff6ff] px-1.5 py-px text-[9px] font-bold tabular-nums text-[#1d4ed8]">
                {suggestions.length}
              </span>
            ) : null}
          </div>

          <div className="max-h-52 overflow-y-auto py-1">
            {tagsLoading ? (
              <div className="flex items-center gap-2 px-3 py-3 text-[11px] text-[#667781]">
                <Loader2 size={13} className="animate-spin text-[#1d4ed8]" aria-hidden />
                {ft('loadingEllipsis')}
              </div>
            ) : suggestions.length > 0 ? (
              suggestions.map((tag, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={tag}
                    id={`audience-tag-option-${index}`}
                    type="button"
                    role="option"
                    data-tag-option-index={index}
                    aria-selected={isActive}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => addSuggestion(tag)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                      isActive ? 'bg-[#eff6ff]' : 'bg-white hover:bg-[#f8fafc]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isActive ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#667781]'
                      }`}
                    >
                      <Tag size={12} strokeWidth={2.25} aria-hidden />
                    </span>
                    <span className={`min-w-0 flex-1 truncate text-[12px] font-semibold ${isActive ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
                      {renderHighlightedTag(tag)}
                    </span>
                    {isActive ? (
                      <Check size={14} className="shrink-0 text-[#1d4ed8]" strokeWidth={2.75} aria-hidden />
                    ) : null}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center">
                <Tag size={18} className="mx-auto mb-1.5 text-[#cbd5e1]" aria-hidden />
                <p className="text-[11px] font-semibold text-[#111b21]">{ft('noTagsFound')}</p>
                <p className="mt-0.5 text-[10px] text-[#8696a0]">{ft('tagSuggestionsEmptyHint')}</p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Unified filter bar for Filtered Audience — server apply on change (no Apply button). */
const FILTER_TEXT_DEBOUNCE_MS = 280;

const audienceFiltersEqual = (a, b) =>
  JSON.stringify(normalizeAudienceFiltersInput(a)) === JSON.stringify(normalizeAudienceFiltersInput(b));

export const CampaignAudienceFilterPanel = ({
  filters = DEFAULT_AUDIENCE_FILTERS,
  onFiltersChange,
  onApplyFilters,
  /** When true, filter changes call onApplyFilters immediately (tags/chips) or debounced (text/search). */
  autoApply = false,
  searchQuery = '',
  onSearchQueryChange,
  matchedCount = 0,
  loading = false,
  searchLoading = false,
  tagOptions = [],
  tagsLoading = false,
  variant = 'inline',
  contactListScrollContainerRef = null,
  onContactListScrollContainerRef = null,
  children = null,
}) => {
  const ft = useCampaignFormT();
  const committedFilters = useMemo(() => normalizeAudienceFiltersInput(filters), [filters]);
  const [draftFilters, setDraftFilters] = useState(committedFilters);
  const draftFiltersRef = useRef(committedFilters);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    setDraftFilters(committedFilters);
    draftFiltersRef.current = committedFilters;
  }, [committedFilters]);

  useEffect(() => () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
  }, []);

  const activeFilters = draftFilters;
  const hasCriteriaFilters = hasActiveAudienceFilters(activeFilters);
  const hasSearch = Boolean(String(searchQuery || '').trim());
  const hasAnyActive = hasCriteriaFilters || hasSearch;
  const draftDirty = autoApply && !audienceFiltersEqual(activeFilters, committedFilters);
  const advancedFilterCount = useMemo(
    () => countAdvancedAudienceFilters(activeFilters),
    [activeFilters],
  );
  const isSearchBusy = Boolean(hasSearch && searchLoading);
  const statusLoading = loading || isSearchBusy;

  const [expanded, setExpanded] = useState(false);
  const prevAdvancedCountRef = useRef(0);

  useEffect(() => {
    if (advancedFilterCount > 0 && prevAdvancedCountRef.current === 0) {
      setExpanded(true);
    }
    prevAdvancedCountRef.current = advancedFilterCount;
  }, [advancedFilterCount]);

  const emitFilters = (next, applyOptions = {}) => {
    const normalized = normalizeAudienceFiltersInput(next);
    draftFiltersRef.current = normalized;
    setDraftFilters(normalized);
    if (autoApply) {
      onApplyFilters?.(normalized, applyOptions);
      return;
    }
    onFiltersChange?.(normalized);
  };

  const updateFilter = (key, value, { debounce = false } = {}) => {
    const next = { ...draftFiltersRef.current, [key]: value };
    draftFiltersRef.current = next;
    setDraftFilters(next);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (!debounce) {
      emitFilters(next);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      emitFilters(draftFiltersRef.current);
    }, FILTER_TEXT_DEBOUNCE_MS);
  };

  /** Search is handled by parent via searchContact API — do not map into v2 contactNumber. */
  const handleSearchChange = (value) => {
    onSearchQueryChange?.(value);
  };

  const handleClearAll = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const cleared = { ...DEFAULT_AUDIENCE_FILTERS };
    draftFiltersRef.current = cleared;
    setDraftFilters(cleared);
    onSearchQueryChange?.('');
    if (autoApply) {
      onApplyFilters?.(cleared, { contactNumber: '' });
      return;
    }
    onFiltersChange?.(cleared);
  };

  const matchesStatus = (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full px-2.5 text-[10px] font-semibold tabular-nums shadow-[0_1px_2px_rgba(29,78,216,0.12)] ${
        statusLoading
          ? 'border border-[#93c5fd] bg-gradient-to-r from-[#eff6ff] to-[#dbeafe] text-[#1d4ed8]'
          : 'border border-[#1d4ed8]/30 bg-gradient-to-r from-[#1d4ed8] to-[#1e40af] text-white'
      }`}
    >
      {statusLoading ? (
        <>
          <Loader2 size={12} className="animate-spin text-[#1d4ed8]" aria-hidden />
          <span>{isSearchBusy ? ft('searchingContacts') : ft('filteringContacts')}</span>
        </>
      ) : (
        <>
          <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-white/20 px-1 font-bold tracking-tight">
            {Number(matchedCount || 0).toLocaleString()}
          </span>
          <span className="font-medium tracking-wide text-white/95">
            {ft(matchedCount === 1 ? 'matchWord' : 'matchWordPlural')}
          </span>
        </>
      )}
    </span>
  );

  const advancedFilters = (
    <div className="space-y-3 border-t border-[#e2e8f0] bg-[#f0f2f5] px-3 py-3 sm:px-4">
      <FilterSection title={ft('profileAndDob')}>
        <FilterChipGroup label={ft('gender')}>
          {GENDER_FILTER_OPTIONS.map((gender) => (
            <button
              key={gender.value}
              type="button"
              onClick={() => updateFilter('gender', gender.value)}
              className={filterChipClass(
                activeFilters.gender === gender.value || (!activeFilters.gender && gender.value === 'All'),
              )}
            >
              {ft(gender.labelKey)}
            </button>
          ))}
        </FilterChipGroup>

        <FilterChipGroup label={ft('email')}>
          {EMAIL_FILTER_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => updateFilter('hasEmail', option.id)}
              className={filterChipClass((activeFilters.hasEmail || 'any') === option.id)}
            >
              {ft(option.labelKey)}
            </button>
          ))}
        </FilterChipGroup>

        <FilterRangeRow
          label={ft('ageRange')}
          minId="audience-filter-min-age"
          maxId="audience-filter-max-age"
          minValue={activeFilters.minAge}
          maxValue={activeFilters.maxAge}
          min={1}
          max={120}
          ft={ft}
          onMinChange={(e) => updateFilter('minAge', e.target.value, { debounce: true })}
          onMaxChange={(e) => updateFilter('maxAge', e.target.value, { debounce: true })}
        />
      </FilterSection>

      <FilterSection title={ft('location')}>
        <AudienceFilterSelect
          id="audience-filter-country"
          label={ft('countryCode')}
          value={activeFilters.countryCode}
          onChange={(value) => updateFilter('countryCode', value)}
          options={COUNTRY_CODES.map(({ code, name }) => ({
            value: code,
            label: `+${code} · ${name}`,
          }))}
          placeholder={ft('anyCountry')}
        />
      </FilterSection>
    </div>
  );

  const primaryBar = (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-[140px] flex-1">
        <span className={filterLabelClass}>{ft('searchContacts')}</span>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#8696a0]" size={12} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={ft('searchNameOrPhonePlaceholder')}
            className={`${filterFieldClass} pl-7 ${isSearchBusy ? 'pr-7' : ''}`}
            aria-label={ft('searchContactsAria')}
            aria-busy={isSearchBusy}
          />
          {isSearchBusy ? (
            <Loader2
              size={12}
              aria-hidden
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-[#1d4ed8]"
            />
          ) : null}
        </div>
      </div>

      <AudienceMultiTagInput
        tags={activeFilters.tags}
        onTagsChange={(tags) => updateFilter('tags', tags)}
        tagOptions={tagOptions}
        tagsLoading={tagsLoading}
        ft={ft}
      />

      <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
        {matchesStatus}

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg border px-2.5 text-[10px] font-semibold transition-colors ${
            expanded || advancedFilterCount > 0
              ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1d4ed8]'
              : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#bfdbfe] hover:bg-[#f8fafc]'
          }`}
        >
          <Filter size={12} aria-hidden />
          {ft('moreFilters')}
          {advancedFilterCount > 0 ? (
            <span className="rounded-full bg-[#1d4ed8] px-1.5 py-px text-[9px] font-bold text-white">
              {advancedFilterCount}
            </span>
          ) : null}
          <ChevronDown
            size={12}
            className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>

        {hasAnyActive || draftDirty ? (
          <button
            type="button"
            onClick={handleClearAll}
            disabled={loading}
            className="inline-flex min-h-[28px] items-center rounded-lg border border-[#fecaca] bg-white px-2.5 text-[10px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ft('clear')}
          </button>
        ) : null}
      </div>
    </div>
  );

  if (variant === 'focus') {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#f0f2f5]">
        <div className="shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2 sm:px-4">
          {primaryBar}
        </div>
        <div
          ref={(node) => {
            if (contactListScrollContainerRef) {
              contactListScrollContainerRef.current = node;
            }
            onContactListScrollContainerRef?.(node);
          }}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-white"
        >
          {expanded ? advancedFilters : null}
          {children}
        </div>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className="shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2 sm:px-4">
        {primaryBar}
        {expanded ? (
          <div className="max-h-[min(52vh,520px)] overflow-y-auto">
            {advancedFilters}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 flex-1 flex-col bg-white ${variant === 'middle' ? '' : 'border-b border-[#e9edef]'}`}>
      <div className={`min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4 ${variant === 'middle' ? '' : 'max-h-[min(52vh,420px)]'}`}>
        {primaryBar}
        {advancedFilters}
      </div>

      {hasAnyActive ? (
        <div className="shrink-0 border-t border-[#e9edef] px-4 py-3">
          <button
            type="button"
            onClick={handleClearAll}
            className="w-full rounded-lg border border-[#e9edef] bg-white py-1.5 text-[10px] font-semibold text-[#e53935] transition-colors hover:bg-[#fef2f2]"
          >
            {ft('clearFilters')}
          </button>
        </div>
      ) : null}
    </div>
  );
};

/** Toggle between apply-filters and previous-campaign inside Filtered Audience. @deprecated */
export const CampaignAudienceSegmentSourceToggle = ({
  segmentSource = AUDIENCE_SEGMENT_SOURCE.FILTERS,
  onSegmentSourceChange,
}) => {
  const ft = useCampaignFormT();
  return (
  <div
    className="flex shrink-0 items-center gap-1 border-b border-[#e9edef] bg-white px-3 py-2.5"
    role="tablist"
    aria-label={ft('filteredAudienceSource')}
  >
    <button
      type="button"
      role="tab"
      aria-selected={segmentSource === AUDIENCE_SEGMENT_SOURCE.FILTERS}
      onClick={() => onSegmentSourceChange?.(AUDIENCE_SEGMENT_SOURCE.FILTERS)}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-all ${
        segmentSource === AUDIENCE_SEGMENT_SOURCE.FILTERS
          ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e40af] shadow-sm'
          : 'border-[#e9edef] bg-[#f8fafc] text-[#667781] hover:border-[#bfdbfe] hover:bg-white'
      }`}
    >
      <Filter size={13} aria-hidden />
      {ft('applyFilter')}
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={segmentSource === AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN}
      onClick={() => onSegmentSourceChange?.(AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN)}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-all ${
        segmentSource === AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN
          ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e40af] shadow-sm'
          : 'border-[#e9edef] bg-[#f8fafc] text-[#667781] hover:border-[#bfdbfe] hover:bg-white'
      }`}
    >
      <Megaphone size={13} aria-hidden />
      {ft('previousCampaign')}
    </button>
  </div>
  );
};

export const CampaignPreviousCampaignPicker = ({
  campaigns = [],
  selectedCampaignId = '',
  onCampaignChange,
  loading = false,
  variant = 'default',
  onClearPreviousCampaign,
  showClearPreviousCampaign = false,
  neverInPastCampaignSelected = false,
  onNeverInPastCampaignSelect,
}) => {
  const ft = useCampaignFormT();
  const dateLocale = useCampaignFormDateLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const sortedCampaigns = useMemo(
    () => sortCampaignsByDateDesc(campaigns),
    [campaigns],
  );

  const selectedCampaign = useMemo(
    () => sortedCampaigns.find((campaign) => getCampaignIdValue(campaign) === String(selectedCampaignId)),
    [sortedCampaigns, selectedCampaignId],
  );

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (campaignId) => {
    setOpen(false);
    if (campaignId !== String(selectedCampaignId)) {
      onCampaignChange?.(campaignId);
    }
  };

  const isEmpty = sortedCampaigns.length === 0;
  const hasSelection = Boolean(selectedCampaign);
  const triggerDisabled = loading || isEmpty;

  const isSidebar = variant === 'sidebar';
  const isInline = variant === 'inline';
  const isRightSidebar = variant === 'rightSidebar';

  if (isRightSidebar) {
    return (
      <aside className="flex w-[280px] shrink-0 flex-col overflow-hidden border-l border-[#e9edef] bg-white shadow-[-1px_0_4px_rgba(0,0,0,0.04)] sm:w-[300px]">
        <div className="shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#667781]">
                {ft('previousCampaigns')}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-[#8696a0]">
                {ft('previousCampaignsHint')}
              </p>
            </div>
            {showClearPreviousCampaign && onClearPreviousCampaign ? (
              <button
                type="button"
                onClick={onClearPreviousCampaign}
                className="shrink-0 rounded-md border border-[#e9edef] bg-white px-2 py-1 text-[10px] font-semibold text-[#e53935] transition-colors hover:bg-[#fef2f2]"
              >
                {ft('clear')}
              </button>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <Loader2 size={20} className="mb-2 animate-spin text-[#1d4ed8]" aria-hidden />
              <p className="text-[11px] font-semibold text-[#111b21]">{ft('loadingCampaigns')}</p>
            </div>
          ) : (
            <div className="space-y-1" role="listbox" aria-label={ft('previousCampaignsAria')}>
              {typeof onNeverInPastCampaignSelect === 'function' ? (
                <button
                  type="button"
                  role="option"
                  aria-selected={neverInPastCampaignSelected}
                  disabled={isEmpty}
                  title={isEmpty ? ft('neverInPastCampaignUnavailable') : undefined}
                  onClick={() => {
                    if (isEmpty) return;
                    onNeverInPastCampaignSelect();
                  }}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    isEmpty
                      ? 'cursor-not-allowed border-transparent bg-transparent opacity-50'
                      : neverInPastCampaignSelected
                        ? 'border-[#bfdbfe] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.12)]'
                        : 'border-transparent bg-transparent hover:border-[#e9edef] hover:bg-[#f8fafc]'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      neverInPastCampaignSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#667781]'
                    }`}
                  >
                    {neverInPastCampaignSelected ? (
                      <Check size={14} strokeWidth={2.75} aria-hidden />
                    ) : (
                      <UserMinus size={14} strokeWidth={2.25} aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[12px] font-semibold ${neverInPastCampaignSelected ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
                      {ft('neverInPastCampaign')}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium leading-snug text-[#667781]">
                      {isEmpty ? ft('neverInPastCampaignUnavailable') : ft('neverInPastCampaignHint')}
                    </p>
                  </div>
                </button>
              ) : null}

              {typeof onNeverInPastCampaignSelect === 'function' && !isEmpty ? (
                <div className="my-2 border-t border-[#e9edef]" role="separator" />
              ) : null}

              {isEmpty ? (
                <div className="rounded-xl border border-dashed border-[#e9edef] bg-[#f8fafc] px-4 py-10 text-center">
                  <Megaphone size={22} className="mx-auto mb-2 text-[#8696a0]" aria-hidden />
                  <p className="text-[11px] font-semibold text-[#111b21]">{ft('noCampaignsAvailable')}</p>
                  <p className="mt-1 text-[10px] text-[#8696a0]">{ft('createCampaignToReuseAudience')}</p>
                </div>
              ) : (
                sortedCampaigns.map((campaign) => {
                  const id = getCampaignIdValue(campaign);
                  const isSelected = !neverInPastCampaignSelected && id === String(selectedCampaignId);
                  const displayName = getCampaignDisplayName(campaign, ft);
                  const displayDate = formatCampaignDate(campaign, dateLocale, ft);

                  return (
                    <button
                      key={id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(id)}
                      className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#bfdbfe] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.12)]'
                          : 'border-transparent bg-transparent hover:border-[#e9edef] hover:bg-[#f8fafc]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#667781]'
                        }`}
                      >
                        {isSelected ? (
                          <Check size={14} strokeWidth={2.75} aria-hidden />
                        ) : (
                          <Megaphone size={14} strokeWidth={2.25} aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-[12px] font-semibold ${isSelected ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
                          {displayName}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#667781]">
                          <Calendar size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
                          <span>{displayDate}</span>
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    );
  }

  return (
    <div
      ref={rootRef}
      className={
        isInline
          ? 'shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 sm:px-4'
          : isSidebar
            ? 'border-b border-[#e9edef] px-3 py-3'
            : 'border-b border-[#e9edef] bg-gradient-to-b from-[#f8fafc] to-white px-4 py-3'
      }
    >
      <label
        htmlFor="previous-campaign-trigger"
        className={`mb-2 block font-bold uppercase tracking-wider text-[#667781] ${
          isInline || isSidebar ? 'text-[10px]' : 'text-[10px]'
        }`}
      >
        {ft('previousCampaign')}
      </label>

      <div className="relative">
        <button
          id="previous-campaign-trigger"
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls="previous-campaign-listbox"
          disabled={triggerDisabled}
          onClick={() => {
            if (!triggerDisabled) setOpen((value) => !value);
          }}
          className={`flex w-full items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-left shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93c5fd] disabled:cursor-not-allowed disabled:opacity-60 ${
            open
              ? 'border-[#1d4ed8] ring-2 ring-[#dbeafe]'
              : hasSelection
                ? 'border-[#bfdbfe] hover:border-[#93c5fd]'
                : 'border-[#e9edef] hover:border-[#cbd5e1]'
          }`}
        >
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              hasSelection ? 'bg-[#eff6ff] text-[#1d4ed8]' : 'bg-[#f0f2f5] text-[#8696a0]'
            }`}
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <Megaphone size={16} strokeWidth={2.25} aria-hidden />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {loading ? (
              <>
                <p className="text-[12px] font-semibold text-[#111b21]">{ft('loadingCampaigns')}</p>
                <p className="mt-0.5 text-[10px] text-[#8696a0]">{ft('pleaseWait')}</p>
              </>
            ) : isEmpty ? (
              <>
                <p className="text-[12px] font-semibold text-[#111b21]">{ft('noCampaignsAvailable')}</p>
                <p className="mt-0.5 text-[10px] text-[#8696a0]">{ft('createCampaignToReuseAudience')}</p>
              </>
            ) : hasSelection ? (
              <>
                <p className="truncate text-[12px] font-semibold text-[#111b21]">
                  {getCampaignDisplayName(selectedCampaign, ft)}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#667781]">
                  <Calendar size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
                  <span>{formatCampaignDate(selectedCampaign, dateLocale, ft)}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-[12px] font-semibold text-[#111b21]">{ft('pleaseSelectACampaign')}</p>
                <p className="mt-0.5 text-[10px] text-[#8696a0]">{ft('choosePastCampaignHint')}</p>
              </>
            )}
          </div>

          {!loading && !isEmpty ? (
            <ChevronDown
              size={16}
              aria-hidden
              className={`shrink-0 text-[#8696a0] transition-transform ${open ? 'rotate-180' : ''}`}
            />
          ) : null}
        </button>

        {open && !loading && !isEmpty ? (
          <div
            id="previous-campaign-listbox"
            role="listbox"
            aria-label={ft('previousCampaignsAria')}
            className="absolute left-0 right-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[#e9edef] bg-white py-1 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)]"
          >
            {sortedCampaigns.map((campaign) => {
              const id = getCampaignIdValue(campaign);
              const isSelected = id === String(selectedCampaignId);
              const displayName = getCampaignDisplayName(campaign, ft);
              const displayDate = formatCampaignDate(campaign, dateLocale, ft);

              return (
                <button
                  key={id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(id)}
                  className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-[#f8fafc] ${
                    isSelected ? 'bg-[#eff6ff]' : ''
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#667781]'
                    }`}
                  >
                    {isSelected ? (
                      <Check size={14} strokeWidth={2.75} aria-hidden />
                    ) : (
                      <Megaphone size={14} strokeWidth={2.25} aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[12px] font-semibold ${isSelected ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
                      {displayName}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#667781]">
                      <Calendar size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
                      <span>{displayDate}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export const CampaignPreviousCampaignEmptyState = () => {
  const ft = useCampaignFormT();
  return (
  <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]">
      <Megaphone size={26} strokeWidth={2} aria-hidden />
    </div>
    <p className="text-[14px] font-semibold text-[#111b21]">{ft('pleaseSelectACampaign')}</p>
    <p className="mt-1.5 max-w-[300px] text-[12px] leading-relaxed text-[#667781]">
      {ft('previousCampaignEmptyHint')}
    </p>
  </div>
  );
};

/**
 * Filtered Audience right rail — multi-select previous campaigns with
 * Include / Exclude toggle and Select all.
 */
export const CampaignMembershipPreviousCampaignPanel = ({
  campaigns = [],
  applying = false,
  loading = false,
  onApply,
  onClearPreviousCampaign,
  showClearPreviousCampaign = false,
  appliedCampaignIds = [],
  appliedAction = MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
}) => {
  const ft = useCampaignFormT();
  const dateLocale = useCampaignFormDateLocale();
  const sortedCampaigns = useMemo(() => sortCampaignsByDateDesc(campaigns), [campaigns]);
  const uniqueCampaigns = useMemo(() => {
    const seen = new Set();
    return sortedCampaigns.filter((campaign) => {
      const id = getCampaignIdValue(campaign);
      if (!id || seen.has(String(id))) return false;
      seen.add(String(id));
      return true;
    });
  }, [sortedCampaigns]);
  const campaignIds = useMemo(
    () => uniqueCampaigns.map((campaign) => getCampaignIdValue(campaign)).filter(Boolean),
    [uniqueCampaigns],
  );

  const [action, setAction] = useState(
    appliedAction === MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE
      ? MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE
      : MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
  );
  const [selectedIds, setSelectedIds] = useState(
    () => (appliedCampaignIds || []).map((id) => String(id)).filter(Boolean),
  );

  // Sync from parent only when the applied filter itself changes (apply/clear),
  // not while the user is editing checkboxes before the next Apply.
  const appliedKey = `${appliedAction}:${(appliedCampaignIds || []).map(String).sort().join(',')}`;
  const appliedKeyRef = useRef(appliedKey);
  useEffect(() => {
    if (appliedKeyRef.current === appliedKey) return;
    appliedKeyRef.current = appliedKey;
    setAction(
      appliedAction === MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE
        ? MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE
        : MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
    );
    setSelectedIds((appliedCampaignIds || []).map((id) => String(id)).filter(Boolean));
  }, [appliedKey, appliedAction, appliedCampaignIds]);

  // Drop selections for campaigns that disappeared from the list.
  useEffect(() => {
    const validIds = new Set(campaignIds.map(String));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(String(id)));
      return next.length === prev.length ? prev : next;
    });
  }, [campaignIds]);

  const selectedSet = useMemo(
    () => new Set(selectedIds.map((id) => String(id))),
    [selectedIds],
  );
  const selectedCount = selectedIds.length;
  const allSelected = campaignIds.length > 0
    && campaignIds.every((id) => selectedSet.has(String(id)));
  const isEmpty = campaignIds.length === 0;
  const isExclude = action === MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE;

  const toggleCampaign = (campaignId) => {
    const id = String(campaignId);
    setSelectedIds((prev) => (
      prev.some((item) => String(item) === id)
        ? prev.filter((item) => String(item) !== id)
        : [...prev, id]
    ));
  };

  const handleSelectAll = () => {
    setSelectedIds(campaignIds);
  };

  const handleClear = () => {
    setSelectedIds([]);
    setAction(MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE);
    onClearPreviousCampaign?.();
  };

  const handleApply = async () => {
    if (applying || selectedCount === 0) return;
    await onApply?.({
      campaignIds: [...selectedIds],
      action,
    });
  };

  const canClear = selectedCount > 0 || showClearPreviousCampaign;

  return (
    <aside className="flex w-[280px] shrink-0 flex-col overflow-hidden border-l border-[#e9edef] bg-white shadow-[-1px_0_4px_rgba(0,0,0,0.04)] sm:w-[300px]">
      <div className="shrink-0 border-b border-[#e9edef] bg-[#f8fafc] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#667781]">
            {ft('previousCampaigns')}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-[#8696a0]">
            {ft('membershipCampaignsHint')}
          </p>
        </div>

        <div
          className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-[#e9edef] bg-white p-1"
          role="radiogroup"
          aria-label={ft('membershipCampaignAction')}
        >
          <button
            type="button"
            role="radio"
            aria-checked={!isExclude}
            disabled={applying}
            onClick={() => setAction(MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
              !isExclude
                ? 'bg-[#eff6ff] text-[#1d4ed8] shadow-sm'
                : 'text-[#667781] hover:bg-[#f8fafc]'
            }`}
          >
            <UserCheck size={12} aria-hidden />
            {ft('membershipActionInclude')}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isExclude}
            disabled={applying}
            onClick={() => setAction(MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
              isExclude
                ? 'bg-[#fef2f2] text-[#dc2626] shadow-sm'
                : 'text-[#667781] hover:bg-[#f8fafc]'
            }`}
          >
            <UserMinus size={12} aria-hidden />
            {ft('membershipActionExclude')}
          </button>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <button
            type="button"
            disabled={isEmpty || applying || allSelected}
            onClick={handleSelectAll}
            className="inline-flex flex-1 items-center justify-center rounded-lg border border-[#e9edef] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#eff6ff] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {ft('selectAllCampaigns')}
          </button>
          <button
            type="button"
            disabled={!canClear || applying}
            onClick={handleClear}
            className="inline-flex flex-1 items-center justify-center rounded-lg border border-[#e9edef] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#e53935] transition-colors hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {ft('clear')}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <Loader2 size={20} className="mb-2 animate-spin text-[#1d4ed8]" aria-hidden />
            <p className="text-[11px] font-semibold text-[#111b21]">{ft('loadingCampaigns')}</p>
          </div>
        ) : isEmpty ? (
          <div className="rounded-xl border border-dashed border-[#e9edef] bg-[#f8fafc] px-4 py-10 text-center">
            <Megaphone size={22} className="mx-auto mb-2 text-[#8696a0]" aria-hidden />
            <p className="text-[11px] font-semibold text-[#111b21]">{ft('noCampaignsAvailable')}</p>
            <p className="mt-1 text-[10px] text-[#8696a0]">{ft('createCampaignToReuseAudience')}</p>
          </div>
        ) : (
          <div className="space-y-1" role="group" aria-label={ft('previousCampaignsAria')}>
            {uniqueCampaigns.map((campaign) => {
              const id = getCampaignIdValue(campaign);
              const isSelected = selectedSet.has(String(id));
              const displayName = getCampaignDisplayName(campaign, ft);
              const displayDate = formatCampaignDate(campaign, dateLocale, ft);

              return (
                <button
                  key={id}
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  disabled={applying}
                  onClick={() => toggleCampaign(id)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-all disabled:opacity-60 ${
                    isSelected
                      ? isExclude
                        ? 'border-[#fecaca] bg-[#fef2f2] shadow-[0_0_0_1px_rgba(220,38,38,0.12)]'
                        : 'border-[#bfdbfe] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.12)]'
                      : 'border-transparent bg-transparent hover:border-[#e9edef] hover:bg-[#f8fafc]'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
                      isSelected
                        ? isExclude
                          ? 'border-[#dc2626] bg-[#dc2626] text-white'
                          : 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                        : 'border-[#aebac1] bg-white'
                    }`}
                  >
                    {isSelected ? <Check size={11} strokeWidth={3} aria-hidden /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[12px] font-semibold ${
                      isSelected
                        ? isExclude ? 'text-[#b91c1c]' : 'text-[#1e40af]'
                        : 'text-[#111b21]'
                    }`}
                    >
                      {displayName}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#667781]">
                      <Calendar size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
                      <span>{displayDate}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-3">
        <p className="mb-2 text-center text-[10px] font-medium text-[#667781]">
          {selectedCount > 0
            ? ft('campaignsSelectedCount', { count: selectedCount })
            : ft('selectCampaignsToApply')}
        </p>
        <button
          type="button"
          disabled={applying || selectedCount === 0}
          onClick={handleApply}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[12px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
            isExclude
              ? 'bg-[#dc2626] hover:bg-[#b91c1c]'
              : 'bg-[#1d4ed8] hover:bg-[#1e40af]'
          }`}
        >
          {applying ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden />
              {ft('applyingCampaignContacts')}
            </>
          ) : (
            <>
              {isExclude ? <UserMinus size={14} aria-hidden /> : <UserCheck size={14} aria-hidden />}
              {ft(isExclude ? 'applyCampaignContactsExclude' : 'applyCampaignContactsInclude')}
            </>
          )}
        </button>
      </div>
    </aside>
  );
};

export const contactInitials = (rawName) => {
  const name = String(rawName || '').trim();
  if (!name) return '?';
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0] || '';
  const a = first[0] || '';
  const b = parts.length > 1 ? (parts[parts.length - 1][0] || '') : (first[1] || '');
  const pair = `${a}${b}`.trim();
  if (!pair) return '?';
  if (pair.length === 1) return pair.toUpperCase();
  return `${pair[0].toUpperCase()}${pair[1].toLowerCase()}`;
};

export const normalizeContactTags = (rawTags) => {
  if (Array.isArray(rawTags)) return rawTags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof rawTags === 'string') {
    const trimmed = rawTags.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map((t) => String(t).trim()).filter(Boolean) : [];
      } catch {
        return trimmed.split(',').map((t) => t.trim()).filter(Boolean);
      }
    }
    return trimmed.split(',').map((t) => t.trim()).filter(Boolean);
  }
  return [];
};

const getVisiblePageNumbers = (currentPage, totalPages, compact = false) => {
  const maxDirect = compact ? 5 : 7;
  if (totalPages <= maxDirect) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage]);
  if (currentPage > 1) pages.add(currentPage - 1);
  if (currentPage < totalPages) pages.add(currentPage + 1);
  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    if (!compact) pages.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    if (!compact) pages.add(totalPages - 3);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, idx) => {
    if (idx > 0 && page - sorted[idx - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
};

export const CampaignContactPhoneChip = ({ contact }) => {
  const countryCode = resolveContactCountryCode(contact);
  const phoneNumber = String(contact.contact_number || contact.phone || contact.mobile || '').trim();

  if (!phoneNumber) {
    return <span className="text-[11px] text-[#94a3b8]">—</span>;
  }

  return (
    <div className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#e9edef] bg-[#f8fafc] px-2 py-0.5">
      <Phone size={10} className="shrink-0 text-[#94a3b8]" aria-hidden />
      <span className="shrink-0 text-[10px] font-semibold text-[#1d4ed8] tabular-nums">+{countryCode}</span>
      <span className="h-2.5 w-px shrink-0 bg-[#dbeafe]" aria-hidden />
      <span className="truncate text-[11px] font-medium text-[#111b21] tabular-nums tracking-wide">{phoneNumber}</span>
    </div>
  );
};

const getContactPickerGridClass = (variant, showCampaignHistoryColumns = false) => {
  if (showCampaignHistoryColumns) {
    return variant === 'focus'
      ? CAMPAIGN_CONTACT_PICKER_GRID_FILTERED_FOCUS
      : CAMPAIGN_CONTACT_PICKER_GRID_FILTERED;
  }
  if (variant === 'focus') return CAMPAIGN_CONTACT_PICKER_GRID_FOCUS;
  return CAMPAIGN_CONTACT_PICKER_GRID_COMPACT;
};

const getContactLastCampaign = (contact) => {
  const value = contact?.last_campaign ?? contact?.lastCampaign ?? '';
  const trimmed = String(value || '').trim();
  return trimmed || '—';
};

/** @returns {'yes' | 'no' | ''} */
const getContactPreviousCampaignInclusionFlag = (contact) => {
  const value = contact?.included_in_previous_campaign ?? contact?.includedInPreviousCampaign ?? '';
  const normalized = String(value || '').trim().toUpperCase();
  if (normalized === 'YES') return 'yes';
  if (normalized === 'NO') return 'no';
  return '';
};

export const CampaignContactPickerHeader = ({
  variant = 'compact',
  showCampaignHistoryColumns = false,
}) => {
  const ft = useCampaignFormT();
  const gridClass = getContactPickerGridClass(variant, showCampaignHistoryColumns);
  const headCellClass = 'text-[10px] font-semibold text-[#667781]';

  return (
    <div
      className={`${gridClass} sticky top-0 z-[2] border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2`}
      role="row"
    >
      <div
        role="columnheader"
        className="flex items-center justify-center"
        aria-label={ft('colSelect')}
      />
      <span className={`${headCellClass} min-w-0 truncate`} role="columnheader">{ft('name')}</span>
      <span className={`${headCellClass} min-w-0 text-center`} role="columnheader">{ft('tags')}</span>
      <span className={`${headCellClass} min-w-0 text-right`} role="columnheader">{ft('phone')}</span>
      {showCampaignHistoryColumns ? (
        <span className={`${headCellClass} flex min-w-0 items-center justify-center text-center`} role="columnheader">
          {ft('previousCampaign')}
        </span>
      ) : null}
    </div>
  );
};

export const CampaignContactPreviousCampaignCell = ({ contact }) => {
  const ft = useCampaignFormT();
  const campaignName = getContactLastCampaign(contact);
  const inclusionFlag = getContactPreviousCampaignInclusionFlag(contact);
  const hasCampaign = campaignName !== '—';

  if (!hasCampaign && !inclusionFlag) {
    return (
      <div className="flex w-full items-center justify-center text-center">
        <span className="text-[11px] text-[#94a3b8]">—</span>
      </div>
    );
  }

  if (hasCampaign && inclusionFlag === 'no') {
    return (
      <div className="flex w-full items-center justify-center text-center">
        <span
          className="max-w-full truncate text-[11px] font-medium text-[#111b21]"
          title={campaignName}
        >
          {campaignName}
        </span>
      </div>
    );
  }

  if (inclusionFlag === 'yes') {
    return (
      <div className="flex w-full max-w-full items-center justify-center text-center">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
          <span className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
            {ft('yes')}
          </span>
          {hasCampaign ? (
            <span
              className="max-w-full truncate text-[11px] font-medium text-[#111b21]"
              title={campaignName}
            >
              {campaignName}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (inclusionFlag === 'no') {
    return (
      <div className="flex w-full items-center justify-center text-center">
        <span className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#e9edef] bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#667781]">
          {ft('no')}
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center text-center">
      <span
        className="max-w-full truncate text-[11px] font-medium text-[#111b21]"
        title={campaignName}
      >
        {campaignName}
      </span>
    </div>
  );
};

/** @deprecated Renamed to CampaignContactPreviousCampaignCell — kept for hot-reload safety */
export const CampaignContactIncludedInPreviousCampaignCell = CampaignContactPreviousCampaignCell;

export const CampaignContactTagBadge = ({ contact }) => {
  const ft = useCampaignFormT();
  const tags = normalizeContactTags(contact.tags);

  if (tags.length === 0) {
    return (
      <span className="inline-flex max-w-full items-center gap-1 text-[10px] font-normal text-[#b0b9c1]">
        <Tag size={10} className="shrink-0 opacity-40" aria-hidden />
        <span className="truncate">{ft('noTag')}</span>
      </span>
    );
  }

  return (
    <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
      {tags.map((tag, idx) => (
        <span
          key={`${tag}-${idx}`}
          className="inline-flex max-w-full items-center rounded-md border border-[#e9edef] bg-[#f8fafc] px-1.5 py-0.5 text-[10px] font-normal text-[#667781]"
          title={tag}
        >
          <span className="truncate">{tag}</span>
        </span>
      ))}
    </div>
  );
};

const ROW_ACCENT_STYLES = {
  receive: {
    row: 'border-l-[3px] border-l-[#1d4ed8] bg-[#eff6ff]',
    checkbox: 'border-[#1d4ed8] bg-[#1d4ed8]',
    avatar: 'bg-[#1d4ed8] text-white',
  },
  exclude: {
    row: 'border-l-[3px] border-l-[#dc2626] bg-[#fef2f2]',
    checkbox: 'border-[#dc2626] bg-[#dc2626]',
    avatar: 'bg-[#dc2626] text-white',
  },
};

export const CampaignContactPickerRow = ({
  contact,
  isChecked,
  onToggle,
  variant = 'compact',
  membershipState = null,
  onMembershipToggle,
  membershipActionKey = null,
  membershipLoading = false,
  rowAccent = null,
  showCampaignHistoryColumns = false,
  consentMode = 'normal',
  onAskConsent,
}) => {
  const displayName = resolveContactDisplayName(contact);
  const rowKey = String(contact?.contact_id ?? contact?.id ?? contact?.member_id ?? '').trim();
  const listRecordKey = String(
    contact?.contactIncludeId
    ?? contact?.contact_include_id
    ?? contact?.contactExcludeId
    ?? contact?.contact_exclude_id
    ?? '',
  ).trim();
  const actionKey = membershipState ? (listRecordKey || rowKey) : rowKey;
  const isActionLoading = membershipLoading && Boolean(membershipActionKey) && membershipActionKey === actionKey;
  const isMembershipRow = variant === 'focus' && (membershipState != null || rowAccent != null);

  const optInState = getContactOptInState(contact);
  const isEligible = isContactEligibleForConsentMode(contact, consentMode);

  let checked;
  if (rowAccent === 'receive' || rowAccent === 'exclude') {
    checked = true;
  } else if (rowAccent === 'neutral') {
    checked = false;
  } else if (isMembershipRow) {
    checked = membershipState === 'active';
  } else {
    checked = isChecked;
  }

  const accentStyle = checked && rowAccent ? ROW_ACCENT_STYLES[rowAccent] : null;
  const gridClass = getContactPickerGridClass(variant, showCampaignHistoryColumns);

  const handleActivate = () => {
    if (!isEligible) return;
    if (isMembershipRow) {
      onMembershipToggle?.(contact);
      return;
    }
    onToggle(contact);
  };

  const rowClass = !isEligible
    ? 'border-l-[3px] border-l-transparent bg-[#fbfcfd] opacity-55 cursor-not-allowed'
    : accentStyle
      ? accentStyle.row
      : checked
        ? membershipState === 'inactive'
          ? 'border-l-[3px] border-l-transparent hover:bg-[#f8fafc]'
          : 'border-l-[3px] border-l-[#1d4ed8] bg-[#eff6ff]'
        : 'border-l-[3px] border-l-transparent hover:bg-[#f8fafc]';

  const checkboxClass = !isEligible
    ? 'border-[#d1d5db] bg-[#f1f5f9] cursor-not-allowed'
    : accentStyle
      ? accentStyle.checkbox
      : checked
        ? 'border-[#1d4ed8] bg-[#1d4ed8]'
        : 'border-[#aebac1] bg-white';

  const avatarClass = !isEligible
    ? 'bg-[#f1f5f9] text-[#94a3b8]'
    : accentStyle
      ? accentStyle.avatar
      : checked
        ? 'bg-[#1d4ed8] text-white'
        : 'bg-[#e9edef] text-[#667781]';

  return (
    <div
      role="option"
      aria-selected={checked}
      aria-disabled={!isEligible}
      tabIndex={isEligible ? 0 : -1}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (!isEligible) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate();
        }
      }}
      className={`${gridClass} ${isEligible ? 'cursor-pointer' : 'cursor-not-allowed'} border-b border-[#f0f2f5] px-4 py-2 transition-colors last:border-b-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#93c5fd] ${rowClass} ${isActionLoading ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center justify-center">
        <div
          role="checkbox"
          aria-checked={checked}
          aria-disabled={!isEligible}
          className={`flex h-4 w-4 items-center justify-center rounded border-2 transition-all ${checkboxClass}`}
        >
          {checked && <Check size={10} className="text-white" strokeWidth={3} />}
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-2 overflow-hidden">
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-colors ${avatarClass}`}
        >
          {contactInitials(displayName)}
        </div>
        <span className="min-w-0 truncate text-[12px] font-medium text-[#111b21]" title={displayName}>
          {displayName}
        </span>
        {optInState === 'opted_out' ? (
          <span className="shrink-0 rounded bg-red-50 border border-red-200 px-1.5 py-0.2 text-[9px] font-semibold text-red-600" title="Contact opted out. Cannot be messaged.">
            Opted Out
          </span>
        ) : optInState === 'pending' ? (
          <span className={`shrink-0 rounded px-1.5 py-0.2 text-[9px] font-semibold ${consentMode === 'consent' ? 'bg-amber-100/80 border border-amber-300 text-amber-800' : 'bg-amber-50 border border-amber-200 text-amber-700'}`} title="Consent unconfirmed. Send a consent campaign first.">
            Consent Pending
          </span>
        ) : consentMode === 'consent' ? (
          <span className="shrink-0 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 text-[9px] font-semibold text-emerald-700" title="Contact has already given consent.">
            Opted In
          </span>
        ) : null}
        {onAskConsent && optInState === 'pending' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAskConsent(contact);
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-800 border border-amber-300 px-2 py-0.5 text-[9px] font-semibold transition-colors cursor-pointer shadow-2xs hover:shadow-xs"
            title="Ask for WhatsApp opt-in consent"
          >
            <ShieldCheck size={11} className="text-amber-600" />
            <span>Get Consent</span>
          </button>
        )}
      </div>

      <div className="flex min-w-0 justify-center px-1">
        <CampaignContactTagBadge contact={contact} />
      </div>

      <div className="flex min-w-0 justify-end">
        <CampaignContactPhoneChip contact={contact} />
      </div>

      {showCampaignHistoryColumns ? (
        <div className="flex min-w-0 items-center justify-center px-1 text-center">
          <CampaignContactPreviousCampaignCell contact={contact} />
        </div>
      ) : null}
    </div>
  );
};

export const ContactSearchLoadingPanel = ({ query }) => {
  const ft = useCampaignFormT();
  return (
  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff6ff]">
      <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
    </div>
    <p className="text-[12px] font-semibold text-[#111b21]">{ft('searchingContacts')}</p>
    <p className="mt-1 max-w-[240px] text-[10px] text-[#8696a0]">
      {ft('searchingMatches', { query })}
    </p>
  </div>
  );
};

export const CampaignAudiencePagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  loading,
  onPageChange,
  variant = 'footer',
  className = '',
}) => {
  const ft = useCampaignFormT();
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const isLargePageCount = totalPages > 10;
  const visiblePages = getVisiblePageNumbers(currentPage, totalPages, isLargePageCount);
  const navBtnClass =
    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-40 disabled:cursor-not-allowed';

  const renderPageButtons = () =>
    visiblePages.map((page, idx) =>
      page === 'ellipsis' ? (
        <span key={`ellipsis-${idx}`} className="shrink-0 select-none px-0.5 text-[11px] text-[#94a3b8]">
          …
        </span>
      ) : (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          disabled={loading}
          aria-label={ft('goToPage', { page })}
          aria-current={page === currentPage ? 'page' : undefined}
          className={`h-7 min-w-[28px] shrink-0 rounded-lg border px-1.5 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
            page === currentPage
              ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
              : 'border-[#e9edef] bg-white text-[#111b21] hover:bg-[#f0f2f5]'
          }`}
        >
          {page}
        </button>
      ),
    );

  const rangeLabel = (
    <p className="shrink-0 text-[10px] font-medium text-[#667781] sm:text-[11px]">
      <span className="font-semibold text-[#111b21]">{startItem}–{endItem}</span>
      {' '}{ft('paginationOf')}{' '}
      <span className="font-semibold text-[#111b21]">{totalItems}</span>
    </p>
  );

  const pageControls = isLargePageCount ? (
    <>
      <div className="flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1 || loading}
          aria-label={ft('previousPage')}
          className={navBtnClass}
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-[11px] font-semibold text-[#111b21] tabular-nums">
          {currentPage}/{totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages || loading}
          aria-label={ft('nextPage')}
          className={navBtnClass}
        >
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="hidden min-w-0 items-center gap-1 sm:flex">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1 || loading}
          aria-label={ft('previousPage')}
          className={navBtnClass}
        >
          <ChevronLeft size={14} />
        </button>
        <div className="flex max-w-full items-center gap-1 overflow-x-auto px-0.5">
          {renderPageButtons()}
        </div>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages || loading}
          aria-label={ft('nextPage')}
          className={navBtnClass}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </>
  ) : (
    <div className="flex min-w-0 items-center gap-1">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1 || loading}
        aria-label={ft('previousPage')}
        className={navBtnClass}
      >
        <ChevronLeft size={14} />
      </button>
      <div className="flex max-w-full items-center gap-1 overflow-x-auto px-0.5">
        {renderPageButtons()}
      </div>
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages || loading}
        aria-label={ft('nextPage')}
        className={navBtnClass}
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );

  if (variant === 'toolbar') {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2 sm:px-5 ${className}`.trim()}
      >
        {rangeLabel}
        {pageControls}
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 space-y-2 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 shadow-[0_-4px_12px_rgba(11,20,26,0.04)] ${className}`.trim()}
    >
      <p className="text-center text-[10px] font-medium text-[#667781] sm:text-left sm:text-[11px]">
        Showing <span className="font-semibold text-[#111b21]">{startItem}–{endItem}</span> of{' '}
        <span className="font-semibold text-[#111b21]">{totalItems}</span> contacts
      </p>
      {isLargePageCount ? (
        <>
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label={ft('previousPage')}
              className={navBtnClass}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[11px] font-semibold text-[#111b21]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label={ft('nextPage')}
              className={navBtnClass}
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="hidden min-w-0 items-center justify-end gap-1 sm:flex">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label={ft('previousPage')}
              className={navBtnClass}
            >
              <ChevronLeft size={14} />
            </button>
            <div className="flex max-w-full items-center gap-1 overflow-x-auto px-0.5 lg:flex-wrap lg:justify-end lg:overflow-visible">
              <span className="shrink-0 px-1 text-[10px] font-semibold text-[#667781] lg:hidden">
                {currentPage}/{totalPages}
              </span>
              {renderPageButtons()}
            </div>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label={ft('nextPage')}
              className={navBtnClass}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            aria-label={ft('previousPage')}
            className={navBtnClass}
          >
            <ChevronLeft size={14} />
          </button>
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1 overflow-x-auto px-0.5">
            {renderPageButtons()}
          </div>
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            aria-label={ft('nextPage')}
            className={navBtnClass}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

/** Tap the main area to open full screen view; Clear sits alongside when contacts are selected. */
export const CampaignAudienceFullScreenCta = ({
  selectedCount,
  recipientLabel,
  onOpen,
  onClearSelection,
  showClear = false,
}) => {
  const ft = useCampaignFormT();
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex items-stretch border-b border-[#bfdbfe] bg-[#f0f7ff]">
      <motion.button
        type="button"
        onClick={onOpen}
        aria-label={ft('fullScreenView')}
        initial={reduceMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        whileHover={
          reduceMotion
            ? { backgroundColor: '#e8f1fd' }
            : { backgroundColor: '#e8f1fd', y: -1, boxShadow: '0 4px 14px rgba(29, 78, 216, 0.12)' }
        }
        whileTap={reduceMotion ? undefined : { scale: 0.995, y: 0 }}
        className="relative flex min-w-0 flex-1 items-center gap-3 overflow-hidden px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#93c5fd]"
      >
        {!reduceMotion ? (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-none bg-[#1d4ed8]/[0.04]"
            animate={{ opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        ) : null}

        <motion.span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1 bg-[#1d4ed8]"
          animate={reduceMotion ? undefined : { opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        <motion.span
          aria-hidden
          className="relative shrink-0 text-[#1d4ed8]"
          animate={reduceMotion ? undefined : { scale: [1, 1.12, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Maximize2 size={18} />
        </motion.span>

        <span className="relative flex-1 text-[13px] font-semibold text-[#111b21]">{ft('fullScreenView')}</span>

        {(selectedCount > 0 || recipientLabel) ? (
          <span className="relative shrink-0 text-[11px] font-medium text-[#166534]">
            {recipientLabel || `${selectedCount} selected`}
          </span>
        ) : null}

        <motion.span
          aria-hidden
          className="relative shrink-0 text-[#1d4ed8]"
          animate={reduceMotion ? undefined : { x: [0, 4, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronRight size={16} />
        </motion.span>
      </motion.button>

      {showClear ? (
        <button
          type="button"
          onClick={onClearSelection}
          className="shrink-0 border-l border-[#bfdbfe] px-3 text-[11px] font-semibold text-[#e53935] transition-colors hover:bg-[#fef2f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#fca5a5]"
        >
          {ft('clear')}
        </button>
      ) : null}
    </div>
  );
};

export const CampaignAudienceFilterBar = ({
  groups,
  activeGroupId,
  onActiveGroupChange,
  searchQuery,
  onSearchQueryChange,
  tagSearch,
  onTagSearchChange,
  isApiSearchActive,
  searchLoading,
}) => {
  const ft = useCampaignFormT();
  return (
  <div className="flex flex-col gap-2 border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-3 lg:flex-row lg:items-center">
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
      <button
        type="button"
        onClick={() => onActiveGroupChange(null)}
        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
          !activeGroupId ? 'bg-[#1d4ed8] text-white shadow-sm' : 'bg-white text-[#667781] hover:text-[#1e40af]'
        }`}
      >
        {ft('allContactsChip')}
      </button>
      {groups.map((g) => (
        <button
          type="button"
          key={g.id}
          onClick={() => onActiveGroupChange(g.id)}
          className={`max-w-[140px] shrink-0 truncate rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
            activeGroupId === g.id
              ? 'bg-[#1d4ed8] text-white shadow-sm'
              : 'bg-white text-[#667781] hover:text-[#1e40af]'
          }`}
        >
          {g.group_name || g.audienceGroupName || g.audience_group_name || g.name}
        </button>
      ))}
    </div>

    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
      <div className="relative min-w-0 flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
        <input
          type="text"
          placeholder={ft('searchNameOrNumberPlaceholder')}
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          aria-busy={isApiSearchActive && searchLoading}
          className={`w-full rounded-lg border border-[#e9edef] bg-white py-2 pl-9 text-[12px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8] ${
            isApiSearchActive && searchLoading ? 'border-[#93c5fd] bg-[#f8fbff] pr-9' : 'pr-3'
          }`}
        />
        {isApiSearchActive && searchLoading ? (
          <Loader2
            size={14}
            aria-hidden
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#1d4ed8]"
          />
        ) : null}
      </div>
      <div className="relative w-full shrink-0 sm:w-[160px]">
        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={13} />
        <input
          type="text"
          placeholder={ft('filterByTag')}
          value={tagSearch}
          onChange={(e) => onTagSearchChange(e.target.value)}
          className="w-full rounded-lg border border-[#e9edef] bg-white py-2 pl-9 pr-3 text-[12px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8]"
        />
      </div>
    </div>
  </div>
  );
};

const focusInputClass =
  'h-7 w-full rounded-md border border-[#e9edef] bg-white text-[11px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8]';

const focusIconBtnClass =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#e9edef] bg-white text-[#667781] transition-colors hover:bg-[#f0f2f5] disabled:opacity-40';

/** Ultra-compact prev/next for the focus command strip. */
export const CampaignAudiencePaginationMinimal = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  loading,
  onPageChange,
}) => {
  const ft = useCampaignFormT();
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1 || loading}
        aria-label={ft('previousPage')}
        className={focusIconBtnClass}
      >
        <ChevronLeft size={13} />
      </button>
      <span className="min-w-[4.5rem] text-center text-[10px] font-semibold tabular-nums text-[#667781]">
        {startItem}-{endItem}
        <span className="text-[#cbd5e1]">/</span>
        {totalItems}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages || loading}
        aria-label={ft('nextPage')}
        className={focusIconBtnClass}
      >
        <ChevronRight size={13} />
      </button>
    </div>
  );
};

/**
 * Top header for expanded audience view — back, title, done.
 */
export const CampaignAudienceFocusHeader = ({
  recipientCount,
  onClose,
  closeDisabled = false,
}) => {
  const ft = useCampaignFormT();
  return (
  <div className="relative shrink-0 overflow-hidden border-b border-[#bfdbfe] bg-gradient-to-b from-[#eff6ff] via-[#e8f1fd] to-[#dbeafe] px-3 py-3 sm:px-4">
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#1d4ed8]/70 to-transparent"
    />
    <div className="relative flex min-h-[52px] items-center justify-between">
      <div className="z-10 flex w-[5.25rem] shrink-0 justify-start sm:w-[5.75rem]">
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#93c5fd] bg-white px-2.5 text-[11px] font-semibold text-[#1d4ed8] shadow-[0_2px_8px_rgba(29,78,216,0.12)] transition-all hover:border-[#1d4ed8] hover:bg-white hover:shadow-[0_4px_12px_rgba(29,78,216,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93c5fd] disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          aria-label={ft('goBackToCampaignWizard')}
        >
          <ChevronLeft size={16} strokeWidth={2.5} aria-hidden />
          <span>{ft('back')}</span>
        </button>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-full max-w-[min(100%,340px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 px-14 text-center sm:max-w-[380px]">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#bfdbfe] bg-white text-[#1d4ed8] shadow-sm">
          <Users size={13} strokeWidth={2.25} aria-hidden />
        </div>
        <p className="truncate text-[14px] font-bold leading-none tracking-tight text-[#1e3a8a] sm:text-[15px]">
          {ft('audienceSelection')}
        </p>
        <span className="inline-flex shrink-0 items-center rounded-full border border-[#93c5fd]/80 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#1d4ed8] shadow-sm">
          {ft(recipientCount === 1 ? 'recipientsBadge' : 'recipientsBadgePlural', { count: recipientCount })}
        </span>
      </div>

      <div className="z-10 flex w-[5.25rem] shrink-0 justify-end sm:w-[5.75rem]">
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1e40af] bg-[#1d4ed8] px-3.5 text-[12px] font-bold text-white shadow-[0_4px_14px_rgba(29,78,216,0.38)] transition-all hover:border-[#1e3a8a] hover:bg-[#1e40af] hover:shadow-[0_6px_18px_rgba(29,78,216,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93c5fd] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
          aria-label={ft('doneReturnToCampaign')}
        >
          <Check size={15} strokeWidth={2.75} aria-hidden />
          <span>{ft('done')}</span>
        </button>
      </div>
    </div>
  </div>
  );
};

/** Left sidebar — audience mode selector and summary only. */
export const CampaignAudienceFocusSidebar = ({
  audienceMode,
  onAudienceModeChange,
  excludedTotal = 0,
  includedTotal = 0,
  filteredTotal = 0,
  audienceSummary,
}) => (
  <aside className="flex w-[252px] shrink-0 flex-col overflow-y-auto border-r border-[#e9edef] bg-white shadow-[1px_0_4px_rgba(0,0,0,0.04)] sm:w-[268px]">
    <CampaignAudienceModeSelector
      variant="sidebar"
      audienceMode={audienceMode}
      onAudienceModeChange={onAudienceModeChange}
      excludedTotal={excludedTotal}
      includedTotal={includedTotal}
      filteredTotal={filteredTotal}
    />

    {audienceSummary ? (
      <div className="mt-auto border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2">
        <p className="text-[10px] font-semibold leading-snug text-[#111b21]">{audienceSummary.headline}</p>
        <p className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-[#667781]">{audienceSummary.hint}</p>
      </div>
    ) : null}
  </aside>
);

/** Compact toolbar for search, filters, and bulk actions in the main panel. */
export const CampaignAudienceFocusToolbar = ({
  groups,
  activeGroupId,
  onActiveGroupChange,
  searchQuery,
  onSearchQueryChange,
  tagSearch,
  onTagSearchChange,
  isApiSearchActive,
  searchLoading,
  filteredCount,
  onSelectAllVisible,
  onSelectAllOnPage,
  onClearSelection,
  newGroupName,
  onNewGroupNameChange,
  onCreateGroup,
  isCreatingGroup,
  usesServerContactPagination,
  contactCurrentPage,
  contactPagination,
  pageSize,
  contactsPageLoading,
  onPageChange,
  audienceMode = AUDIENCE_MODE.ALL,
  previousCampaignId = '',
  selectedCount = 0,
  showClearSelection = false,
  allMatchingSelected = false,
  selectionActionLoading = false,
}) => {
  const ft = useCampaignFormT();
  const activeGroupKey = activeGroupId == null ? '' : String(activeGroupId);
  const isAllMode = audienceMode === AUDIENCE_MODE.ALL;
  const isCustomFilterMode = audienceMode === AUDIENCE_MODE.CUSTOM_FILTER;
  const isUsingPreviousCampaign = isCustomFilterMode && Boolean(String(previousCampaignId ?? '').trim());
  const usesServerFilterPanel = (isAllMode || isCustomFilterMode) && !isUsingPreviousCampaign;
  const isAllLikeMode = isAllMode || (isCustomFilterMode && !isUsingPreviousCampaign);
  const isSelectableListMode = isAllLikeMode || isUsingPreviousCampaign;
  const hideSearchInputs = usesServerFilterPanel;
  // Allow Select All while implicit + exclusions exist so users can clear exclusions in one click.
  const selectAllDisabled =
    filteredCount === 0
    || !isSelectableListMode
    || allMatchingSelected
    || selectionActionLoading;
  const selectAllOnPageDisabled =
    filteredCount === 0
    || !isSelectableListMode
    || selectionActionLoading;
  const searchHint =
    isApiSearchActive && !searchLoading && searchQuery.trim()
      ? ft(filteredCount === 1 ? 'matches' : 'matchesPlural', { count: filteredCount })
      : null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[#e9edef] bg-[#f8fafc] px-3 py-1.5 sm:flex-nowrap sm:px-4">
      {!hideSearchInputs ? (
        <>
          <div className="relative min-w-0 flex-1 basis-[140px]">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#8696a0]" size={12} />
            <input
              type="text"
              placeholder={ft('searchEllipsisPlaceholder')}
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              aria-busy={isApiSearchActive && searchLoading}
              className={`${focusInputClass} pl-7 pr-2 ${
                isApiSearchActive && searchLoading ? 'border-[#93c5fd] bg-[#f8fbff] pr-7' : ''
              }`}
            />
            {isApiSearchActive && searchLoading ? (
              <Loader2
                size={12}
                aria-hidden
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-[#1d4ed8]"
              />
            ) : null}
          </div>

          <div className="relative w-[88px] shrink-0 sm:w-[100px]">
            <Tag className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#8696a0]" size={11} />
            <input
              type="text"
              placeholder={ft('tags')}
              value={tagSearch}
              onChange={(e) => onTagSearchChange(e.target.value)}
              className={`${focusInputClass} pl-7 pr-2`}
            />
          </div>
        </>
      ) : null}

      {!usesServerFilterPanel ? (
      <select
        value={activeGroupKey}
        onChange={(e) => {
          const v = e.target.value;
          if (!v) {
            onActiveGroupChange(null);
            return;
          }
          const match = groups.find((g) => String(g.id) === v);
          onActiveGroupChange(match ? match.id : v);
        }}
        disabled={!isAllMode}
        className={`${focusInputClass} w-[108px] shrink-0 cursor-pointer pl-2 pr-6 sm:w-[120px] disabled:cursor-not-allowed disabled:opacity-50`}
        aria-label={ft('filterByGroup')}
      >
        <option value="">{ft('allGroups')}</option>
        {groups.map((g) => (
          <option key={g.id} value={String(g.id)}>
            {g.group_name || g.audienceGroupName || g.audience_group_name || g.name}
          </option>
        ))}
      </select>
      ) : null}

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onSelectAllVisible}
          disabled={selectAllDisabled}
          className="inline-flex items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 py-1 text-[10px] font-semibold text-[#1e40af] transition-colors hover:bg-[#eff6ff] disabled:opacity-40"
        >
          {selectionActionLoading ? <Loader2 size={10} className="animate-spin" aria-hidden /> : null}
          {ft('selectAll')}
        </button>
        {onSelectAllOnPage ? (
          <button
            type="button"
            onClick={onSelectAllOnPage}
            disabled={selectAllOnPageDisabled}
            className="inline-flex items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 py-1 text-[10px] font-semibold text-[#1e40af] transition-colors hover:bg-[#eff6ff] disabled:opacity-40"
          >
            {selectionActionLoading ? <Loader2 size={10} className="animate-spin" aria-hidden /> : null}
            {ft('selectAllOnPage')}
          </button>
        ) : null}
        {showClearSelection ? (
          <button
            type="button"
            onClick={onClearSelection}
            disabled={selectionActionLoading}
            className="rounded-md border border-[#e9edef] bg-white px-2 py-1 text-[10px] font-semibold text-[#e53935] transition-colors hover:bg-[#fef2f2] disabled:opacity-40"
          >
            {ft('clear')}
          </button>
        ) : null}
      </div>

      {selectedCount > 0 && onCreateGroup && isAllMode ? (
        <div className="flex shrink-0 items-center gap-1">
          <input
            type="text"
            placeholder={ft('groupNamePlaceholder')}
            value={newGroupName}
            onChange={(e) => onNewGroupNameChange(e.target.value)}
            className={`${focusInputClass} w-[88px] px-2 sm:w-[100px]`}
          />
          <button
            type="button"
            onClick={onCreateGroup}
            disabled={isCreatingGroup || !newGroupName?.trim()}
            className="inline-flex items-center gap-0.5 rounded-md bg-[#1d4ed8] px-2 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:opacity-40"
          >
            {isCreatingGroup ? <Loader2 size={10} className="animate-spin" /> : <Plus size={10} />}
            {ft('save')}
          </button>
        </div>
      ) : null}

      {searchHint ? (
        <span className="hidden shrink-0 text-[10px] font-medium text-[#667781] md:inline">
          {searchHint}
        </span>
      ) : null}

      {usesServerContactPagination ? (
        <div className="ml-auto flex shrink-0 items-center">
          <CampaignAudiencePaginationMinimal
            currentPage={contactCurrentPage}
            totalPages={contactPagination.totalPages}
            totalItems={contactPagination.totalItems}
            pageSize={pageSize}
            loading={contactsPageLoading}
            onPageChange={onPageChange}
          />
        </div>
      ) : null}
    </div>
  );
};

export const CampaignContactPickerList = ({
  contacts,
  selectedContacts,
  onToggleContact,
  contactsPageLoading,
  searchLoading,
  isApiSearchActive,
  searchQuery,
  variant = 'compact',
  emptyMessage = null,
  implicitAllSelected = false,
  selectionOptions = null,
  showCampaignHistoryColumns = false,
  scrollContainerRef = null,
  scrollContainerEl = null,
  alwaysShowHorizontalScroll = false,
  consentMode = 'normal',
  onAskConsent,
}) => {
  const ft = useCampaignFormT();
  const resolvedEmptyMessage = emptyMessage || ft('tryDifferentSearch');
  const resolvedSelectionOptions = useMemo(() => {
    if (selectionOptions) return selectionOptions;
    if (implicitAllSelected) return { implicitAllSelected: true };
    return { recipientKeySet: buildSelectedContactKeySet(selectedContacts) };
  }, [selectionOptions, implicitAllSelected, selectedContacts]);

  const isSelected = (contact) =>
    isContactInAudienceSelection(contact, selectedContacts, resolvedSelectionOptions);

  if (isApiSearchActive && searchLoading) {
    return <ContactSearchLoadingPanel query={searchQuery.trim()} />;
  }

  if (contacts.length === 0) {
    if (contactsPageLoading) {
      return (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center" role="status" aria-live="polite">
          <Loader2 size={24} className="mb-3 animate-spin text-[#1d4ed8]" aria-hidden />
          <p className="text-[12px] font-semibold text-[#111b21]">{ft('filteringContacts')}</p>
          <p className="mt-1 text-[10px] text-[#8696a0]">{ft('loadingContacts')}</p>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <Search size={26} className="mb-2 text-[#e9edef]" />
        <p className="text-[12px] font-semibold text-[#667781]">{ft('noContactsFound')}</p>
        <p className="mt-1 text-[10px] text-[#8696a0]">
          {isApiSearchActive
            ? ft('noContactsMatchSearch', { query: searchQuery.trim() })
            : resolvedEmptyMessage}
        </p>
      </div>
    );
  }

  const listContent = (
    <div
      role="listbox"
      aria-multiselectable="true"
      aria-label={ft('selectCampaignRecipients')}
      className="relative"
    >
      {contactsPageLoading && !searchLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
          <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
        </div>
      ) : null}
      {showCampaignHistoryColumns ? (
        <CampaignContactPickerHeader
          variant={variant}
          showCampaignHistoryColumns={showCampaignHistoryColumns}
        />
      ) : null}
      {contacts.map((contact) => (
        <CampaignContactPickerRow
          key={contact.contactIncludeId || contact.contact_include_id || contact.contactExcludeId || contact.contact_exclude_id || contact.id || contact.member_id}
          contact={contact}
          isChecked={isSelected(contact)}
          onToggle={onToggleContact}
          variant={variant}
          showCampaignHistoryColumns={showCampaignHistoryColumns}
          consentMode={consentMode}
          onAskConsent={onAskConsent}
        />
      ))}
    </div>
  );

  if (showCampaignHistoryColumns) {
    return (
      <CampaignContactPickerHorizontalScrollShell
        scrollContainerRef={scrollContainerRef}
        scrollContainerEl={scrollContainerEl}
        contentKey={`${contacts.length}-${variant}-${alwaysShowHorizontalScroll ? 'always' : 'auto'}`}
        fixedTrackZIndex={variant === 'focus' ? 100 : 40}
        alwaysShowHorizontalScroll={alwaysShowHorizontalScroll}
      >
        {listContent}
      </CampaignContactPickerHorizontalScrollShell>
    );
  }

  return listContent;
};

const contactRowKey = (contact) =>
  contact.contactIncludeId
  || contact.contact_include_id
  || contact.contactExcludeId
  || contact.contact_exclude_id
  || contact.id
  || contact.member_id;

export const CampaignAudienceMergedContactList = ({
  audienceMode,
  primaryContacts,
  secondaryContacts,
  primarySectionTitle,
  secondarySectionTitle,
  onPrimaryMembershipToggle,
  onSecondaryMembershipToggle,
  membershipActionKey = null,
  membershipLoading = false,
  contactsPageLoading,
  searchLoading,
  isApiSearchActive,
  searchQuery,
  emptyMessage = null,
  showCampaignHistoryColumns = false,
  scrollContainerRef = null,
  scrollContainerEl = null,
  alwaysShowHorizontalScroll = false,
  consentMode = 'normal',
  onAskConsent,
}) => {
  const ft = useCampaignFormT();
  const resolvedEmptyMessage = emptyMessage || ft('noContactsFound');

  if (isApiSearchActive && searchLoading) {
    return <ContactSearchLoadingPanel query={searchQuery.trim()} />;
  }

  const hasPrimary = primaryContacts.length > 0;
  const hasSecondary = secondaryContacts.length > 0;

  if (!hasPrimary && !hasSecondary) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <Search size={26} className="mb-2 text-[#e9edef]" />
        <p className="text-[12px] font-semibold text-[#667781]">{ft('noContactsFound')}</p>
        <p className="mt-1 text-[10px] text-[#8696a0]">
          {isApiSearchActive
            ? ft('noContactsMatchSearch', { query: searchQuery.trim() })
            : resolvedEmptyMessage}
        </p>
      </div>
    );
  }

  const isExceptMode = audienceMode === AUDIENCE_MODE.EXCEPT;
  const isOnlyTheseMode = audienceMode === AUDIENCE_MODE.ONLY_THESE;
  const primaryTone = isExceptMode ? 'danger' : 'primary';
  const secondaryTone = isExceptMode ? 'primary' : 'muted';
  const primaryRowAccent = isExceptMode ? 'exclude' : isOnlyTheseMode ? 'receive' : null;
  const secondaryRowAccent = isExceptMode ? 'receive' : 'neutral';

  const listContent = (
    <div role="listbox" aria-label={ft('manageCampaignAudience')} className="relative">
      {contactsPageLoading && !searchLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
          <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
        </div>
      ) : null}

      {showCampaignHistoryColumns ? (
        <CampaignContactPickerHeader
          variant="focus"
          showCampaignHistoryColumns={showCampaignHistoryColumns}
        />
      ) : null}

      {hasPrimary ? (
        <>
          <CampaignAudienceSectionHeader
            title={primarySectionTitle}
            count={primaryContacts.length}
            tone={primaryTone}
          />
          {primaryContacts.map((contact) => (
            <CampaignContactPickerRow
              key={`primary-${contactRowKey(contact)}`}
              contact={contact}
              isChecked
              onToggle={onPrimaryMembershipToggle}
              variant="focus"
              membershipState="active"
              onMembershipToggle={onPrimaryMembershipToggle}
              membershipActionKey={membershipActionKey}
              membershipLoading={membershipLoading}
              rowAccent={primaryRowAccent}
              showCampaignHistoryColumns={showCampaignHistoryColumns}
              consentMode={consentMode}
              onAskConsent={onAskConsent}
            />
          ))}
        </>
      ) : null}

      {hasSecondary ? (
        <>
          <CampaignAudienceSectionHeader
            title={secondarySectionTitle}
            count={secondaryContacts.length}
            tone={secondaryTone}
          />
          {secondaryContacts.map((contact) => (
            <CampaignContactPickerRow
              key={`secondary-${contactRowKey(contact)}`}
              contact={contact}
              isChecked={isExceptMode}
              onToggle={onSecondaryMembershipToggle}
              variant="focus"
              membershipState="inactive"
              onMembershipToggle={onSecondaryMembershipToggle}
              membershipActionKey={membershipActionKey}
              membershipLoading={membershipLoading}
              rowAccent={secondaryRowAccent}
              showCampaignHistoryColumns={showCampaignHistoryColumns}
              consentMode={consentMode}
              onAskConsent={onAskConsent}
            />
          ))}
        </>
      ) : null}
    </div>
  );

  if (showCampaignHistoryColumns) {
    return (
      <CampaignContactPickerHorizontalScrollShell
        scrollContainerRef={scrollContainerRef}
        scrollContainerEl={scrollContainerEl}
        contentKey={`${primaryContacts.length}-${secondaryContacts.length}-focus-${alwaysShowHorizontalScroll ? 'always' : 'auto'}`}
        fixedTrackZIndex={100}
        alwaysShowHorizontalScroll={alwaysShowHorizontalScroll}
      >
        {listContent}
      </CampaignContactPickerHorizontalScrollShell>
    );
  }

  return listContent;
};
