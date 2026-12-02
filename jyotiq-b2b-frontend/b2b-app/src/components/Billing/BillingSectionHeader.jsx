import React from 'react';

/**
 * Shared compact section header for Billing tabs (Overview sections, Upgrade, Entitlements).
 * @param {{ emphasized?: boolean, eyebrow?: string }} props — emphasized = larger title for nested subsections
 */
const BillingSectionHeader = ({
  icon: Icon,
  title,
  description,
  children,
  emphasized = false,
  eyebrow,
}) => (
  <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc]">
    <div className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon ? (
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg border border-[#bfdbfe] bg-[#dbeafe] ${
              emphasized ? 'h-9 w-9' : 'h-8 w-8'
            }`}
          >
            <Icon size={emphasized ? 17 : 15} className="text-[#1e40af]" />
          </div>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#1d4ed8] leading-none">
              {eyebrow}
            </p>
          ) : null}
          <h2
            className={`text-[#111b21] leading-tight ${
              emphasized
                ? 'text-[15px] sm:text-[16px] font-bold tracking-tight'
                : 'text-[13px] font-semibold'
            } ${eyebrow ? 'mt-1' : ''}`}
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#667781] sm:line-clamp-1">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  </div>
);

export default BillingSectionHeader;
