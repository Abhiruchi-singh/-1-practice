jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('../tenant/tenant.repository', () => ({ getTenantSource: jest.fn() }));
jest.mock('../pricing/pricing.repository', () => ({ getUsageSummary: jest.fn() }));
jest.mock('./core-usage-ledger', () => ({ countWhatsAppUsed: jest.fn() }));

const db = require('../../config/db');
const tenantRepository = require('../tenant/tenant.repository');
const pricingRepository = require('../pricing/pricing.repository');
const ledger = require('./core-usage-ledger');
const { checkMessagingAllowed } = require('./core-messaging-guard');

const TENANT_CORE = { id: 7, status: 'ACTIVE', prmoto_id: 'A9001' };
const TENANT_DIRECT = { id: 8, status: 'ACTIVE', prmoto_id: 'B1002' };

/** Route db.query by SQL shape — mirrors resolveTenant + whatsappPolicy queries. */
function dbRoutes({ tenant = TENANT_CORE, snapshots = [] } = {}) {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM tenants WHERE id = ?')) {
      return [params[0] === tenant.id ? [tenant] : []];
    }
    if (sql.includes('FROM tenants WHERE prmoto_id = ?')) {
      return [params[0] === tenant.prmoto_id ? [tenant] : []];
    }
    if (sql.includes('aks_user_login u JOIN tenants t')) {
      return [[]]; // not a pk_user_id in these tests
    }
    if (sql.includes('subscription_entitlement_snapshots')) {
      return [snapshots];
    }
    throw new Error(`Unexpected SQL: ${sql.slice(0, 100)}`);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  tenantRepository.getTenantSource.mockResolvedValue('CORE');
  pricingRepository.getUsageSummary.mockResolvedValue({ quotas: [], overageCosts: [] });
  ledger.countWhatsAppUsed.mockResolvedValue(0);
});

