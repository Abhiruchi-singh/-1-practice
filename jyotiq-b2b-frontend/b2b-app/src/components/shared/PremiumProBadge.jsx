import React from 'react';
import { Crown, Lock } from 'lucide-react';

/**
 * Pro feature indicator: crown when unlocked (no paywall), crown + lock when locked.
 */
const PremiumProBadge = ({
  unlocked = false,
  size = 'sm',
  className = '',
  showLabel = false,
  label = 'Pro',
}) => {
  const iconSize = size === 'lg' ? 14 : size === 'md' ? 12 : 10;
  const boxClass =
    size === 'lg'
      ? 'w-5 h-5'
      : size === 'md'
        ? 'w-4 h-4'
        : 'w-3.5 h-3.5';

  return (
    <span
      className={`inline-flex items-center gap-1 shrink-0 ${className}`}
      title={unlocked ? 'Pro feature — unlocked' : 'Pro feature — upgrade to unlock'}
    >
      <span className="relative inline-flex">
        <span
          className={`${boxClass} rounded-full flex items-center justify-center ${
            unlocked
              ? 'bg-gradient-to-br from-amber-400 to-amber-500 shadow-sm'
              : 'bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] border border-[#93c5fd]/80'
          }`}
        >
          <Crown
            size={iconSize}
            className={unlocked ? 'text-amber-900' : 'text-[#1d4ed8]'}
            strokeWidth={2.5}
          />
        </span>
        {!unlocked && (
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-white border border-[#93c5fd] flex items-center justify-center shadow-sm">
            <Lock size={7} className="text-[#64748b]" strokeWidth={3} />
          </span>
        )}
      </span>
      {showLabel && (
        <span
          className={`text-[8px] font-bold uppercase tracking-wider ${
            unlocked ? 'text-amber-600' : 'text-[#1e40af]'
          }`}
        >
          {label}
        </span>
      )}
    </span>
  );
};

export default PremiumProBadge;
