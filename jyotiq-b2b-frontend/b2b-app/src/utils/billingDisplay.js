/** Display helpers for billing / entitlements UI */

const ACCESS_TYPE_ORDER = ['PRODUCT', 'MODULE', 'FEATURE', 'ENTITY'];

const ACCESS_TYPE_LABELS = {
  PRODUCT: 'Integrations',
  MODULE: 'Modules',
  FEATURE: 'Features',
  ENTITY: 'Usage & limits',
};

/** Friendly names for common entitlement codes (fallback: formatAccessCodeLabel). */
const ACCESS_CODE_LABELS = {
  BOOKINGS_MANAGEMENT: 'Bookings',
  BOOKINGS: 'Bookings',
  CATALOGUE: 'Catalogue',
  CATALOG: 'Catalogue',
  CAMPAIGNS: 'Campaigns',
  CAMPAIGN: 'Campaigns',
  WHATSAPP: 'WhatsApp',
  WHATSAPP_MESSAGING: 'WhatsApp messaging',
  SMS: 'SMS messaging',
  MESSAGE: 'SMS messages',
  EMAIL: 'Email',
  EMAIL_MARKETING: 'Email marketing',
  SMS_MARKETING: 'SMS marketing',
  USERS: 'Team members',
  USER: 'Team members',
  STORAGE: 'Storage',
  ANALYTICS: 'Analytics',
  CHATBOT: 'Chatbot',
  META: 'Meta (Facebook & Instagram)',
  FACEBOOK: 'Facebook',
  INSTAGRAM: 'Instagram',
  PAYMENTS: 'Payments',
  INVOICING: 'Invoicing',
  CRM: 'CRM',
  LEADS: 'Leads',
};

/** Short plain-language hints shown under each item name. */
const ACCESS_CODE_DESCRIPTIONS = {
  BOOKINGS_MANAGEMENT: 'Schedule and manage customer appointments.',
  BOOKINGS: 'Schedule and manage customer appointments.',
  CATALOGUE: 'Publish and manage your service or product catalogue.',
  CAMPAIGNS: 'Run marketing campaigns across channels.',
  WHATSAPP: 'Send and receive WhatsApp business messages.',
  WHATSAPP_MESSAGING: 'Send and receive WhatsApp business messages.',
  SMS: 'Send SMS notifications and campaigns.',
  MESSAGE: 'Send SMS notifications and campaigns.',
  EMAIL: 'Send email campaigns to your customers.',
  EMAIL_MARKETING: 'Design and send email marketing campaigns.',
  SMS_MARKETING: 'Send SMS notifications and campaigns.',
  USERS: 'Team member seats on your account.',
  USER: 'Team member seats on your account.',
  STORAGE: 'File and media storage allowance.',
  ANALYTICS: 'Reports and performance insights.',
  CHATBOT: 'Automated chat flows for your website.',
  META: 'Connect Facebook and Instagram business accounts.',
  CRM: 'Customer relationship management tools.',
  LEADS: 'Capture and track sales leads.',
};

const STATUS_VARIANT = {
  ACTIVE: 'success',
  TRIAL: 'info',
  PAST_DUE: 'warning',
  CANCELED: 'danger',
  CANCELLED: 'danger',
  EXPIRED: 'neutral',
  INACTIVE: 'neutral',
};

/**
 * @param {string} code e.g. BOOKINGS_MANAGEMENT
 */
export function formatAccessCodeLabel(code) {
  if (!code || typeof code !== 'string') return '—';
  const key = String(code).toUpperCase();
  if (ACCESS_CODE_LABELS[key]) return ACCESS_CODE_LABELS[key];
  return code
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Optional one-line description for an entitlement access code.
 * @param {string} code
 */
export function formatAccessCodeDescription(code) {
  if (!code) return null;
  return ACCESS_CODE_DESCRIPTIONS[String(code).toUpperCase()] ?? null;
}

/**
 * Human-readable limit/qty for entitlement rows.
 * @param {object} item
 * @param {(key: string, fallback: string) => string} [t]
 */
export function formatEntitlementLimitLabel(item, t = (_, fb) => fb) {
  const qty = item?.totalQty > 0 ? item.totalQty : item?.includedQty;
  if (qty == null || qty === 0) {
    return item?.isEnabled
      ? t('entitlementIncluded', 'Included')
      : t('entitlementNotIncluded', 'Not included');
  }
  if (qty < 0 || String(qty).toLowerCase() === 'unlimited') {
    return t('entitlementUnlimited', 'Unlimited');
  }
  return t('entitlementUpTo', 'Up to {qty}').replace('{qty}', String(qty));
}

/**
 * @param {string} cycle MONTHLY | YEARLY
 */
export function formatBillingCycle(cycle) {
  if (!cycle) return '—';
  const c = String(cycle).toUpperCase();
  if (c === 'MONTHLY') return 'Monthly';
  if (c === 'YEARLY') return 'Yearly';
  return c.charAt(0) + c.slice(1).toLowerCase();
}

/**
 * @param {string|number|null|undefined} amount
 * @param {string} [currencyCode]
 */
export function formatMoney(amount, currencyCode = 'INR') {
  if (amount == null || amount === '') return '—';
  const str = String(amount).trim();
  if (
    str === 'NaN' ||
    str === 'NaN%' ||
    str === 'Infinity' ||
    str === '-Infinity' ||
    str === 'Infinity%' ||
    str === '-Infinity%' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return '—';
  }
  const n = Number.parseFloat(str.replace(/%$/, ''));
  if (!Number.isFinite(n)) return '—';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `₹${Math.round(n).toLocaleString('en-IN')}`;
  }
}

