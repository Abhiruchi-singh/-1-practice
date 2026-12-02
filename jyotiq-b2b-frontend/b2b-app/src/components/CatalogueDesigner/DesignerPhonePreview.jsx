import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, CreditCard, ImageIcon } from 'lucide-react';
import { normalizeBool } from './catalogDesignerDefaults';

function TopbarPreview({ config, show }) {
  if (!show) return null;

  const showLogo = normalizeBool(config?.topbar_show_logo) && config?.topbar_logo_url;
  const showName = normalizeBool(config?.topbar_show_name);
  if (!showLogo && !showName) return null;

  return (
    <div
      className="flex items-center gap-2.5 px-5 py-3.5"
      style={{
        backgroundColor: config?.topbar_bg_color || '#1a1a2e',
        color: config?.topbar_text_color || '#ffffff',
        fontSize: config?.topbar_font_size || '14px',
        fontFamily: config?.topbar_font_family || 'var(--font-primary)',
      }}
    >
      {showLogo && <img src={config.topbar_logo_url} alt="" className="h-8 w-8 rounded-lg object-contain" />}
      {showName && <span className="truncate font-extrabold tracking-tight">{config?.topbar_brand_name || 'Your brand'}</span>}
    </div>
  );
}

function Stepper({ steps, currentOrder, config, onStepClick }) {
  if (!normalizeBool(config?.show_stepper) || !steps?.length) return null;

  const activeColor = config.stepper_active_color || '#1d4ed8';
  const doneColor = config.stepper_done_color || '#1e40af';
  const inactiveColor = config.stepper_inactive_color || '#e9edef';

  return (
    <div className="flex items-center justify-center gap-1.5 border-b border-[var(--color-border-light)] px-5 py-3.5">
      {steps.map((step, index) => {
        const order = step.step_order ?? index + 1;
        const isActive = order === currentOrder;
        const isDone = order < currentOrder;
        const color = isActive ? activeColor : isDone ? doneColor : inactiveColor;
        const textColor = isActive || isDone ? '#fff' : 'var(--color-text-muted)';

        return (
          <React.Fragment key={step.id ?? order}>
            <button
              type="button"
              onClick={() => onStepClick?.(order)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-extrabold transition-transform hover:scale-105"
              style={{ backgroundColor: color, color: textColor }}
              title={step.step_label}
            >
              {order}
            </button>
            {index < steps.length - 1 && (
              <div className="h-0.5 w-5 rounded-full" style={{ backgroundColor: isDone ? doneColor : inactiveColor }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function MockStepContent({ step, config, tx }) {
  const type = step?.step_type;
  const primary = config?.primary_color || '#1d4ed8';
  const cardBg = config?.card_bg_color || '#ffffff';
  const radius = config?.border_radius || '12px';

  if (type === 'payment') {
    return (
      <div className="flex flex-1 flex-col gap-4 p-5">
        <h3 className="typo-h3" style={{ color: config?.secondary_color || 'var(--color-text-primary)' }}>
          {step?.step_label || tx('mockPaymentTitle')}
        </h3>
        {normalizeBool(config?.show_order_summary) && (
          <div className="border border-[var(--color-border-light)] p-4 typo-body-sm" style={{ backgroundColor: cardBg, borderRadius: radius }}>
            <p className="mb-2 font-bold text-[var(--color-text-tertiary)]">{tx('mockOrderSummary')}</p>
            <div className="flex justify-between font-extrabold text-[var(--color-text-primary)]">
              <span>{tx('mockTotal')}</span>
              <span>₹999</span>
            </div>
          </div>
        )}
        {config?.payment_note && <p className="typo-caption text-[var(--color-text-muted)]">{config.payment_note}</p>}
        <button
          type="button"
          className="mt-auto w-full py-3 text-[13px] font-extrabold text-white"
          style={{ backgroundColor: config?.pay_button_color || primary, borderRadius: config?.button_border_radius || '8px' }}
        >
          {config?.pay_button_text || 'Pay Now'}
        </button>
      </div>
    );
  }

  if (type === 'package_selection') {
    return (
      <div className="flex flex-1 flex-col gap-4 p-5">
        <h3 className="typo-h3" style={{ color: config?.secondary_color || 'var(--color-text-primary)' }}>
          {step?.step_label || tx('mockPackageTitle')}
        </h3>
        <div
          className="flex items-center justify-between border border-[var(--color-border-light)] p-4"
          style={{ backgroundColor: cardBg, borderRadius: radius }}
        >
          <div>
            <p className="typo-h4 text-[var(--color-text-primary)]">{tx('mockPackageItem')}</p>
            <p className="typo-body-sm font-bold text-[var(--color-text-muted)]">₹999</p>
          </div>
          <div className="h-5 w-5 rounded-full border-2" style={{ borderColor: primary }} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-5">
      <h3 className="typo-h3" style={{ color: config?.secondary_color || 'var(--color-text-primary)' }}>
        {step?.step_label || tx('mockServiceTitle')}
      </h3>
      <div
        className="flex items-center gap-3 border border-[var(--color-border-light)] p-4"
        style={{ backgroundColor: cardBg, borderRadius: radius }}
      >
        {step?.display_config?.show_image !== false && (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand-dark)]">
            <ImageIcon size={22} />
          </div>
        )}
        <div className="flex-1">
          <p className="typo-h4">{tx('mockServiceItem')}</p>
          <p className="typo-body-sm font-bold text-[var(--color-text-muted)]">From ₹499</p>
        </div>
        <div className="h-5 w-5 rounded-full border-2" style={{ borderColor: primary }} />
      </div>
    </div>
  );
}

export default function DesignerPhonePreview({
  config,
  flow,
  previewStepOrder,
  onPreviewStepChange,
  activeSection,
  breadcrumb,
  tx,
}) {
  const steps = useMemo(
    () => [...(flow?.steps || [])].sort((a, b) => (a.step_order ?? 0) - (b.step_order ?? 0)),
    [flow?.steps],
  );

  const currentStep = steps.find((s) => (s.step_order ?? 0) === previewStepOrder) || steps[0];
  const totalSteps = steps.length || 1;
  const currentOrder = currentStep?.step_order ?? previewStepOrder ?? 1;
  const canPrev = currentOrder > 1;
  const canNext = currentOrder < totalSteps;
  const showTopbar = activeSection === 'appearance:topbar';
  const previewRadius = config?.border_radius || '16px';

  return (
    <main className="cd-canvas">
      <div className="cd-canvas-toolbar">
        <div className="cd-breadcrumb">
          <span>{tx('previewTitle')}</span>
          <span aria-hidden>›</span>
          <strong>{breadcrumb}</strong>
        </div>
        <span className="typo-caption font-bold text-[var(--color-text-muted)]">
          {tx('stepOf', 'Step {current} of {total}')
            .replace('{current}', String(currentOrder))
            .replace('{total}', String(totalSteps))}
        </span>
      </div>

      <div className="cd-canvas-stage custom-scrollbar">
        <div className="cd-preview-card" style={{ borderRadius: previewRadius }}>
          <div className="cd-preview-hero" />
          <TopbarPreview config={config} show={showTopbar} />
          <Stepper steps={steps} currentOrder={currentOrder} config={config} onStepClick={onPreviewStepChange} />
          <div className="flex min-h-[320px] flex-col" style={{ backgroundColor: config?.background_color || 'var(--color-app-bg)', fontFamily: config?.body_font_family || 'var(--font-primary)' }}>
            <MockStepContent step={currentStep} config={config} tx={tx} />
          </div>
          {currentStep?.step_type === 'payment' && (
            <div className="flex items-center justify-center gap-1.5 border-t border-[var(--color-border-light)] py-3 typo-caption font-bold text-[var(--color-text-muted)]">
              <CreditCard size={13} />
              {tx('securePayment')}
            </div>
          )}
        </div>

        {steps.length > 0 && (
          <div className="cd-preview-footer">
            <nav className="cd-preview-pill" aria-label={tx('flowSteps')}>
              <button type="button" className="cd-preview-pill-btn" disabled={!canPrev} onClick={() => onPreviewStepChange(currentOrder - 1)}>
                <ChevronLeft size={14} className="inline" />
              </button>
              <span className="cd-preview-pill-divider" />
              {steps.map((step) => {
                const order = step.step_order ?? 0;
                return (
                  <button
                    key={step.id ?? order}
                    type="button"
                    onClick={() => onPreviewStepChange(order)}
                    className={`cd-preview-pill-btn ${order === currentOrder ? 'is-active' : ''}`}
                  >
                    {step.step_label || `Step ${order}`}
                  </button>
                );
              })}
              <span className="cd-preview-pill-divider" />
              <button type="button" className="cd-preview-pill-btn" disabled={!canNext} onClick={() => onPreviewStepChange(currentOrder + 1)}>
                <ChevronRight size={14} className="inline" />
              </button>
            </nav>
          </div>
        )}
      </div>
    </main>
  );
}
