import React from 'react';

/** Consistent page layout for all analytics tabs. */
export default function AnalyticsPageShell({ children }) {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-6">{children}</div>
  );
}
