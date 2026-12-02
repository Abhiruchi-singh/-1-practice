import React from 'react';

/** Groups related charts with a clear section heading. */
export default function AnalyticsSection({ title, description, children }) {
  return (
    <section className="space-y-4">
      {(title || description) && (
        <div className="px-0.5">
          {title ? (
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-slate-500">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="mt-0.5 text-[12px] text-slate-400">{description}</p>
          ) : null}
        </div>
      )}
      {children}
    </section>
  );
}