test('CORE + ACTIVE + unmetered plan → allowed', async () => {
  dbRoutes({});
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('DIRECT tenant → allowed without further checks', async () => {
  dbRoutes({ tenant: TENANT_DIRECT });
  tenantRepository.getTenantSource.mockResolvedValue('DIRECT');
  await expect(checkMessagingAllowed({ prmotoId: 'B1002' })).resolves.toEqual({ allowed: true });
  expect(pricingRepository.getUsageSummary).not.toHaveBeenCalled();
  expect(ledger.countWhatsAppUsed).not.toHaveBeenCalled();
});

test('CORE + tenant not ACTIVE → suspended block', async () => {
  dbRoutes({ tenant: { ...TENANT_CORE, status: 'SUSPENDED' } });
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('09');
  expect(res.reason).toBe('account_suspended');
});

test('CORE + snapshot is_enabled=0 on whatsapp → disabled block', async () => {
  dbRoutes({ snapshots: [{ access_type: 'MODULE', access_code: 'WHATSAPP_MARKETING', is_enabled: 0, included_qty: 0, overage_allowed: 0, hard_limit_enabled: 0 }] });
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('09');
  expect(res.reason).toBe('feature_disabled');
});

test('CORE + quota cap reached → cap block with used/limit', async () => {
  dbRoutes({});
  pricingRepository.getUsageSummary.mockResolvedValue({
    quotas: [{ service_code: 'WHATSAPP_MSGS', base_limit: 5000, addon_limit: 0 }],
    overageCosts: []
  });
  ledger.countWhatsAppUsed.mockResolvedValue(5200);
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('10');
  expect(res.reason).toBe('plan_cap_reached');
  expect(res.used).toBe(5200);
  expect(res.limit).toBe(5000);
});

test('CORE + quota cap not yet reached → allowed', async () => {
  dbRoutes({});
  pricingRepository.getUsageSummary.mockResolvedValue({
    quotas: [{ service_code: 'WHATSAPP_MSGS', base_limit: 5000, addon_limit: 1000 }],
    overageCosts: []
  });
  ledger.countWhatsAppUsed.mockResolvedValue(5999);
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('CORE + base_limit -1 (unlimited) → allowed even with addon', async () => {
  dbRoutes({});
  pricingRepository.getUsageSummary.mockResolvedValue({
    quotas: [{ service_code: 'WHATSAPP_MSGS', base_limit: -1, addon_limit: 500 }],
    overageCosts: []
  });
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('CORE + soft cap (overage_allowed, no hard limit) → allowed past included', async () => {
  dbRoutes({ snapshots: [{ access_type: 'ENTITY', access_code: 'WHATSAPP_MSGS', is_enabled: 1, included_qty: 5000, overage_allowed: 1, hard_limit_enabled: 0 }] });
  ledger.countWhatsAppUsed.mockResolvedValue(9000);
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('CORE + hard cap (included_qty + hard_limit_enabled) → blocked at included', async () => {
  dbRoutes({ snapshots: [{ access_type: 'ENTITY', access_code: 'WHATSAPP_MSGS', is_enabled: 1, included_qty: 5000, overage_allowed: 1, hard_limit_enabled: 1 }] });
  ledger.countWhatsAppUsed.mockResolvedValue(5000);
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('10');
});

test('CORE + generic MESSAGE entity under a whatsapp module → hard cap enforced', async () => {
  dbRoutes({ snapshots: [
    { subscription_id: 11, access_type: 'MODULE', access_code: 'WHATSAPP_MARKETING', is_enabled: 1, included_qty: 0, overage_allowed: 0, hard_limit_enabled: 0 },
    { subscription_id: 11, access_type: 'ENTITY', access_code: 'MESSAGE', is_enabled: 1, included_qty: 500, overage_allowed: 0, hard_limit_enabled: 0 }
  ] });
  ledger.countWhatsAppUsed.mockResolvedValue(500);
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('10');
});

test('CORE + MESSAGE entity with NO whatsapp module → ignored (allowed)', async () => {
  dbRoutes({ snapshots: [
    { subscription_id: 11, access_type: 'MODULE', access_code: 'EMAIL_MARKETING', is_enabled: 1, included_qty: 0, overage_allowed: 0, hard_limit_enabled: 0 },
    { subscription_id: 11, access_type: 'ENTITY', access_code: 'MESSAGE', is_enabled: 1, included_qty: 500, overage_allowed: 0, hard_limit_enabled: 0 }
  ] });
  ledger.countWhatsAppUsed.mockResolvedValue(9999);
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('CORE + soft entity alongside hard entity → hard cap still enforced', async () => {
  dbRoutes({ snapshots: [
    { subscription_id: 11, access_type: 'ENTITY', access_code: 'WHATSAPP_MSGS', is_enabled: 1, included_qty: 9000, overage_allowed: 1, hard_limit_enabled: 0 },
    { subscription_id: 11, access_type: 'ENTITY', access_code: 'WHATSAPP_MESSAGES', is_enabled: 1, included_qty: 1000, overage_allowed: 0, hard_limit_enabled: 0 }
  ] });
  ledger.countWhatsAppUsed.mockResolvedValue(1000);
  const res = await checkMessagingAllowed({ prmotoId: 'A9001' });
  expect(res.allowed).toBe(false);
  expect(res.code).toBe('10');
  expect(res.limit).toBe(1000);
});

test('unresolvable identity → allowed (fail-open)', async () => {
  dbRoutes({});
  await expect(checkMessagingAllowed({ prmotoId: 'UNKNOWN' })).resolves.toEqual({ allowed: true });
});

test('db error → allowed (fail-open)', async () => {
  db.query.mockRejectedValue(new Error('connection lost'));
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('usage count unavailable → allowed (fail-open)', async () => {
  dbRoutes({});
  pricingRepository.getUsageSummary.mockResolvedValue({
    quotas: [{ service_code: 'WHATSAPP_MSGS', base_limit: 100, addon_limit: 0 }],
    overageCosts: []
  });
  ledger.countWhatsAppUsed.mockResolvedValue(null);
  await expect(checkMessagingAllowed({ prmotoId: 'A9001' })).resolves.toEqual({ allowed: true });
});

test('tenantId scope resolves directly', async () => {
  dbRoutes({});
  await expect(checkMessagingAllowed({ tenantId: 7 })).resolves.toEqual({ allowed: true });
});
