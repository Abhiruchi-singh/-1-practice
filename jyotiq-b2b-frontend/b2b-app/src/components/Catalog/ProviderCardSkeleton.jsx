import React from 'react';
import { Skeleton, SkeletonCircle, SkeletonText } from '../ui';

/**
 * Placeholder matching ProviderCard layout: avatar, text stack, actions, location row.
 */
export default function ProviderCardSkeleton() {
  return (
    <div
      className={cnShell()}
      style={{ fontFamily: 'var(--font-primary)' }}
      aria-hidden
    >
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <SkeletonCircle size={56} />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <Skeleton className="h-3.5 w-full max-w-[90%]" rounded="md" />
              <Skeleton className="h-2.5 w-full max-w-[100%]" rounded="md" />
              <Skeleton className="h-2.5 w-full max-w-[85%]" rounded="md" />
            </div>
          </div>
          <SkeletonText lines={3} gapClassName="gap-2" className="pt-0" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-3 shrink-0 rounded" rounded="sm" />
            <Skeleton className="h-2.5 flex-1 max-w-[220px]" rounded="md" />
          </div>
        </div>
        <div className="mt-auto flex w-full shrink-0 flex-col">
          <div className="h-2.5 shrink-0" aria-hidden />
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border-light)] pt-2.5">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} rounded="none" className="h-3 w-3 rounded-sm" />
              ))}
            </div>
            <Skeleton className="h-7 w-[4.75rem] shrink-0 rounded-lg" rounded="lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

function cnShell() {
  return [
    'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
    'border-[var(--color-border-light)]',
    'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
  ].join(' ');
}
