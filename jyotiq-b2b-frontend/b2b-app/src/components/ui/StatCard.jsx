import React from 'react';

/**
 * Centralized KPI / metric card — compact horizontal layout (icon + value + label).
 *
 * accent: 'brand' | 'blue' | 'amber' | 'violet' | 'sky' | 'danger' | 'teal'
 * embedded: when true, omits outer border (for use inside StatCardRow).
 */

const ACCENT_CONFIG = {
  brand: { iconBg: 'bg-[#dbeafe]', iconColor: 'text-[#1d4ed8]' },
  blue: { iconBg: 'bg-[#e8f4fb]', iconColor: 'text-[#1565c0]' },
  amber: { iconBg: 'bg-[#fef3c7]', iconColor: 'text-[#b45309]' },
  violet: { iconBg: 'bg-[#f3e8ff]', iconColor: 'text-[#7c3aed]' },
  sky: { iconBg: 'bg-[#e0f2fe]', iconColor: 'text-[#0369a1]' },
  danger: { iconBg: 'bg-[#fdecea]', iconColor: 'text-[#e53935]' },
  teal: { iconBg: 'bg-sky-50', iconColor: 'text-sky-700' },
};

const TREND_CONFIG = {
  up: 'bg-[#dbeafe] text-[#1d4ed8]',
  down: 'bg-[#fdecea] text-[#e53935]',
  neutral: 'bg-[#f0f2f5] text-[#667781]',
  active: 'bg-[#dbeafe] text-[#1d4ed8]',
};

const ROW_COLS_CLASS = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
  5: 'sm:grid-cols-5',
};

function getTrendStyle(trend, trendVariant) {
  if (trendVariant && TREND_CONFIG[trendVariant]) return TREND_CONFIG[trendVariant];
  if (!trend) return '';
  if (String(trend).startsWith('+')) return TREND_CONFIG.up;
  if (String(trend).startsWith('-')) return TREND_CONFIG.down;
  const normalized = String(trend).toLowerCase();
  // Keep styling correct when trend label is localized (e.g. Ativo / Activo)
  if (normalized === 'active' || normalized === 'ativo' || normalized === 'activo') {
    return TREND_CONFIG.active;
  }
  return TREND_CONFIG.neutral;
}

const StatCard = ({
  icon: Icon,
  label,
  value,
  subtext,
  trend,
  trendVariant,
  accent = 'brand',
  embedded = false,
  onClick,
  className = '',
}) => {
  const cfg = ACCENT_CONFIG[accent] || ACCENT_CONFIG.brand;
  const Tag = onClick ? 'button' : 'div';

  const shellClass = embedded
    ? 'border-0 shadow-none hover:shadow-none hover:border-transparent rounded-none bg-transparent'
    : 'bg-white rounded-2xl border border-[#e9edef] hover:border-[#93c5fd] hover:shadow-[0_4px_12px_rgba(29,78,216,0.08)]';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`
        group relative flex w-full min-w-0 items-center gap-2
        px-2.5 py-2
        transition-all duration-200
        ${shellClass}
        ${onClick ? 'cursor-pointer text-left' : ''}
        ${className}
      `.trim()}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-[1.03] ${cfg.iconBg} ${cfg.iconColor}`}
      >
        {Icon ? <Icon size={15} strokeWidth={2} aria-hidden /> : null}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-bold leading-tight tracking-tight text-[#111b21] tabular-nums">
          {value}
        </p>
        <p className="truncate text-[10px] font-medium text-[#667781]">{label}</p>
        {subtext ? (
          <p className="mt-0.5 truncate text-[9px] leading-snug text-[#8696a0]">{subtext}</p>
        ) : null}
      </div>

      {trend ? (
        <span
          className={`shrink-0 self-start rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none ${getTrendStyle(trend, trendVariant)}`}
        >
          {trend}
        </span>
      ) : null}
    </Tag>
  );
};

/**
 * Single panel with dividers between embedded StatCards (template-list KPI strip).
 * @param {{ children: React.ReactNode, className?: string, columns?: 1|2|3|4|5 }} props
 */
export function StatCardRow({ children, className = '', columns }) {
  const count = React.Children.toArray(children).filter(Boolean).length;
  const cols = columns ?? Math.min(Math.max(count, 1), 5);
  const gridCols = ROW_COLS_CLASS[cols] || ROW_COLS_CLASS[3];

  return (
    <section
      className={`overflow-hidden rounded-xl border border-[#e9edef] bg-white ${className}`.trim()}
    >
      <div
        className={`grid grid-cols-1 divide-y divide-[#f0f2f5] sm:divide-x sm:divide-y-0 ${gridCols}`}
      >
        {React.Children.map(children, (child) => {
          if (!child || !React.isValidElement(child)) return null;
          return (
            <div key={child.key} className="min-w-0">
              {React.cloneElement(child, { embedded: true })}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default StatCard;
