import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Centralized Button — four visual variants, two sizes.
 *
 * Usage Guidelines:
 * - primary: Use for the main CTA on a page (e.g., Save, Submit). Filled background.
 * - secondary: Use for alternative actions (e.g., Cancel, Back). Outline or light background.
 * - ghost: Use for tertiary actions or actions within toolbars. No background until hover.
 * - danger: Use for destructive actions (e.g., Delete, Remove) in menus or modals.
 * - icon: Use for pure icon buttons (circular).
 *
 * size: 'sm' | 'md' | 'lg' | 'icon'
 * loading: shows spinner and disables
 */
const BASE = 'inline-flex items-center justify-center gap-1.5 font-semibold transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed select-none shrink-0';

const VARIANTS = {
  primary:
    'rounded-lg bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white shadow-sm',
  secondary:
    'rounded-lg bg-[#f0f2f5] hover:bg-[#e9edef] active:bg-[#dfe5e7] text-[#111b21] border border-[#e9edef]',
  ghost:
    'rounded-lg bg-transparent hover:bg-[#dbeafe] active:bg-[#bfdbfe] text-[#1e40af]',
  danger:
    'rounded-lg bg-[#fdecea] hover:bg-red-100 active:bg-red-200 text-[#e53935] border border-[#f9dddb]',
  icon:
    'rounded-full bg-transparent hover:bg-[#dbeafe] active:bg-[#bfdbfe] text-[#54656f] hover:text-[#1e40af]',
};

const SIZES = {
  sm: 'h-8 px-3 text-[11px]',
  md: 'h-9 px-4 text-[12px]',
  lg: 'h-10 px-5 text-[13px]',
  icon: 'w-9 h-9 p-0',
};

const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  children,
  className = '',
  ...props
}) => {
  const isIcon = variant === 'icon';
  const sz = isIcon ? 'icon' : size;

  return (
    <button
      disabled={disabled || loading}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[sz]} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 size={14} className="animate-spin shrink-0" />
          {!isIcon && children}
        </>
      ) : children}
    </button>
  );
};

export default Button;
