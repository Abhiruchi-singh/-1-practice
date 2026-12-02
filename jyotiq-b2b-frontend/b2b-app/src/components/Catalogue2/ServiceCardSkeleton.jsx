import React from 'react';
import { Skeleton, SkeletonCircle, SkeletonText } from '../ui';

export default function ServiceCardSkeleton() {
  return (
    <div
      className={[
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
        'border-[var(--color-border-light)]',
        'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
      ].join(' ')}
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
          <SkeletonText lines={2} gapClassName="gap-2" className="pt-0" />
        </div>
        <div className="mt-auto flex w-full shrink-0 flex-col">
          <div className="h-2.5 shrink-0" aria-hidden />
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--color-border-light)] pt-2.5">
            <Skeleton className="h-7 w-[4.75rem] shrink-0 rounded-lg" rounded="lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
