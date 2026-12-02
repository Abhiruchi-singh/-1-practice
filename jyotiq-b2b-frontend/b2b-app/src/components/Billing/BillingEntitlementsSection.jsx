import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  Layers,
  Link2,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Badge, StatCard, StatCardRow } from '../ui';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import {
  entitlementsTheme,
  GROUP_TYPE_ACCENTS,
} from './billingEntitlementsTheme.js';
import {
  formatAccessCodeLabel,
  formatEntitlementLimitLabel,
  groupEntitlementsByType,
  summarizeEntitlements,
} from '../../utils/billingDisplay.js';

const TYPE_ICONS = {
  PRODUCT: Link2,
  MODULE: Layers,
  FEATURE: Sparkles,
  ENTITY: Zap,
};

const GROUP_TITLE_KEYS = {
  PRODUCT: 'accessTypeIntegrations',
  MODULE: 'modules',
  FEATURE: 'features',
  ENTITY: 'accessTypeEntity',
};

const STAT_ACCENTS = {
  active: 'brand',
  PRODUCT: 'blue',
  MODULE: 'violet',
  FEATURE: 'amber',
  ENTITY: 'teal',
};

function entitlementSectionId(type) {
  return `entitlement-section-${type}`;
}

function EntitlementColumn({ title, description, icon: Icon, variant, children }) {
  const isModules = variant === 'modules';

  return (
    <section
      className={`${entitlementsTheme.columnPanel} ${
        isModules ? entitlementsTheme.columnPanelModules : ''
      }`}
    >
      <header
        className={`${entitlementsTheme.columnHeader} ${
          isModules ? entitlementsTheme.columnHeaderModules : ''
        }`}
      >
        <div
          className={`${entitlementsTheme.columnIcon} ${
            isModules ? entitlementsTheme.columnIconModules : entitlementsTheme.columnIconExtras
          }`}
        >
          <Icon size={17} strokeWidth={2.25} aria-hidden />
        </div>
        <div className="min-w-0">
          <h3 className={entitlementsTheme.columnTitle}>{title}</h3>
          <p className={entitlementsTheme.columnDesc}>{description}</p>
        </div>
      </header>
      <div className={entitlementsTheme.groupsCol}>{children}</div>
    </section>
  );
}

function EntitlementItemRow({ item, bt }) {
  const hasAddon =
    Array.isArray(item.sources) && item.sources.some((s) => String(s).toUpperCase() === 'ADDON');
  const name = formatAccessCodeLabel(item.accessCode);
  const limitLabel = formatEntitlementLimitLabel(item, (key, fallback) => bt(key, fallback));

  return (
    <div
      className={`${entitlementsTheme.itemRow} ${item.isEnabled ? '' : entitlementsTheme.itemRowInactive}`}
      title={name}
    >
      <span
        className={item.isEnabled ? entitlementsTheme.itemStatusOn : entitlementsTheme.itemStatusOff}
        aria-hidden
      />
      <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#111b21]">{name}</p>
      <span className="hidden shrink-0 text-[10px] text-[#8696a0] sm:inline">{limitLabel}</span>
      <Badge variant={hasAddon ? 'violet' : item.isEnabled ? 'success' : 'neutral'} size="sm">
        {hasAddon
          ? bt('sourceAddon', 'Add-on')
          : item.isEnabled
            ? bt('statusActive', 'Active')
            : bt('statusInactive', 'Off')}
      </Badge>
    </div>
  );
}

