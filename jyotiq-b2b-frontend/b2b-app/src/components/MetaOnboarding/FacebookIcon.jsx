import React from 'react';

/** Facebook “f” logo — use colored for Meta brand contexts; default brand uses app primary blue */
function FacebookIcon({ size = 20, className = '', colored = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect width="24" height="24" rx="6" fill={colored ? '#1877F2' : 'currentColor'} />
      <path
        d="M13.5 7.5H15.5V5H13.5C11.57 5 10 6.57 10 8.5V10H8V12.5H10V19H12.5V12.5H14.7L15.1 10H12.5V8.75C12.5 8.06 12.94 7.5 13.5 7.5Z"
        fill="#ffffff"
      />
    </svg>
  );
}

export default FacebookIcon;
