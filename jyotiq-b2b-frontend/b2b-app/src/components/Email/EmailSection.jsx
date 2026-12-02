import React from 'react';
import EmailTourHelpButton from '../../tour/EmailTourHelpButton.jsx';

/** Shared section chrome aligned with Marketing list/create pages. */
export default function EmailSection({
  title,
  subtitle,
  children,
  className = '',
  contentClassName = '',
  fillHeight = false,
  compact = false,
  headerPrefix = null,
  headerSuffix = null,
  tourStepKey,
  tourVariant = 'create',
  dataTour,
}) {
  const showHeader = title || subtitle || tourStepKey || headerPrefix || headerSuffix;

  return (
    <section
      className={`w-full min-w-0 bg-white rounded-xl border border-[#e9edef] overflow-hidden ${
        fillHeight ? 'xl:flex xl:min-h-0 xl:flex-1 xl:flex-col' : ''
      } ${className}`.trim()}
      data-tour={dataTour}
    >
      {showHeader ? (
        <div
          className={`flex shrink-0 flex-wrap items-center gap-x-2 gap-y-2 border-b border-[#f0f2f5] bg-[#fafbfc] ${
            compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
          } ${headerPrefix ? 'sm:gap-3' : ''}`}
        >
          {headerPrefix}
          <div className={`min-w-0 flex-1 flex flex-col ${compact ? 'gap-0.5' : 'gap-1.5'}`}>
            {title ? (
              <h3
                className={`font-semibold text-[#111b21] truncate ${
                  compact ? 'text-[11px]' : 'text-[12px]'
                }`}
              >
                {title}
              </h3>
            ) : null}
            {subtitle ? (
              <p
                className={`text-[#667781] leading-snug ${
                  compact ? 'line-clamp-2 text-[10px]' : 'text-[11px]'
                }`}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          {headerSuffix}
          {tourStepKey ? (
            <EmailTourHelpButton stepKey={tourStepKey} variant={tourVariant} />
          ) : null}
        </div>
      ) : null}
      <div
        className={`${compact ? 'p-2' : 'p-2.5'} ${fillHeight ? 'xl:flex xl:min-h-0 xl:flex-1 xl:flex-col' : ''} ${contentClassName}`.trim()}
      >
        {children}
      </div>
    </section>
  );
}
