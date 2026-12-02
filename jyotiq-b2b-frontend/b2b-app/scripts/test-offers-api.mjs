/**
 * Manual smoke test for product-catalog offers API.
 * Usage:
 *   TEST_EMAIL=you@example.com TEST_PASSWORD=secret node scripts/test-offers-api.mjs
 *   ACCESS_TOKEN=eyJ... node scripts/test-offers-api.mjs
 */

const API_BASE = 'https://jyotiq-b2b-dev.astroraag.com/api';
const PRODUCT_CATALOG_BASE = `${API_BASE}/product-catalog`;

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, json };
}

async function login(email, password) {
  const { json } = await request(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (json?.responseCode !== '00') {
    throw new Error(json?.responseMessage || 'Login failed');
  }
  return json.data.accessToken;
}

async function getTenantId(token) {
  const { json } = await request(`${API_BASE}/tenants/my`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (json?.responseCode !== '00') {
    throw new Error(json?.responseMessage || 'Failed to load tenant');
  }
  const business = Array.isArray(json.data) ? json.data[0] : json.data;
  return String(business?.id ?? business?.tenantId ?? business?.tenant_id ?? '1');
}

async function catalogRequest(token, url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...(options.headers || {}),
  };
  const { status, json } = await request(url, { ...options, headers });
  console.log(`${options.method || 'GET'} ${url} -> ${status}`, JSON.stringify(json));
  if (json?.responseCode && json.responseCode !== '00') {
    throw new Error(json.responseMessage || 'Catalog request failed');
  }
  return json;
}

async function main() {
  const token = process.env.ACCESS_TOKEN
    || (process.env.TEST_EMAIL && process.env.TEST_PASSWORD
      ? await login(process.env.TEST_EMAIL, process.env.TEST_PASSWORD)
      : null);

  if (!token) {
    throw new Error('Set ACCESS_TOKEN or TEST_EMAIL + TEST_PASSWORD to run this test.');
  }

  const tenantId = process.env.TENANT_ID || await getTenantId(token);
  console.log('Tenant ID:', tenantId);

  const servicesRes = await catalogRequest(
    token,
    `${PRODUCT_CATALOG_BASE}/services/tenants/${tenantId}?status=ACTIVE`,
  );
  const services = Array.isArray(servicesRes?.data) ? servicesRes.data : [];
  const serviceId = String(services[0]?.id ?? services[0]?.serviceId ?? services[0]?.service_id ?? '1');
  console.log('Using serviceId:', serviceId);

  const buyOfferPayload = {
    tenantId,
    serviceId,
    offerType: 'BUY_N_GET_1_FREE',
    name: `Buy 3 Get 1 Free ${Date.now()}`,
    description: 'Book 3 consultations, get 1 absolutely free',
    buyQuantity: 3,
    getQuantity: 1,
    loyaltyThreshold: null,
    firstNCount: null,
    discountType: null,
    discountValue: 0,
    minOrderAmount: 0,
    maxDiscountCap: null,
    appliesTo: 'ALL_VARIANTS',
    variantId: null,
    usageLimit: null,
    perClientLimit: null,
    validFrom: '2026-06-01',
    validUntil: '2026-12-31',
  };

  await catalogRequest(token, `${PRODUCT_CATALOG_BASE}/offers`, {
    method: 'POST',
    body: JSON.stringify(buyOfferPayload),
  });

  const percentOfferPayload = {
    tenantId,
    serviceId,
    offerType: 'PERCENTAGE_DISCOUNT',
    name: `20% OFF Weekend Special ${Date.now()}`,
    description: '20% off on all weekend bookings',
    buyQuantity: null,
    getQuantity: null,
    loyaltyThreshold: null,
    firstNCount: null,
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minOrderAmount: 500,
    maxDiscountCap: 200,
    appliesTo: 'ALL_VARIANTS',
    variantId: null,
    usageLimit: 500,
    perClientLimit: 2,
    validFrom: '2026-06-01',
    validUntil: '2026-06-30',
  };

  await catalogRequest(token, `${PRODUCT_CATALOG_BASE}/offers`, {
    method: 'POST',
    body: JSON.stringify(percentOfferPayload),
  });

  await catalogRequest(
    token,
    `${PRODUCT_CATALOG_BASE}/offers/tenants/${tenantId}`,
  );

  console.log('Offers API smoke test completed successfully.');
}

main().catch((error) => {
  console.error('Offers API smoke test failed:', error.message);
  process.exit(1);
});
