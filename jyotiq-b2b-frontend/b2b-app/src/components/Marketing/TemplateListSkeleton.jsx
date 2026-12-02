import React from 'react';
import { Skeleton } from '../ui';

function TemplateCardSkeleton() {
  return (
    <div
      className="flex flex-col rounded-xl border border-[#e9edef] bg-white p-3"
      aria-hidden
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-[78%] max-w-full" rounded="md" />
          <Skeleton className="h-2 w-14" rounded="md" />
        </div>
        <Skeleton className="h-5 w-16 shrink-0" rounded="full" />
      </div>
      <Skeleton className="mt-2.5 min-h-[88px] w-full" rounded="lg" />
      <div className="mt-2 flex items-center justify-between gap-2">
        <Skeleton className="h-2.5 w-20" rounded="md" />
        <Skeleton className="h-2.5 w-12" rounded="md" />
      </div>
      <div className="mt-2.5 flex gap-1.5">
        <Skeleton className="h-8 min-w-0 flex-1" rounded="lg" />
        <Skeleton className="h-8 w-8 shrink-0" rounded="lg" />
      </div>
    </div>
  );
}

function TemplateTableSkeleton({ rows = 6 }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-[#e9edef] bg-white"
      aria-hidden
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed border-collapse">
          <colgroup>
            <col className="w-[36%]" />
            <col className="w-[14%]" />
            <col className="w-[18%]" />
            <col className="w-[10%]" />
            <col className="w-[22%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-[#f0f2f5] bg-[#fafbfc]">
              {['Name', 'Status', 'Category', 'Lang', 'Actions'].map((label) => (
                <th key={label} className="px-3 py-2.5">
                  <Skeleton className="h-2.5 w-12" rounded="sm" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f2f5]">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i}>
                <td className="px-3 py-2.5">
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-[70%]" rounded="md" />
                    <Skeleton className="h-2 w-full max-w-[200px]" rounded="md" />
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <Skeleton className="h-5 w-14" rounded="full" />
                </td>
                <td className="px-3 py-2.5">
                  <Skeleton className="h-2.5 w-16" rounded="md" />
                </td>
                <td className="px-3 py-2.5">
                  <Skeleton className="h-2.5 w-10" rounded="md" />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex justify-end gap-1">
                    <Skeleton className="h-7 w-14" rounded="lg" />
                    <Skeleton className="h-7 w-7" rounded="lg" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatsRowSkeleton() {
  return (
    <section
      className="overflow-hidden rounded-xl border border-[#e9edef] bg-white"
      aria-hidden
    >
      <div className="grid grid-cols-1 divide-y divide-[#f0f2f5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-w-0 items-center gap-2 px-2.5 py-2">
            <Skeleton className="h-8 w-8 shrink-0" rounded="lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-10" rounded="md" />
              <Skeleton className="h-2.5 w-24" rounded="md" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Template list page loading — global shimmer skeletons matching list layout.
 * @param {{ viewMode?: 'grid' | 'table', cardCount?: number }} props
 */
export default function TemplateListSkeleton({ viewMode = 'grid', cardCount = 6 }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-busy="true" aria-live="polite">
      <StatsRowSkeleton />

      {viewMode === 'table' ? (
        <TemplateTableSkeleton rows={cardCount} />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: cardCount }).map((_, i) => (
            <TemplateCardSkeleton key={i} />
          ))}
        </div>
      )}

      <span className="sr-only">Loading templates…</span>
    </div>
  );
}
