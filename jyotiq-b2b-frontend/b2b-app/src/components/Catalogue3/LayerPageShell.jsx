import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../Layout/PageWrapper';
import { Button, Card, EmptyState, PageSection, SpinnerPage } from '../ui';

export default function LayerPageShell({
  title,
  subtitle,
  icon,
  backTo,
  backState,
  backLabel = 'Back',
  count,
  countLabel = 'items',
  loading,
  loadingLabel = 'Loading…',
  notFound,
  notFoundTitle = 'Not Found',
  notFoundSubtitle,
  headerRight,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onEmptyAction,
  children,
  layerTitle,
  layerSubtitle,
}) {
  const navigate = useNavigate();

  return (
    <PageWrapper
      title={title}
      subtitle={subtitle}
      icon={icon}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder={searchPlaceholder}
      headerRight={headerRight}
    >
      <PageSection>
        {loading ? (
          <Card padding="lg" className="rounded-3xl">
            <SpinnerPage label={loadingLabel} />
          </Card>
        ) : notFound ? (
          <Card padding="lg" className="rounded-3xl">
            <EmptyState
              title={notFoundTitle}
              description={notFoundSubtitle}
              action={backLabel}
              onAction={() => navigate(backTo, backState ? { state: backState } : undefined)}
            />
          </Card>
        ) : (
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-[0_4px_16px_-6px_rgba(15,23,42,0.10)]">
            <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => navigate(backTo, backState ? { state: backState } : undefined)}
                  title={backLabel}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/95 bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
                >
                  <ArrowLeft size={18} strokeWidth={2} aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-black tracking-tight text-slate-900">{layerTitle}</p>
                  {layerSubtitle ? (
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5 truncate">{layerSubtitle}</p>
                  ) : null}
                </div>
                {count != null ? (
                  <span className="text-[10px] font-black px-3 py-1.5 rounded-full bg-[#dbeafe] text-[#1e40af] border border-[#bfdbfe] tabular-nums whitespace-nowrap sm:ml-auto">
                    {count} {countLabel}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="px-4 py-4 md:px-5 bg-[#f0f2f5]">
              {children ?? (
                <Card className="rounded-3xl" padding="lg">
                  <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                    onAction={onEmptyAction}
                  />
                </Card>
              )}
            </div>
          </div>
        )}
      </PageSection>
    </PageWrapper>
  );
}

export function EntityGrid({ children, empty, emptyIcon, emptyTitle, emptyDescription, emptyAction, onEmptyAction }) {
  if (empty) {
    return (
      <Card className="rounded-3xl" padding="lg">
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
          onAction={onEmptyAction}
        />
      </Card>
    );
  }

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
      style={{ fontFamily: 'var(--font-primary)' }}
      role="list"
    >
      {children}
    </div>
  );
}

export function PrimaryHeaderButton({ onClick, children }) {
  return (
    <Button variant="primary" size="md" onClick={onClick}>
      {children}
    </Button>
  );
}
