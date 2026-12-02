import React from 'react';
import {
  CreditCard,
  GitBranch,
  ListOrdered,
  Palette,
  PanelTop,
  Settings2,
} from 'lucide-react';
import { STEP_TYPE_LABELS } from './catalogDesignerDefaults';

const APPEARANCE_ITEMS = [
  { id: 'appearance:colors', labelKey: 'navColors', icon: Palette },
  { id: 'appearance:topbar', labelKey: 'navTopbar', icon: PanelTop },
  { id: 'appearance:stepper', labelKey: 'navStepper', icon: ListOrdered },
  { id: 'appearance:payment', labelKey: 'navPayment', icon: CreditCard },
];

export default function DesignerNavSidebar({
  navMode,
  onNavModeChange,
  activeSection,
  onSelectSection,
  flows,
  selectedFlowId,
  onSelectFlow,
  selectedFlow,
  tx,
}) {
  const steps = [...(selectedFlow?.steps || [])].sort(
    (a, b) => (a.step_order ?? 0) - (b.step_order ?? 0),
  );

  return (
    <aside className="cd-nav">
      <div className="cd-mode-switch">
        <button
          type="button"
          className={`cd-mode-btn ${navMode === 'appearance' ? 'is-active' : ''}`}
          onClick={() => onNavModeChange('appearance')}
        >
          {tx('sectionAppearance')}
        </button>
        <button
          type="button"
          className={`cd-mode-btn ${navMode === 'flow' ? 'is-active' : ''}`}
          onClick={() => onNavModeChange('flow')}
        >
          {tx('sectionBookingFlow')}
        </button>
      </div>

      <div className="cd-nav-scroll custom-scrollbar">
        {navMode === 'appearance' && (
          <div className="space-y-1">
            {APPEARANCE_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`cd-nav-item ${isActive ? 'is-active' : ''}`}
                >
                  <span className="cd-nav-item-icon">
                    <Icon size={16} />
                  </span>
                  <span>{tx(item.labelKey)}</span>
                </button>
              );
            })}
          </div>
        )}

        {navMode === 'flow' && (
          <div>
            <div className="cd-flow-select">
              <label className="cd-field-label" style={{ margin: '0 4px 6px', display: 'block' }}>
                {tx('flowSelect')}
              </label>
              <select value={selectedFlowId ?? ''} onChange={(e) => onSelectFlow(e.target.value)}>
                {flows.map((flow) => (
                  <option key={flow.id} value={flow.id}>
                    {flow.name}
                    {flow.is_default ? ` · ${tx('setAsDefault')}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onSelectSection('flow:overview')}
              className={`cd-nav-item ${activeSection === 'flow:overview' ? 'is-active' : ''}`}
            >
              <span className="cd-nav-item-icon">
                <Settings2 size={16} />
              </span>
              <span>{tx('navFlowSettings')}</span>
            </button>

            {steps.length > 0 && (
              <div className="cd-flow-timeline">
                {steps.map((step) => {
                  const order = step.step_order ?? 0;
                  const stepId = `flow:step:${order}`;
                  const typeLabel = STEP_TYPE_LABELS[step.step_type] || step.step_type;
                  return (
                    <button
                      key={step.id ?? order}
                      type="button"
                      onClick={() => onSelectSection(stepId)}
                      className={`cd-flow-step ${activeSection === stepId ? 'is-active' : ''}`}
                    >
                      <span className="cd-flow-step-num">{order}</span>
                      <div className="cd-flow-step-body">
                        <p className="cd-flow-step-label">{step.step_label || typeLabel}</p>
                        <p className="cd-flow-step-type">{typeLabel}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {!steps.length && (
              <p className="px-3 py-4 text-center typo-caption text-[var(--color-text-muted)]">{tx('noFlows')}</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
