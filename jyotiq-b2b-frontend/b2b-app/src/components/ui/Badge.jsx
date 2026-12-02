import React from 'react';

/**
 * Centralized status / label badge.
 *
 * variant: 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'violet' | 'sky'
 * size:    'sm' | 'md'
 * dot:     show a coloured dot prefix
 */

const VARIANTS = {
  success: 'bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]',
  info:    'bg-[#e8f4fb] text-[#1565c0] ring-1 ring-[#d7ecf7]',
  warning: 'bg-[#fef3c7] text-[#b45309] ring-1 ring-amber-200',
  danger:  'bg-[#fdecea] text-[#e53935] ring-1 ring-[#f9dddb]',
  neutral: 'bg-[#f0f2f5] text-[#667781] ring-1 ring-[#e9edef]',
  violet:  'bg-[#f3e8ff] text-[#7c3aed] ring-1 ring-[#e9d5ff]',
  sky:     'bg-[#e0f2fe] text-[#0369a1] ring-1 ring-sky-200',
  brand:   'bg-[#dbeafe] text-[#1d4ed8] ring-1 ring-[#93c5fd]',
};

const DOT_COLORS = {
  success: 'bg-[#1d4ed8]',
  info:    'bg-[#53bdeb]',
  warning: 'bg-[#f59e0b]',
  danger:  'bg-[#e53935]',
  neutral: 'bg-[#8696a0]',
  violet:  'bg-[#a855f7]',
  sky:     'bg-[#0ea5e9]',
  brand:   'bg-[#1d4ed8]',
};

const SIZES = {
  sm: 'px-2 py-0.5 text-[9px] font-bold rounded-full leading-none',
  md: 'px-2.5 py-1 text-[10px] font-semibold rounded-full leading-none',
};

const Badge = ({
  variant = 'neutral',
  size = 'md',
  dot = false,
  children,
  className = '',
  ...props
}) => (
  <span
    className={`inline-flex items-center gap-1 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    {...props}
  >
    {dot && (
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_COLORS[variant]}`} />
    )}
    {children}
  </span>
);

export default Badge;
