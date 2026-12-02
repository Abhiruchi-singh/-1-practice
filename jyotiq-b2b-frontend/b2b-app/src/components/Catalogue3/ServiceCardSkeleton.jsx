import React from 'react';
import { Skeleton, SkeletonCircle, SkeletonText } from '../ui';

export default function ServiceCardSkeleton() {
  return (
    <div
      className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border-light)] bg-white p-3 shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]"
      aria-hidden
    >
      <div className="flex items-start gap-3">
        <SkeletonCircle size={56} />
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonText lines={2} />
          <Skeleton className="h-3 w-2/3 rounded" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-light)] pt-2.5">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-lg" />
      </div>
    </div>
  );
}
