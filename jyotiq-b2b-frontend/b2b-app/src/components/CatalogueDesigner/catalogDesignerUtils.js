const BREADCRUMB_KEYS = {
  'appearance:colors': 'navColors',
  'appearance:topbar': 'navTopbar',
  'appearance:stepper': 'navStepper',
  'appearance:payment': 'navPayment',
  'flow:overview': 'navFlowSettings',
};

export function getBreadcrumbLabel(activeSection, selectedFlow, tx) {
  if (activeSection?.startsWith('flow:step:') && selectedFlow) {
    const order = Number(activeSection.split(':')[2]);
    const step = (selectedFlow.steps || []).find((s) => (s.step_order ?? 0) === order);
    return step?.step_label || tx('editorStepTitle', 'Step').replace('{n}', String(order));
  }

  const key = BREADCRUMB_KEYS[activeSection];
  if (key) return tx(key);

  return tx('sectionAppearance');
}

export function sectionToNavMode(section) {
  return section?.startsWith('flow') ? 'flow' : 'appearance';
}

export function defaultSectionForMode(mode) {
  return mode === 'flow' ? 'flow:overview' : 'appearance:colors';
}
