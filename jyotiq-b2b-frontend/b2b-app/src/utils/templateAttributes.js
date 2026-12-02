/**
 * Normalizes GET /v1.0/templateAttributes responses into a stable UI shape.
 */

const ATTR_KEY_RE = /^[a-z][a-z0-9_]*$/i;

function formatGroupLabel(groupKey) {
  const key = String(groupKey || 'general').trim();
  if (!key) return 'General';
  return key
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Meta-friendly example values for GET /v1.0/templateAttributes keys (lowercase attr_key).
 * Never use API description/label text here — Meta rejects those in example.body_text.
 */
const META_EXAMPLE_SAMPLES = Object.freeze({
  // commonly used contact variables (GET /v1.0/templateAttributes flat rows)
  name: 'Rahul Sharma',
  phone: '+91 98765 43210',
  city: 'Mumbai',
  state: 'Maharashtra',
  address: '12 MG Road, Andheri West, Mumbai 400053',
  pincode: '400053',
  country: 'India',
  email: 'rahul.sharma@example.com',
  company: 'Acme Solutions Pvt Ltd',
  first_name: 'Rahul',
  last_name: 'Sharma',
  full_name: 'Rahul Sharma',
  dob: '15 Jan 1990',
  gender: 'Male',
  whatsapp_number: '+91 98765 43210',
  // legacy / integration keys
  channel: 'WhatsApp',
  source: 'Instagram',
  contact_owner: 'Priya Singh',
  lead_stage: 'Qualified',
  // payments
  paytabs_payment_url: 'https://pay.example.com/invoice/a1b2c3d4',
  paytabs_payment_url_partial_variable: 'invoice/a1b2c3d4',
  // shopify + woocommerce (shared keys)
  order_number: 'ORD-10234',
  shop_name: 'Acme Fashion Store',
  abandoned_checkout_url: 'https://shop.example.com/checkout/recover/xyz789',
  abandoned_checkout_url_partial_variable: 'checkout/recover/xyz789',
  order_status_url: 'https://shop.example.com/orders/10234/status',
  order_status_url_partial_variable: 'orders/10234/status',
  discount_code: 'SAVE20',
  total_price: '1299.00',
  tracking_url: 'https://track.example.com/TRK-884422',
  tracking_company: 'BlueDart',
  tracking_number: 'TRK-884422',
  shop_whatsapp: '+91 98765 43210',
  shop_whatsapp_url: 'https://wa.me/919876543210',
  cod_cancel_url: 'https://shop.example.com/cod/cancel/10234',
  cod_confirm_url: 'https://shop.example.com/cod/confirm/10234',
  cod_cancel_url_partial_variable: 'cod/cancel/10234',
  cod_confirm_url_partial_variable: 'cod/confirm/10234',
  shop_number: '+91 98765 43210',
  product_details: 'Cotton Shirt - Size M',
  customer_address: '12 MG Road, Mumbai 400001',
  catalog_checkout_url: 'https://shop.example.com/catalog/checkout/cat99',
  catalog_checkout_url_partial_variable: 'catalog/checkout/cat99',
  tracking_url_partial_variable: 'track/TRK-884422',
});

function isPartialUrlAttributeKey(attrKey) {
  return String(attrKey || '').includes('partial_variable') || String(attrKey || '').includes('partial');
}

/**
 * Attribute descriptions from the API (e.g. "Shopify order number") are not valid Meta samples.
 * @param {string} text
 * @returns {boolean}
 */
/** True for API catalog descriptions — not for realistic Meta example values. */
function looksLikeFieldDescription(text) {
  const s = String(text || '').trim().toLowerCase();
  if (!s) return true;
  if (/^(shopify|woocommerce|contact|lead|customer|payment|paytabs|order|abandoned|catalog|shipping|tracking|cod|date of)\s/i.test(s)) {
    return true;
  }
  if (/^contact\s+(name|phone|city|state|address|pincode|country|email|company|gender|whatsapp)/i.test(s)) {
    return true;
  }
  if (
    /\b(url|number|name|source|channel|stage|owner|phone|email|price|code|details|address|company)\s*(\(partial\))?\s*$/i.test(
      s,
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Meta requires realistic example values in example.body_text / header_text — not field names.
 * @param {{ attrKey?: string, attrLabel?: string, description?: string, groupKey?: string }} attr
 * @returns {string}
 */
export function getMetaExampleValueForAttribute(attr = {}) {
  const attrKey = String(attr.attrKey ?? '').trim().toLowerCase();
  if (!attrKey) return 'Sample value';

  if (META_EXAMPLE_SAMPLES[attrKey]) return META_EXAMPLE_SAMPLES[attrKey];

  if (isPartialUrlAttributeKey(attrKey)) {
    const stem = attrKey.replace(/_partial_variable$/i, '').replace(/_/g, '/');
    return `${stem}/demo10234`;
  }

  if (attrKey.includes('url') || attrKey.includes('link')) {
    if (attrKey.includes('payment') || attrKey.includes('paytabs')) {
      return 'https://pay.example.com/invoice/a1b2c3d4';
    }
    if (attrKey.includes('checkout')) return 'https://shop.example.com/checkout/recover/xyz789';
    if (attrKey.includes('whatsapp')) return 'https://wa.me/919876543210';
    if (attrKey.includes('track')) return 'https://track.example.com/TRK-884422';
    if (attrKey.includes('status')) return 'https://shop.example.com/orders/10234/status';
    if (attrKey.includes('cod')) return 'https://shop.example.com/cod/confirm/10234';
    if (attrKey.includes('catalog')) return 'https://shop.example.com/catalog/checkout/cat99';
    return 'https://shop.example.com/orders/10234';
  }

  if (attrKey.includes('phone') || attrKey.includes('mobile') || attrKey === 'shop_whatsapp') {
    return '+91 98765 43210';
  }
  if (attrKey.includes('email')) return 'rahul.sharma@example.com';

  if (attrKey === 'city') return 'Mumbai';
  if (attrKey === 'state') return 'Maharashtra';
  if (attrKey === 'country') return 'India';
  if (attrKey === 'pincode' || attrKey.includes('zip') || attrKey.includes('postal')) return '400053';
  if (attrKey === 'company' || attrKey.includes('organisation') || attrKey.includes('organization')) {
    return 'Acme Solutions Pvt Ltd';
  }
  if (attrKey === 'full_name') return 'Rahul Sharma';
  if (attrKey === 'dob' || attrKey.includes('birth')) return '15 Jan 1990';
  if (attrKey === 'gender') return 'Male';
  if (attrKey === 'whatsapp_number') return '+91 98765 43210';

  if (
    attrKey.includes('order_number') ||
    attrKey.includes('order_no') ||
    attrKey === 'order_id' ||
    (attrKey.includes('order') && attrKey.includes('num'))
  ) {
    return 'ORD-10234';
  }

  if (attrKey.includes('tracking_number') || (attrKey.includes('tracking') && attrKey.includes('number'))) {
    return 'TRK-884422';
  }
  if (attrKey.includes('tracking_company')) return 'BlueDart';

  if (attrKey.includes('discount') || attrKey.includes('code')) return 'SAVE20';
  if (attrKey.includes('price') || attrKey.includes('total')) return '1299.00';
  if (attrKey.includes('date') || attrKey.includes('time')) return '18 May 2026';

  if (attrKey === 'first_name') return 'Rahul';
  if (attrKey === 'last_name') return 'Sharma';
  if (attrKey === 'name') return 'Rahul Sharma';

  if (attrKey.includes('address')) return '12 MG Road, Andheri West, Mumbai 400053';
  if (attrKey === 'channel') return 'WhatsApp';
  if (attrKey === 'source') return 'Instagram';
  if (attrKey.includes('stage')) return 'Qualified';
  if (attrKey.includes('owner')) return 'Priya Singh';
  if (attrKey.includes('product')) return 'Cotton Shirt - Size M';
  if (attrKey.includes('shop') && attrKey.includes('name')) return 'Acme Fashion Store';
  if (attrKey.includes('order')) return 'ORD-10234';
  if (/^\d+$/.test(attrKey)) return attrKey;

  return 'Sample value';
}

/**
 * Whether a stored sample is unsuitable for Meta template review.
 * @param {string} sample
 * @param {string} [attrKey]
 * @returns {boolean}
 */
export function isInvalidMetaExampleSample(sample, attrKey = '') {
  const s = String(sample || '').trim();
  const key = String(attrKey || '').trim().toLowerCase();
  if (!s) return true;
  if (looksLikeFieldDescription(s)) return true;
  if (key && s.toLowerCase().replace(/\s+/g, '_') === key) return true;

  if (isPartialUrlAttributeKey(key)) {
    return s.length < 3 || looksLikeFieldDescription(s) || /^https?:\/\//i.test(s);
  }

  if (key.includes('url') || key.includes('link')) return !/^https?:\/\//i.test(s);
  if (key.includes('phone') || key.includes('mobile') || key.includes('whatsapp')) {
    return s.replace(/\D/g, '').length < 6;
  }
  if (key.includes('email')) return !s.includes('@');
  if (key === 'pincode' || key.includes('zip') || key.includes('postal')) {
    return !/\d{4,}/.test(s) || looksLikeFieldDescription(s);
  }
  if (key === 'city' || key === 'state' || key === 'country') {
    return looksLikeFieldDescription(s) || s.length < 2 || !/[a-zA-Z]{2,}/.test(s);
  }
  if (key === 'company') return looksLikeFieldDescription(s) || s.length < 3;
  if (key === 'full_name') {
    return looksLikeFieldDescription(s) || s.length < 3 || !/\s/.test(s) || !/[a-zA-Z]{2,}/.test(s);
  }
  if (key === 'dob' || key.includes('birth')) return looksLikeFieldDescription(s) || s.length < 6;
  if (key === 'gender') return looksLikeFieldDescription(s) || s.length < 3;
  if (key === 'whatsapp_number') return s.replace(/\D/g, '').length < 6;
  if (key === 'first_name' || key === 'last_name') {
    return looksLikeFieldDescription(s) || s.length < 2 || !/[a-zA-Z]{2,}/.test(s);
  }
  if (key === 'name') {
    return looksLikeFieldDescription(s) || s.length < 3 || !/\s/.test(s) || !/[a-zA-Z]{2,}/.test(s);
  }
  if (key.includes('order') && (key.includes('num') || key.includes('number'))) return !/\d/.test(s);
  if (key.includes('tracking_number') || (key.includes('tracking') && key.includes('number'))) {
    return !/\d/.test(s);
  }
  if (key.includes('discount_code') || key === 'discount_code') return s.length < 4;
  if (key.includes('discount')) return s.length < 2;
  if (key.includes('price')) return !/\d/.test(s);

  return false;
}

function normalizeAttributeRow(item, fallbackGroupKey = '') {
  if (!item || typeof item !== 'object') return null;
  const attrKey = String(item.attrKey ?? item.attr_key ?? item.key ?? '').trim();
  if (!attrKey || !ATTR_KEY_RE.test(attrKey)) return null;
  if (item.is_active === 0 || item.is_active === false) return null;
  const groupKey = String(item.groupKey ?? item.group_key ?? fallbackGroupKey ?? '').trim();
  const row = {
    groupKey,
    attrKey,
    attrLabel: String(item.attrLabel ?? item.attr_label ?? item.label ?? attrKey).trim() || attrKey,
    description: String(item.description ?? '').trim(),
    sortOrder: Number(item.sortOrder ?? item.sort_order) || 0,
  };
  return {
    ...row,
    metaExampleSample: getMetaExampleValueForAttribute(row),
  };
}

function sortAttributes(list) {
  return [...list].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.attrLabel.localeCompare(b.attrLabel, undefined, { sensitivity: 'base' }),
  );
}

function normalizeAttributeList(list, fallbackGroupKey = '') {
  if (!Array.isArray(list)) return [];
  return sortAttributes(
    list.map((item) => normalizeAttributeRow(item, fallbackGroupKey)).filter(Boolean),
  );
}

/** Beta API returns a flat array with group_key / group_name on each row. */
function groupFlatAttributeRows(rows) {
  const byGroup = new Map();
  for (const row of rows) {
    const attr = normalizeAttributeRow(row);
    if (!attr) continue;
    const groupKey = attr.groupKey || 'general';
    if (!byGroup.has(groupKey)) {
      byGroup.set(groupKey, {
        groupKey,
        groupLabel: String(row.group_name ?? row.groupName ?? formatGroupLabel(groupKey)),
        attributes: [],
      });
    }
    byGroup.get(groupKey).attributes.push(attr);
  }
  return [...byGroup.values()]
    .map((group) => ({ ...group, attributes: sortAttributes(group.attributes) }))
    .filter((g) => g.attributes.length > 0)
    .sort((a, b) => a.groupLabel.localeCompare(b.groupLabel, undefined, { sensitivity: 'base' }));
}

/**
 * @param {unknown} data Raw API JSON
 * @returns {boolean}
 */
export function isTemplateAttributesSuccess(data) {
  if (!data || typeof data !== 'object') return false;
  const code = data.responseCode ?? data.status ?? data.code;
  if (code === '00' || code === 0 || code === '0') return true;
  if (data.success === true) return true;
  return false;
}

/**
 * @param {unknown} data Raw API JSON
 * @returns {{ groupKey: string, groupLabel: string, attributes: Array<{ groupKey: string, attrKey: string, attrLabel: string, description: string, sortOrder: number }> }[]}
 */
export function normalizeTemplateAttributeGroups(data) {
  if (!data || typeof data !== 'object') return [];

  const payload =
    data.response?.attributes ??
    data.response?.data ??
    data.response ??
    data.data?.attributes ??
    data.data ??
    data.attributes ??
    data;

  if (Array.isArray(payload)) {
    if (
      payload.length > 0 &&
      (Array.isArray(payload[0]?.attributes) || Array.isArray(payload[0]?.attrs))
    ) {
      return payload
        .map((group) => {
          const groupKey = String(group.groupKey ?? group.group_key ?? group.group ?? 'general').trim() || 'general';
          return {
            groupKey,
            groupLabel: String(
              group.groupLabel ?? group.group_name ?? group.label ?? formatGroupLabel(groupKey),
            ),
            attributes: normalizeAttributeList(group.attributes ?? group.attrs, groupKey),
          };
        })
        .filter((g) => g.attributes.length > 0);
    }

    if (payload.length > 0 && (payload[0]?.group_key != null || payload[0]?.attr_key != null)) {
      return groupFlatAttributeRows(payload);
    }

    const flat = normalizeAttributeList(payload);
    if (!flat.length) return [];
    return [{ groupKey: 'all', groupLabel: 'All variables', attributes: flat }];
  }

  if (payload && typeof payload === 'object') {
    return Object.entries(payload)
      .map(([groupKey, attrs]) => ({
        groupKey,
        groupLabel: formatGroupLabel(groupKey),
        attributes: normalizeAttributeList(attrs, groupKey),
      }))
      .filter((g) => g.attributes.length > 0);
  }

  return [];
}

/**
 * @param {unknown} data Raw API JSON
 * @returns {string}
 */
export function getTemplateAttributesErrorMessage(data, fallback = 'Failed to load template variables.') {
  if (!data || typeof data !== 'object') return fallback;
  const msg = data.responseMessage ?? data.message ?? data.error;
  return typeof msg === 'string' && msg.trim() ? msg.trim() : fallback;
}

/**
 * Builds a safe placeholder token for template text.
 * @param {string} attrKey
 * @returns {string|null}
 */
export function buildAttributePlaceholder(attrKey) {
  const key = String(attrKey || '').trim();
  if (!key || !ATTR_KEY_RE.test(key)) return null;
  return `{{${key.toLowerCase()}}}`;
}

