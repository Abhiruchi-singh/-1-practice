/** Default theme used when bootstrapping a new catalog config. */
export const DEFAULT_THEME_CONFIG = {
  name: 'My Catalog Theme',
  topbar_bg_color: '#1a1a2e',
  topbar_text_color: '#ffffff',
  topbar_show_logo: true,
  topbar_show_name: true,
  topbar_logo_url: '',
  topbar_brand_name: '',
  topbar_font_family: 'Inter',
  topbar_font_size: '16px',
  primary_color: '#e94560',
  secondary_color: '#0f3460',
  background_color: '#f5f5f5',
  card_bg_color: '#ffffff',
  body_font_family: 'Inter',
  border_radius: '8px',
  button_border_radius: '4px',
  stepper_style: 'numbered',
  stepper_active_color: '#e94560',
  stepper_done_color: '#4caf50',
  stepper_inactive_color: '#cccccc',
  show_stepper: true,
  pay_button_text: 'Pay Now',
  pay_button_color: '#e94560',
  show_order_summary: true,
  payment_note: 'Payments are 100% secure.',
};

/** Default booking flow created alongside a new config. */
export const DEFAULT_FLOW = {
  name: 'Standard Booking Flow',
  description: 'Service → Package → Payment',
  is_default: true,
  steps: [
    {
      step_order: 1,
      step_type: 'service_selection',
      step_label: 'Service',
      display_config: { layout: 'list', show_image: true },
      capture_fields: ['service_id', 'service_name'],
      url_params_to_next: ['service_id'],
    },
    {
      step_order: 2,
      step_type: 'package_selection',
      step_label: 'Package',
      display_config: { layout: 'list', show_original_price: true },
      capture_fields: ['package_id', 'package_name', 'amount'],
      url_params_to_next: ['service_id', 'package_id', 'amount'],
      summary_fields: ['service_name', 'package_name'],
    },
    {
      step_order: 3,
      step_type: 'payment',
      step_label: 'Payment',
      display_config: { show_card_icon: true },
      capture_fields: [],
      url_params_to_next: [],
    },
  ],
};

export const STEP_TYPE_LABELS = {
  service_selection: 'Service selection',
  package_selection: 'Package selection',
  schedule_selection: 'Schedule',
  details_form: 'Details',
  payment: 'Payment',
};

export function normalizeBool(value) {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  return Boolean(value);
}

export function pickDefaultFlow(flows) {
  if (!Array.isArray(flows) || !flows.length) return null;
  return flows.find((f) => normalizeBool(f.is_default)) || flows[0];
}

/** Strip server fields; keep only writable theme keys for PUT. */
export function toThemePayload(config) {
  if (!config) return {};
  const keys = Object.keys(DEFAULT_THEME_CONFIG);
  const out = { name: config.name ?? DEFAULT_THEME_CONFIG.name };
  for (const key of keys) {
    if (key === 'name') continue;
    if (config[key] !== undefined) {
      out[key] = config[key];
    }
  }
  return out;
}

/** Prepare flow body for POST/PUT. */
export function toFlowPayload(flow) {
  return {
    name: flow.name,
    description: flow.description ?? '',
    is_default: normalizeBool(flow.is_default),
    steps: (flow.steps || []).map((step, index) => ({
      step_order: step.step_order ?? index + 1,
      step_type: step.step_type,
      step_label: step.step_label,
      is_optional: normalizeBool(step.is_optional) ? 1 : 0,
      display_config: step.display_config ?? {},
      capture_fields: step.capture_fields ?? [],
      url_params_to_next: step.url_params_to_next ?? [],
      summary_fields: step.summary_fields ?? [],
      show_summary_card: normalizeBool(step.show_summary_card) ? 1 : 0,
    })),
  };
}
