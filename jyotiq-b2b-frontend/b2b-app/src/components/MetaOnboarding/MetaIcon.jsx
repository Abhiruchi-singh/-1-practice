import React from 'react';

/** Meta (Facebook) brand icon for nav and page headers */
function MetaIcon({ size = 17, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M12 2.04c-3.2 0-5.96 1.64-7.58 4.12C2.8 8.64 2 11.24 2 14c0 2.76.8 5.36 2.42 7.84C6.04 24.32 8.8 26 12 26s5.96-1.68 7.58-4.16C21.2 19.36 22 16.76 22 14c0-2.76-.8-5.36-2.42-7.84C17.96 3.68 15.2 2.04 12 2.04zm-2.9 16.8c-1.44 0-2.62-1.18-2.62-2.62 0-1.44 1.18-2.62 2.62-2.62 1.02 0 1.9.58 2.32 1.44.42-.86 1.3-1.44 2.32-1.44 1.44 0 2.62 1.18 2.62 2.62 0 1.44-1.18 2.62-2.62 2.62-1.02 0-1.9-.58-2.32-1.44-.42.86-1.3 1.44-2.32 1.44z" />
    </svg>
  );
}

export default MetaIcon;
