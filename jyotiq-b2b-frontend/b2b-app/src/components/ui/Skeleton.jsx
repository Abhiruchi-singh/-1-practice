import React from 'react';

const roundClass = {
  none: 'rounded-none',
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  xl: 'rounded-2xl',
  full: 'rounded-full',
};

function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}

/**
 * Base skeleton block with global shimmer (see `.jq-skeleton-shimmer` in index.css).
 * Compose into page-specific layouts; prefer rounded + explicit h/w or min-h.
 */
export function Skeleton({
  className = '',
  rounded = 'md',
  as: Tag = 'div',
  style,
  ...rest
}) {
  return (
    <Tag
      className={cn('jq-skeleton-shimmer block', roundClass[rounded] ?? roundClass.md, className)}
      style={style}
      {...rest}
    />
  );
}

export function SkeletonCircle({ className = '', size = 40, ...rest }) {
  const dim = typeof size === 'number' ? `${size}px` : size;
  return (
    <Skeleton
      className={cn('shrink-0', className)}
      rounded="full"
      style={{ width: dim, height: dim, minWidth: dim, minHeight: dim }}
      {...rest}
    />
  );
}

/** One or more text lines with varied widths (mirrors title + meta). */
export function SkeletonText({ lines = 1, className = '', gapClassName = 'gap-2' }) {
  const widths = ['w-[92%]', 'w-[72%]', 'w-[56%]', 'w-[80%]'];
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col', gapClassName, className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3', widths[i % widths.length])} rounded="md" />
      ))}
    </div>
  );
}