/**
 * Safe percentage formatter for billing metrics (e.g. successRate).
 * Renders '—' for NaN, Infinity, -Infinity, 'NaN%', 'Infinity', null, undefined.
 */
export function formatBillingPercent(value, fallback = '—', digits = 1) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return fallback;
    return `${value.toFixed(digits)}%`;
  }
  const str = String(value).trim();
  if (
    str === 'NaN' ||
    str === 'NaN%' ||
    str === 'Infinity' ||
    str === '-Infinity' ||
    str === 'Infinity%' ||
    str === '-Infinity%' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return fallback;
  }
  const cleaned = str.replace(/%$/, '').trim();
  const n = Number.parseFloat(cleaned);
  if (!Number.isFinite(n)) return fallback;
  return `${n.toFixed(digits)}%`;
}

/**
 * Safe rate/average cost formatter for billing metrics (e.g. averageCost).
 * Renders '—' for NaN, Infinity, -Infinity, null, undefined.
 */
export function formatBillingAverageCost(value, currency = '₹', fallback = '—', digits = 2) {
  if (value == null || value === '') return fallback;
  const str = String(value).trim();
  if (
    str === 'NaN' ||
    str === 'Infinity' ||
    str === '-Infinity' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return fallback;
  }
  const n = Number.parseFloat(str);
  if (!Number.isFinite(n)) return fallback;
  return `${currency}${n.toFixed(digits)}`;
}

/**
 * @param {string|Date|null|undefined} iso
 */
export function formatBillingDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * @param {string} status
 */
export function subscriptionStatusVariant(status) {
  if (!status) return 'neutral';
  return STATUS_VARIANT[String(status).toUpperCase()] ?? 'neutral';
}

/**
 * @param {Array} entitlements
 * @returns {Record<string, Array>}
 */
export function groupEntitlementsByType(entitlements) {
  const groups = {};
  for (const ent of entitlements) {
    const type = ent?.accessType || 'OTHER';
    if (!groups[type]) groups[type] = [];
    groups[type].push(ent);
  }

  for (const key of Object.keys(groups)) {
    groups[key].sort((a, b) =>
      String(a.accessCode || '').localeCompare(String(b.accessCode || '')),
    );
  }

  return ACCESS_TYPE_ORDER.filter((t) => groups[t]?.length).map((type) => ({
    type,
    label: ACCESS_TYPE_LABELS[type] || type,
    items: groups[type],
  }));
}

/**
 * @param {Array} entitlements
 */
/**
 * Human-readable page subtitle (no raw subscription / plan IDs).
 * @param {object|null} subscription
 * @param {string} [activePlanName]
 */
export function formatBillingPageSubtitle(subscription, activePlanName) {
  if (!subscription) return null;

  const plan =
    activePlanName ||
    subscription.plan_name ||
    subscription.planName ||
    subscription.package_name ||
    null;
  const cycle = formatBillingCycle(subscription.billing_cycle);
  const renews = formatBillingDate(subscription.renews_at ?? subscription.ends_at);
  const status = subscription.status
    ? String(subscription.status).charAt(0) + String(subscription.status).slice(1).toLowerCase()
    : null;

  if (plan) {
    return `${plan} · ${cycle} billing · Renews ${renews}`;
  }
  if (status) {
    return `${status} subscription · ${cycle} · Renews ${renews}`;
  }
  return `${cycle} billing · Renews ${renews}`;
}