function EntitlementGroup({ group, expanded, onToggle, highlighted, bt }) {
  const Icon = TYPE_ICONS[group.type] || Layers;
  const accent = GROUP_TYPE_ACCENTS[group.type] || GROUP_TYPE_ACCENTS.MODULE;
  const enabled = group.items.filter((i) => i.isEnabled).length;
  const titleKey = GROUP_TITLE_KEYS[group.type];
  const groupTitle = titleKey ? bt(titleKey, group.label) : group.label;
  const activeSummary = bt('groupActiveCount', '{enabled} of {total} active')
    .replace('{enabled}', String(enabled))
    .replace('{total}', String(group.items.length));

  return (
    <section
      id={entitlementSectionId(group.type)}
      className={`${entitlementsTheme.groupShell} border-l-[3px] ${accent.stripe} ${
        highlighted ? entitlementsTheme.groupShellHighlight : ''
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={entitlementsTheme.groupHeader}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent.icon}`}
        >
          <Icon size={15} strokeWidth={2.25} />
        </div>

        <div className="min-w-0 flex-1 text-left">
          <p className="text-[13px] font-semibold text-[#111b21]">{groupTitle}</p>
          <p className="text-[10px] text-[#667781]">{activeSummary}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${accent.badge}`}
          >
            {enabled}/{group.items.length}
          </span>
          <ChevronDown
            size={16}
            className={`text-[#8696a0] transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {expanded ? (
        <div className={entitlementsTheme.groupBody}>
          <div className={entitlementsTheme.groupItems}>
            {group.items.map((item) => (
              <EntitlementItemRow key={`${group.type}-${item.accessCode}`} item={item} bt={bt} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Plan access — GET /entitlements/tenants/:id/effective
 */
const BillingEntitlementsSection = ({ entitlements, bt }) => {
  const groupsRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const [expandedByType, setExpandedByType] = useState({});
  const [highlightedType, setHighlightedType] = useState(null);

  const summary = useMemo(() => summarizeEntitlements(entitlements), [entitlements]);
  const grouped = useMemo(() => groupEntitlementsByType(entitlements), [entitlements]);

  const [leftGroups, rightGroups] = useMemo(() => {
    const modules = grouped.filter((g) => g.type === 'MODULE');
    const others = grouped.filter((g) => g.type !== 'MODULE');
    return [modules, others];
  }, [grouped]);

  const isGroupExpanded = useCallback(
    (type) => expandedByType[type] !== false,
    [expandedByType],
  );

  const toggleGroup = useCallback((type) => {
    setExpandedByType((prev) => {
      const isOpen = prev[type] !== false;
      return { ...prev, [type]: !isOpen };
    });
  }, []);

  useEffect(
    () => () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const flashHighlight = useCallback((type) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setHighlightedType(type);
    highlightTimerRef.current = setTimeout(() => setHighlightedType(null), 1400);
  }, []);

  const scrollToElement = useCallback((element) => {
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const navigateToGroup = useCallback(
    (type) => {
      setExpandedByType((prev) => ({ ...prev, [type]: true }));
      flashHighlight(type);
      requestAnimationFrame(() => {
        scrollToElement(document.getElementById(entitlementSectionId(type)));
      });
    },
    [flashHighlight, scrollToElement],
  );

  const navigateToOverview = useCallback(() => {
    flashHighlight(null);
    requestAnimationFrame(() => {
      scrollToElement(groupsRef.current);
    });
  }, [flashHighlight, scrollToElement]);

  const navSegments = [
    {
      key: 'active',
      icon: Shield,
      label: bt('entitlementStatActive', 'Active'),
      value: String(summary.enabled),
      accent: STAT_ACCENTS.active,
      onClick: navigateToOverview,
    },
    {
      key: 'PRODUCT',
      icon: Link2,
      label: bt('accessTypeIntegrations', 'Integrations'),
      value: String(summary.integrations),
      accent: STAT_ACCENTS.PRODUCT,
      onClick: () => navigateToGroup('PRODUCT'),
      disabled: !grouped.some((g) => g.type === 'PRODUCT'),
    },
    {
      key: 'MODULE',
      icon: Layers,
      label: bt('modules', 'Modules'),
      value: String(summary.modules),
      accent: STAT_ACCENTS.MODULE,
      onClick: () => navigateToGroup('MODULE'),
      disabled: !grouped.some((g) => g.type === 'MODULE'),
    },
    {
      key: 'FEATURE',
      icon: Sparkles,
      label: bt('features', 'Features'),
      value: String(summary.features),
      accent: STAT_ACCENTS.FEATURE,
      onClick: () => navigateToGroup('FEATURE'),
      disabled: !grouped.some((g) => g.type === 'FEATURE'),
    },
    {
      key: 'ENTITY',
      icon: Zap,
      label: bt('accessTypeEntity', 'Limits'),
      value: String(summary.limits),
      accent: STAT_ACCENTS.ENTITY,
      onClick: () => navigateToGroup('ENTITY'),
      disabled: !grouped.some((g) => g.type === 'ENTITY'),
    },
  ];

  const renderGroups = (groups) =>
    groups.map((group) => (
      <EntitlementGroup
        key={group.type}
        group={group}
        expanded={isGroupExpanded(group.type)}
        onToggle={() => toggleGroup(group.type)}
        highlighted={highlightedType === group.type}
        bt={bt}
      />
    ));

  return (
    <div className={entitlementsTheme.shell}>
      <div className={entitlementsTheme.ambient} />

      <BillingSectionHeader
        icon={Shield}
        title={bt('entitlementsTitle', "What's included in your plan")}
      >
        <Badge variant="brand" size="sm">
          {summary.enabled}/{summary.total}
        </Badge>
      </BillingSectionHeader>

      <div className={entitlementsTheme.summaryPanel}>
        <StatCardRow columns={5}>
          {navSegments.map((seg) => (
            <StatCard
              key={seg.key}
              icon={seg.icon}
              label={seg.label}
              value={seg.value}
              accent={seg.accent}
              onClick={seg.disabled ? undefined : seg.onClick}
              className={seg.disabled ? 'opacity-45 pointer-events-none' : ''}
            />
          ))}
        </StatCardRow>
      </div>

      <div ref={groupsRef} className={`relative scroll-mt-16 ${entitlementsTheme.groupsGrid}`}>
        {grouped.length === 0 ? (
          <div className={entitlementsTheme.emptyState}>
            <Shield size={24} className="mb-2 text-[#8696a0]/80" />
            <p className="text-[14px] font-bold text-[#111b21]">
              {bt('noEntitlementsTitle', 'Nothing to show yet')}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-[#667781]">
              {bt(
                'noEntitlements',
                'Plan access details will appear here once your subscription is fully provisioned.',
              )}
            </p>
          </div>
        ) : (
          <>
            {leftGroups.length > 0 ? (
              <EntitlementColumn
                variant="modules"
                icon={Layers}
                title={bt('modules', 'Modules')}
                description={bt(
                  'modulesColumnDesc',
                  'Core product modules included with your subscription.',
                )}
              >
                {renderGroups(leftGroups)}
              </EntitlementColumn>
            ) : null}

            {rightGroups.length > 0 ? (
              <div className={leftGroups.length === 0 ? 'xl:col-span-2' : ''}>
                <EntitlementColumn
                  variant="extras"
                  icon={Box}
                  title={bt('extrasColumnTitle', 'Integrations & capabilities')}
                  description={bt(
                    'extrasColumnDesc',
                    'Connected services, features, and usage limits on your plan.',
                  )}
                >
                  {renderGroups(rightGroups)}
                </EntitlementColumn>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};

export default BillingEntitlementsSection;
