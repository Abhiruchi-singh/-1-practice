import React from 'react';
import { Loader2 } from 'lucide-react';

/** Centralized loading spinner. */
const Spinner = ({ size = 24, className = '' }) => (
  <Loader2 size={size} className={`animate-spin text-[#1d4ed8] ${className}`} />
);

export const SpinnerPage = ({ label = 'Loading…' }) => (
  <div className="flex flex-col items-center justify-center h-full py-32 gap-3">
    <Spinner size={28} />
    {label && <p className="text-[12px] font-medium text-[#667781]">{label}</p>}
  </div>
);

export default Spinner;