export function summarizeEntitlements(entitlements) {
  const list = Array.isArray(entitlements) ? entitlements : [];
  const enabled = list.filter((e) => e?.isEnabled);
  const addons = enabled.filter((e) =>
    Array.isArray(e.sources) && e.sources.some((s) => String(s).toUpperCase() === 'ADDON'),
  );

  return {
    total: list.length,
    enabled: enabled.length,
    integrations: enabled.filter((e) => e.accessType === 'PRODUCT').length,
    modules: enabled.filter((e) => e.accessType === 'MODULE').length,
    features: enabled.filter((e) => e.accessType === 'FEATURE').length,
    limits: enabled.filter((e) => e.accessType === 'ENTITY').length,
    addons: addons.length,
  };
}

const SERVICE_CODE_LABELS = {
  USERS: 'Team members',
  BOOKINGS: 'Bookings',
  CATALOG_BOOKINGS: 'Catalog bookings',
  CATALOG_SERVICES: 'Catalog services',
  POSTS: 'Posts',
  REVIEWS: 'Reviews',
  STORAGE: 'Storage',
  SMS: 'SMS messages',
  MESSAGE: 'SMS messages',
  WHATSAPP: 'WhatsApp messages',
  WHATSAPP_CAMPAIGNS: 'WhatsApp campaigns',
  WHATSAPP_CHATBOTS: 'WhatsApp chatbots',
  WHATSAPP_CONTACTS: 'WhatsApp contacts',
  WHATSAPP_MESSAGES: 'WhatsApp messages',
  WHATSAPP_TEMPLATES: 'WhatsApp templates',
};

const BILLING_ACTION_LABELS = {
  INCREMENT: 'Extra usage',
  DECREMENT: 'Adjustment',
  RESET: 'Cycle reset',
};

const BILLING_STATUS_VARIANT = {
  PENDING: 'warning',
  SETTLED: 'success',
  INVOICED: 'info',
  CANCELLED: 'neutral',
  CANCELED: 'neutral',
};

const BILLING_STATUS_LABELS = {
  PENDING: 'Awaiting invoice',
  SETTLED: 'Paid',
  INVOICED: 'Invoiced',
  CANCELLED: 'Cancelled',
  CANCELED: 'Cancelled',
};

/**
 * @param {string} code e.g. USERS
 */
export function formatServiceCodeLabel(code) {
  if (!code) return '—';
  const key = String(code).toUpperCase();
  if (SERVICE_CODE_LABELS[key]) return SERVICE_CODE_LABELS[key];
  return formatAccessCodeLabel(code);
}

/**
 * @param {string} action e.g. INCREMENT
 */
export function formatBillingActionLabel(action) {
  if (!action) return '—';
  const key = String(action).toUpperCase();
  return BILLING_ACTION_LABELS[key] || formatAccessCodeLabel(key);
}

/**
 * @param {string} status e.g. PENDING
 */
export function formatBillingStatusLabel(status) {
  if (!status) return '—';
  const key = String(status).toUpperCase();
  if (BILLING_STATUS_LABELS[key]) return BILLING_STATUS_LABELS[key];
  return key.charAt(0) + key.slice(1).toLowerCase();
}

/**
 * @param {string} status
 */
export function billingStatusVariant(status) {
  if (!status) return 'neutral';
  return BILLING_STATUS_VARIANT[String(status).toUpperCase()] ?? 'neutral';
}

/**
 * @param {object|null|undefined} raw
 * @returns {{ totalBillAmount: number, billItems: Array }}
 */
export function normalizeBillingDataResponse(raw) {
  const items = Array.isArray(raw?.bill_items) ? raw.bill_items : [];
  const rawTotal = raw?.totalBillAmount ?? raw?.totalCost ?? raw?.totalAmountSpent ?? 0;
  const numTotal = Number(rawTotal);
  return {
    totalBillAmount: Number.isFinite(numTotal) ? numTotal : 0,
    billItems: items.map((item) => ({
      id: item?.id ?? null,
      serviceCode: item?.service_code ?? '',
      serviceLabel: formatServiceCodeLabel(item?.service_code),
      quantity: Number.isFinite(Number(item?.quantity)) ? Number(item?.quantity) : 0,
      unitPrice: Number.isFinite(Number(item?.unit_price)) ? item.unit_price : null,
      totalCost: Number.isFinite(Number(item?.total_cost)) ? item.total_cost : null,
      tierLabel: item?.tier_label ?? null,
      action: item?.action ?? null,
      actionLabel: formatBillingActionLabel(item?.action),
      billingStatus: item?.billing_status ?? null,
      billingStatusLabel: formatBillingStatusLabel(item?.billing_status),
      billingCycleStart: item?.billing_cycle_start ?? null,
      billingCycleEnd: item?.billing_cycle_end ?? null,
      invoiceId: item?.invoice_id ?? null,
      settledAt: item?.settled_at ?? null,
      remarks: item?.remarks ?? null,
      createdAt: item?.created_at ?? null,
    })),
  };
}

export { ACCESS_TYPE_LABELS };
