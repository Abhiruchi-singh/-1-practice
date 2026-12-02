import React from 'react';

/**
 * Centralized Card surface.
 *
 * variant: 'default' | 'hover' | 'flat'
 * padding: 'none' | 'sm' | 'md' | 'lg'
 */

const VARIANTS = {
  default: 'bg-white rounded-2xl border border-[#e9edef]',
  hover:
    'bg-white rounded-2xl border border-[#e9edef] hover:shadow-[0_4px_16px_rgba(29,78,216,0.12)] hover:border-[#93c5fd] transition-all duration-200',
  flat: 'bg-[#f7f8fa] rounded-2xl border border-[#e9edef]',
};

const PADDING = {
  none: '',
  sm:   'p-3',
  md:   'p-4',
  lg:   'p-5 sm:p-6',
};

const Card = ({
  variant = 'default',
  padding = 'md',
  className = '',
  children,
  ...props
}) => (
  <div className={`${VARIANTS[variant]} ${PADDING[padding]} ${className}`} {...props}>
    {children}
  </div>
);

export default Card;
