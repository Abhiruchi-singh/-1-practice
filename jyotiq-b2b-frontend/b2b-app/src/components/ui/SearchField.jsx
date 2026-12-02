import React, { useState } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Unified search input used in page headers and inline panels.
 *
 * @param {boolean} [compact=false] — When true, applies header-toolbar width constraints.
 */
const SearchField = ({
  value = '',
  onChange,
  placeholder = 'Search…',
  className = '',
  compact = false,
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div
      className={[
        'relative flex h-[36px] min-w-0 items-center gap-2 rounded-full px-3 transition-all duration-200',
        compact
          ? 'w-full max-w-full flex-1 sm:max-w-none sm:flex-initial sm:w-[min(100%,280px)] md:w-[340px]'
          : 'w-full',
        isFocused
          ? 'bg-white shadow-[0_0_0_2px_#1d4ed8]'
          : 'bg-white/70 hover:bg-white shadow-[0_0_0_1px_rgba(30,64,175,0.2)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Search
        size={14}
        strokeWidth={2.3}
        className={`shrink-0 transition-colors duration-200 ${
          isFocused ? 'text-[#1d4ed8]' : 'text-[#667781]'
        }`}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[13px] leading-none text-[#111b21] outline-none placeholder:text-[#8696a0]"
      />
      {value && (
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onChange('');
          }}
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#8696a0] transition-colors hover:bg-[#54656f]"
          title="Clear"
          aria-label="Clear search"
        >
          <X size={9} strokeWidth={3} className="text-white" />
        </button>
      )}
    </div>
  );
};

export default SearchField;
