import React from 'react';
import { Search } from 'lucide-react';

export default function AnalyticsSearchInput({ value, onChange, placeholder, className = '' }) {
  return (
    <div className={`relative ${className}`.trim()}>
      <Search
        size={15}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="h-10 w-full min-w-[220px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-700 shadow-sm placeholder:text-slate-400 focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100"
      />
    </div>
  );
}
