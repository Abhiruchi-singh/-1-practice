import React from 'react';
import { STEP_TYPE_LABELS } from './catalogDesignerDefaults';
import { ColorField, PaletteStrip, TextAreaField, TextField, ToggleField } from './designerFields';

const SECTION_META = {
  'appearance:colors': { titleKey: 'editorColorsTitle', descKey: 'editorColorsDesc' },
  'appearance:topbar': { titleKey: 'editorTopbarTitle', descKey: 'editorTopbarDesc' },
  'appearance:stepper': { titleKey: 'editorStepperTitle', descKey: 'editorStepperDesc' },
  'appearance:payment': { titleKey: 'editorPaymentTitle', descKey: 'editorPaymentDesc' },
  'flow:overview': { titleKey: 'editorFlowTitle', descKey: 'editorFlowDesc' },
};

export default function DesignerEditorPanel({
  activeSection,
  config,
  onConfigChange,
  selectedFlow,
  onFlowChange,
  onStepLabelChange,
  tx,
}) {
  const set = (key, value) => onConfigChange({ ...config, [key]: value });

  const meta = SECTION_META[activeSection];
  const isStep = activeSection?.startsWith('flow:step:');

  let title = meta ? tx(meta.titleKey) : tx('editorStepTitle', 'Step settings');
  let description = meta ? tx(meta.descKey) : tx('editorStepDesc');

  if (isStep && selectedFlow) {
    const order = Number(activeSection.split(':')[2]);
    title = tx('editorStepTitle', 'Step settings').replace('{n}', String(order));
  }

  const renderFields = () => {
    if (activeSection === 'appearance:colors') {
      return (
        <>
          <PaletteStrip config={config} />
          <ColorField label={tx('primaryColor')} hint={tx('primaryColorHint')} value={config.primary_color} onChange={(v) => set('primary_color', v)} />
          <ColorField label={tx('secondaryColor')} hint={tx('secondaryColorHint')} value={config.secondary_color} onChange={(v) => set('secondary_color', v)} />
          <ColorField label={tx('backgroundColor')} value={config.background_color} onChange={(v) => set('background_color', v)} />
          <ColorField label={tx('cardBgColor')} value={config.card_bg_color} onChange={(v) => set('card_bg_color', v)} />
          <TextField label={tx('bodyFont')} value={config.body_font_family} onChange={(v) => set('body_font_family', v)} />
          <div className="grid grid-cols-2 gap-2">
            <TextField label={tx('borderRadius')} value={config.border_radius} onChange={(v) => set('border_radius', v)} />
            <TextField label={tx('buttonRadius')} value={config.button_border_radius} onChange={(v) => set('button_border_radius', v)} />
          </div>
        </>
      );
    }

    if (activeSection === 'appearance:topbar') {
      return (
        <>
          <div className="grid grid-cols-2 gap-2">
            <ColorField label={tx('topbarBg')} value={config.topbar_bg_color} onChange={(v) => set('topbar_bg_color', v)} />
            <ColorField label={tx('topbarText')} value={config.topbar_text_color} onChange={(v) => set('topbar_text_color', v)} />
          </div>
          <ToggleField label={tx('showLogo')} checked={Boolean(config.topbar_show_logo)} onChange={(v) => set('topbar_show_logo', v)} />
          <ToggleField label={tx('showBrandName')} checked={Boolean(config.topbar_show_name)} onChange={(v) => set('topbar_show_name', v)} />
          <TextField label={tx('logoUrl')} value={config.topbar_logo_url} onChange={(v) => set('topbar_logo_url', v)} />
          <TextField label={tx('brandName')} value={config.topbar_brand_name} onChange={(v) => set('topbar_brand_name', v)} />
          <div className="grid grid-cols-2 gap-2">
            <TextField label={tx('topbarFont')} value={config.topbar_font_family} onChange={(v) => set('topbar_font_family', v)} />
            <TextField label={tx('topbarFontSize')} value={config.topbar_font_size} onChange={(v) => set('topbar_font_size', v)} />
          </div>
        </>
      );
    }

    if (activeSection === 'appearance:stepper') {
      return (
        <>
          <ToggleField label={tx('showStepper')} hint={tx('showStepperHint')} checked={Boolean(config.show_stepper)} onChange={(v) => set('show_stepper', v)} />
          <TextField label={tx('stepperStyle')} value={config.stepper_style} onChange={(v) => set('stepper_style', v)} />
          <ColorField label={tx('stepperActive')} value={config.stepper_active_color} onChange={(v) => set('stepper_active_color', v)} />
          <ColorField label={tx('stepperDone')} value={config.stepper_done_color} onChange={(v) => set('stepper_done_color', v)} />
          <ColorField label={tx('stepperInactive')} value={config.stepper_inactive_color} onChange={(v) => set('stepper_inactive_color', v)} />
        </>
      );
    }

    if (activeSection === 'appearance:payment') {
      return (
        <>
          <TextField label={tx('payButtonText')} value={config.pay_button_text} onChange={(v) => set('pay_button_text', v)} />
          <ColorField label={tx('payButtonColor')} value={config.pay_button_color} onChange={(v) => set('pay_button_color', v)} />
          <ToggleField label={tx('showOrderSummary')} checked={Boolean(config.show_order_summary)} onChange={(v) => set('show_order_summary', v)} />
          <TextAreaField label={tx('paymentNote')} value={config.payment_note} onChange={(v) => set('payment_note', v)} />
        </>
      );
    }

    if (activeSection === 'flow:overview' && selectedFlow) {
      return (
        <>
          <TextField label={tx('flowName')} value={selectedFlow.name || ''} onChange={(v) => onFlowChange({ ...selectedFlow, name: v })} />
          <TextAreaField label={tx('flowDescription')} value={selectedFlow.description || ''} onChange={(v) => onFlowChange({ ...selectedFlow, description: v })} />
          <div className="cd-field">
            <p className="typo-body-sm text-[var(--color-text-tertiary)]">{tx('flowOverviewHint')}</p>
          </div>
        </>
      );
    }

    if (isStep && selectedFlow) {
      const order = Number(activeSection.split(':')[2]);
      const step = (selectedFlow.steps || []).find((s) => (s.step_order ?? 0) === order);
      if (!step) return null;
      const typeLabel = STEP_TYPE_LABELS[step.step_type] || step.step_type;

      return (
        <>
          <div className="cd-field">
            <span className="cd-field-label">{tx('stepType')}</span>
            <p className="typo-h4 text-[var(--color-brand-dark)]">{typeLabel}</p>
          </div>
          <TextField label={tx('stepLabel')} hint={tx('stepLabelHint')} value={step.step_label || ''} onChange={(v) => onStepLabelChange(order, v)} />
          {step.step_type === 'service_selection' && (
            <ToggleField
              label={tx('showServiceImage')}
              checked={step.display_config?.show_image !== false}
              onChange={(checked) => {
                const steps = (selectedFlow.steps || []).map((s) =>
                  (s.step_order ?? 0) === order
                    ? { ...s, display_config: { ...s.display_config, show_image: checked } }
                    : s,
                );
                onFlowChange({ ...selectedFlow, steps });
              }}
            />
          )}
          {step.step_type === 'package_selection' && (
            <ToggleField
              label={tx('showOriginalPrice')}
              checked={step.display_config?.show_original_price !== false}
              onChange={(checked) => {
                const steps = (selectedFlow.steps || []).map((s) =>
                  (s.step_order ?? 0) === order
                    ? { ...s, display_config: { ...s.display_config, show_original_price: checked } }
                    : s,
                );
                onFlowChange({ ...selectedFlow, steps });
              }}
            />
          )}
        </>
      );
    }

    return (
      <div className="cd-field">
        <p className="typo-body-sm text-[var(--color-text-muted)]">{tx('selectSectionHint')}</p>
      </div>
    );
  };

  return (
    <aside className="cd-props">
      <div className="cd-props-header">
        <h2 className="cd-props-title">{title}</h2>
        <p className="cd-props-desc">{description}</p>
      </div>
      <div className="cd-props-body custom-scrollbar">{renderFields()}</div>
    </aside>
  );
}
