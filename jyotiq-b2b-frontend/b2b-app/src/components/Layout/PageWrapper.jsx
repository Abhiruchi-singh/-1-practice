import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SearchField from '../ui/SearchField';
import AppTopNav from '../SidebarNext/AppTopNav';
import { usePageHeaderLead } from './PageHeaderLeadContext';

/**
 * PageWrapper — standard shell for post-login pages.
 * Title / page tools portal into the shared dashboard chrome bar.
 */

export const ActionBtn = ({ onClick, title, children, active = false, ...props }) => (
  <button
    onClick={onClick}
    title={title}
    {...props}
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150
      ${active
        ? 'bg-slate-100 text-slate-900'
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
  >
    {children}
  </button>
);

const PageWrapper = ({
  title,
  subtitle,
  icon: Icon,
  iconSrc,
  iconWrapperClassName = '',
  iconProps = {},
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search…',
  headerToolbar,
  headerBeforeTitle,
  headerAfterTitle,
  headerSplitWidth,
  headerRight,
  contentClass = '',
  hideHeader = false,
  children,
}) => {
  const chrome = usePageHeaderLead();
  const leadSlotRef = chrome?.leadSlotRef;
  // Read the host immediately when the dashboard chrome is already mounted
  // (normal page navigations) so the title portals on the first paint.
  const [leadEl, setLeadEl] = useState(() => leadSlotRef?.current ?? null);
  const inDashboardChrome = chrome !== null;
  const hasSearch = onSearchChange !== undefined;
  const useSplitHeader = Boolean(headerSplitWidth && headerAfterTitle);
  const splitWidth =
    typeof headerSplitWidth === 'number' ? `${headerSplitWidth}px` : headerSplitWidth;
  const chromeH = 'h-[var(--app-chrome-h,3.75rem)]';
  const useChromePortal = inDashboardChrome && Boolean(leadEl) && !hideHeader;
  const useLocalFallback = !inDashboardChrome && !hideHeader;
  // Let pages that opt into overflow-y-auto (Design Studio, etc.) win.
  const bodyOverflowClass = /\boverflow-/.test(contentClass) ? '' : 'overflow-hidden';

  useLayoutEffect(() => {
    const node = leadSlotRef?.current ?? null;
    setLeadEl((prev) => (prev === node ? prev : node));
  }, [leadSlotRef]);

  const renderIconTitle = () => (
    <>
      {headerBeforeTitle ? (
        <div className="flex shrink-0 items-center">{headerBeforeTitle}</div>
      ) : null}
      {(iconSrc || Icon) && (
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-brand-soft,#eff6ff)] text-[var(--color-brand,#1d4ed8)] ${iconWrapperClassName}`}
        >
          {iconSrc ? (
            <img src={iconSrc} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icon size={17} strokeWidth={1.9} className="text-[var(--color-brand,#1d4ed8)]" {...iconProps} />
          )}
        </div>
      )}

      <h1 className="min-w-0 truncate py-0.5 text-[18px] font-semibold leading-snug tracking-tight text-slate-900 md:text-[20px]">
        {title}
      </h1>
    </>
  );

  const renderLead = ({ withLocalNav = false } = {}) => (
    <div
      className={`flex w-full min-w-0 flex-1 items-center self-stretch overflow-visible ${chromeH} ${
        useSplitHeader
          ? 'flex-nowrap px-0 py-0'
          : // Desktop keeps tools on one row; wrap only on very narrow widths
            // so fixed chrome height (viewport lock) is not broken on lg+.
            'flex-wrap gap-x-3 gap-y-1 px-4 py-0 sm:flex-nowrap md:px-5'
      }`}
    >
      {useSplitHeader ? (
        <>
          <div
            className={`flex shrink-0 items-center gap-x-3 border-r border-slate-200/80 px-4 py-2 sm:py-0 md:px-5 ${chromeH}`}
            style={{ width: splitWidth }}
          >
            {renderIconTitle()}
          </div>
          <div className={`flex min-w-0 flex-1 items-center px-4 py-2 sm:py-0 md:px-5 ${chromeH}`}>
            {headerAfterTitle}
          </div>
        </>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-x-3 gap-y-2">
          {renderIconTitle()}
          {headerAfterTitle && (
            <div className="flex shrink-0 items-center self-center sm:border-l sm:border-slate-200/80 sm:pl-3">
              {headerAfterTitle}
            </div>
          )}
        </div>
      )}

      {!useSplitHeader && (headerToolbar || hasSearch || headerRight) && (
        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-2 sm:ml-auto sm:w-auto sm:max-w-[min(100%,36rem)] sm:shrink-0 sm:flex-nowrap">
          {hasSearch && (
            <SearchField
              value={searchQuery || ''}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              compact
            />
          )}
          {headerToolbar}
          {headerRight && (
            <div className="flex shrink-0 items-center gap-1">{headerRight}</div>
          )}
        </div>
      )}

      {withLocalNav && (
        <div className="ml-auto flex shrink-0 items-center pl-2">
          <AppTopNav />
        </div>
      )}
    </div>
  );

  return (
    <div className="app-page bg-[#f0f2f5]">
      {useChromePortal && createPortal(renderLead(), leadEl)}

      {useLocalFallback && (
        <div className={`app-shell__chrome flex items-center border-b border-slate-200/90 bg-white`}>
          {renderLead({ withLocalNav: true })}
        </div>
      )}

      <div className={`app-page__body ${bodyOverflowClass} ${contentClass}`.trim()}>
        {children}
      </div>
    </div>
  );
};

export default PageWrapper;
