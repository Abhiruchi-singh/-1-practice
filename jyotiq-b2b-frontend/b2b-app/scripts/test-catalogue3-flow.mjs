/**
 * End-to-end product-catalog flow test (ORG → sub-service → provider → variant).
 * Usage: CATALOGUE_TEST_TOKEN='Bearer ...' node scripts/test-catalogue3-flow.mjs
 */
const BASE = process.env.CATALOGUE_BASE_URL || 'https://jyotiq-b2b-dev.astroraag.com/api/product-catalog';
const TOKEN = (process.env.CATALOGUE_TEST_TOKEN || '').replace(/^Bearer\s+/i, '');
const TENANT = process.env.CATALOGUE_TENANT_ID || '1';

if (!TOKEN) {
  console.error('Set CATALOGUE_TEST_TOKEN (JWT without Bearer prefix ok)');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${TOKEN}`,
};

async function api(method, path, body) {
  const url = `${BASE}${path}`;
  const res = await fetch(url, {
    method,
    headers,
    cache: 'no-store',
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, url, json };
}

function log(step, result) {
  console.log(`\n=== ${step} ===`);
  console.log(`${result.status} ${result.url}`);
  console.log(JSON.stringify(result.json, null, 2));
}

const suffix = Date.now().toString(36).toUpperCase();

async function main() {
  // 1. ORG service
  const org = await api('POST', '/services', {
    tenantId: TENANT,
    parentId: null,
    externalId: `SVC-ORG-TEST-${suffix}`,
    name: `Test ORG Service ${suffix}`,
    description: 'E2E test parent',
    icon: null,
    catalogType: 'BOOKING',
    mode: 'ORG',
    sortOrder: 1,
    discountType: 'PERCENTAGE',
    discountValue: 10,
    discountLabel: '10% OFF',
  });
  log('1 POST ORG service', org);
  const parentId = org.json?.data?.id;
  if (!parentId) {
    console.error('Failed to create ORG service');
    process.exit(1);
  }

  // 2. Sub-service (backend spec: mode SOLO)
  const sub = await api('POST', '/services', {
    tenantId: TENANT,
    parentId: String(parentId),
    externalId: `SSVC-TEST-${suffix}`,
    name: `Test Sub ${suffix}`,
    description: 'E2E sub-service',
    icon: null,
    catalogType: 'BOOKING',
    mode: 'SOLO',
    sortOrder: 1,
    discountType: null,
    discountValue: 0,
    discountLabel: null,
  });
  log('2 POST sub-service', sub);
  const subId = sub.json?.data?.id;
  if (!subId) {
    console.error('Failed to create sub-service');
    process.exit(1);
  }

  // 3. GET subservices — official endpoint
  const listOfficial = await api(
    'GET',
    `/subservices/service/${parentId}?parentId=${parentId}&status=ACTIVE&_=${Date.now()}`,
  );
  log('3a GET subservices (official)', listOfficial);

  // 3b. GET tenant services
  const tenant = await api('GET', `/services/tenants/${TENANT}?status=ACTIVE&_=${Date.now()}`);
  log('3b GET tenant services', tenant);
  const all = Array.isArray(tenant.json?.data) ? tenant.json.data : [];
  const children = all.filter((s) => String(s.parent_id ?? s.parentId) === String(parentId));
  console.log('\nChildren from tenant list (parent_id match):', children.length);
  children.forEach((c) => console.log(`  - id=${c.id} name=${c.name} mode=${c.mode} parent_id=${c.parent_id}`));

  // 3c. Try alternate GET patterns
  const alt1 = await api('GET', `/subservices/service/${parentId}?status=ACTIVE&_=${Date.now()}`);
  log('3c GET subservices (no parentId query)', alt1);

  const alt2 = await api('GET', `/services/${parentId}?status=ACTIVE&_=${Date.now()}`);
  log('3d GET service by id', alt2);

  // 4. Provider
  const prov = await api('POST', '/providers', {
    tenantId: TENANT,
    userId: null,
    externalId: `PROV-TEST-${suffix}`,
    name: `Test Provider ${suffix}`,
    description: 'E2E provider',
    profileImage: null,
    meta: { specializations: ['Vedic'], languages: ['English'], rating: 4.5 },
  });
  log('4 POST provider', prov);
  const providerId = prov.json?.data?.id;
  if (!providerId) {
    console.error('Failed to create provider');
    process.exit(1);
  }

  // 5. Assign provider to sub-service
  const assign = await api('POST', `/services/${subId}/providers/assign`, {
    providerId: String(providerId),
    sortOrder: 1,
  });
  log('5 POST assign provider', assign);

  // 6. Variant
  const variant = await api('POST', `/services/${subId}/variants`, {
    tenantId: TENANT,
    serviceId: String(subId),
    providerId: String(providerId),
    externalId: `VAR-TEST-${suffix}`,
    name: '30 Min Test',
    description: 'E2E variant',
    durationMinutes: 30,
    quantity: null,
    unit: 'min',
    price: 500,
    currencyCode: 'INR',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    discountLabel: '10% OFF',
    sortOrder: 1,
  });
  log('6 POST variant', variant);

  // 7. GET variants
  const vars = await api(
    'GET',
    `/services/${subId}/variants?providerId=${providerId}&status=ACTIVE&_=${Date.now()}`,
  );
  log('7 GET variants', vars);

  console.log('\n=== SUMMARY ===');
  console.log(`parentId=${parentId} subId=${subId} providerId=${providerId}`);
  console.log(`subservices official count: ${(listOfficial.json?.data || []).length}`);
  console.log(`tenant children count: ${children.length}`);
  console.log(`created sub in official list: ${(listOfficial.json?.data || []).some((s) => String(s.id) === String(subId))}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
