import React from 'react';

/**
 * Mirrors Marketing/CreateCampaign StepCard — isolated for CTWA module.
 */
export default function CtwaStepCard({
  stepLabel,
  title,
  subtitle,
  badge,
  icon: Icon,
  headerRight,
  searchBar,
  children,
  footer,
  scrollBody = true,
  className = '',
  noPad = false,
  style,
}) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.08)] ${className}`}
      style={style}
    >
      <div className="shrink-0 border-b border-[#e9edef] px-4 py-3">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
              <Icon size={15} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {stepLabel && (
                <span className="shrink-0 rounded bg-[#dbeafe] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1e40af]">
                  {stepLabel}
                </span>
              )}
              {badge && (
                <span className="shrink-0 rounded-full border border-[#bbf7d0] bg-[#dcfce7] px-2 py-0.5 text-[9px] font-semibold text-[#16a34a]">
                  {badge}
                </span>
              )}
              {title && (
                <h3 className="truncate text-[14px] font-semibold leading-tight text-[#111b21]">{title}</h3>
              )}
            </div>
            {subtitle && <p className="mt-0.5 truncate text-[11px] text-[#667781]">{subtitle}</p>}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      </div>
      {searchBar && (
        <div className="shrink-0 border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-2.5">{searchBar}</div>
      )}
      {scrollBody ? (
        <div className={`min-h-0 flex-1 ${noPad ? '' : 'p-5'} overflow-y-auto`}>{children}</div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      )}
      {footer}
    </div>
  );
}
