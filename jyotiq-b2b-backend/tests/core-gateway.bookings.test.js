const mockCatalog = {
  listOrders: jest.fn(), getOrderDetails: jest.fn(), updateOrderStatusDetails: jest.fn(), updateOrderStatus: jest.fn(),
  updateOrderCustomerDetails: jest.fn(), updateOrderReferral: jest.fn(), rescheduleBooking: jest.fn(),
  getPublicCatalog: jest.fn(), getTenantPaymentMethodFees: jest.fn(), calculateTaxAndDiscountSummary: jest.fn(), createOrder: jest.fn(), bookedSlot: jest.fn(),
};
const mockInfluencer = { validateReferralCode: jest.fn() };
jest.mock('../src/modules/influencer/influencer.service', () => mockInfluencer);
const SLOT_FNS = ['listResources', 'createResource', 'updateResource', 'deleteResource', 'getResourceServices', 'addResourceService', 'removeResourceService',
  'getSchedules', 'saveSchedule', 'updateSchedule', 'deleteSchedule', 'getOverrides', 'createOverride', 'deleteOverride', 'getEffectiveResourceSchedule',
  'getTenantSchedules', 'createTenantSchedule', 'updateTenantSchedule', 'deleteTenantSchedule', 'getTenantOverrides', 'createTenantOverride',
  'bulkCreateTenantOverrides', 'updateTenantOverride', 'deleteTenantOverride', 'deleteTenantOverridesByDate', 'checkTenantAvailabilityForDate'];
const mockSlot = { getCalendarView: jest.fn(), getAvailableSlots: jest.fn(), ...Object.fromEntries(SLOT_FNS.map(n => [n, jest.fn()])) };
const mockSlotRepo = { findResourceById: jest.fn() };
jest.mock('../src/modules/slot-management/slot.repository', () => mockSlotRepo);
jest.mock('../src/modules/product-catalog/catalog.service', () => mockCatalog);
jest.mock('../src/modules/slot-management/slot.service', () => mockSlot);
const feature = require('../src/modules/core-gateway/features/bookings');

const ctx = { businessId: 'b-1', tenantId: 12, actor: { member_id: 'm-9', role: 'admin' } };
const user = { userId: null, source: 'core', coreMemberId: 'm-9' };
const meta = { source: 'core-gateway' };
const run = (method, path, req = {}) => {
  const route = feature.routes.find(([m, p]) => m === method && p === path);
  if (!route) throw new Error(`no route ${method} ${path}`);
  return route[2](ctx, { params: {}, query: {}, body: {}, ...req });
};
const order = { id: 5, tenant_id: 12, client_mobile: '9999999999', client_name: 'Asha', amount_paid: '100.00' };

beforeEach(() => {
  Object.values(mockCatalog).forEach(f => f.mockReset());
  Object.values(mockSlot).forEach(f => f.mockReset());
  mockSlotRepo.findResourceById.mockReset();
  mockSlotRepo.findResourceById.mockResolvedValue([[{ id: 7, tenant_id: 12 }]]);
  mockInfluencer.validateReferralCode.mockReset();
  mockCatalog.getOrderDetails.mockResolvedValue(order);
});

test('registers the dashboard routes', () => {
  const sig = feature.routes.map(([m, p]) => `${m} ${p}`);
  expect(sig).toEqual(expect.arrayContaining(['GET /orders', 'GET /orders/:orderId', 'POST /orders/:orderId/status', 'POST /orders/:orderId/payment',
    'POST /orders/:orderId/customer', 'POST /orders/:orderId/referral', 'POST /orders/:orderId/reschedule-offer', 'GET /calendar']));
});

test('list maps query to listOrders with ctx tenant', async () => {
  mockCatalog.listOrders.mockResolvedValue([{ id: 1, client_mobile: '1', amount_paid: 5 }]);
  const rows = await run('GET', '/orders', { query: { status: 'CONFIRMED', date_from: '2026-11-01', date_to: '2026-11-30', service_id: '3', tenant_id: '99' } });
  expect(mockCatalog.listOrders).toHaveBeenCalledWith(12, { orderStatus: 'CONFIRMED', fromDate: '2026-11-01', toDate: '2026-11-30', serviceId: 3, providerId: null, clientMobile: null });
  expect(rows[0]).toMatchObject({ client_mobile: '1', amount_paid: 5 });
});

test('list rows always carry client_mobile and amount_paid keys', async () => {
  mockCatalog.listOrders.mockResolvedValue([{ id: 1, clientMobile: '77', amountPaid: 9 }, { id: 2 }]);
  const rows = await run('GET', '/orders');
  expect(rows[0]).toMatchObject({ client_mobile: '77', amount_paid: 9 });
  expect(rows[1]).toHaveProperty('client_mobile', null);
  expect(rows[1]).toHaveProperty('amount_paid', null);
});

test('list rejects a bad service_id with 400', async () => {
  await expect(run('GET', '/orders', { query: { service_id: 'abc' } })).rejects.toMatchObject({ status: 400 });
});

test('detail uses ctx tenant and carries keys', async () => {
  mockCatalog.getOrderDetails.mockResolvedValue({ id: 5 });
  const d = await run('GET', '/orders/:orderId', { params: { orderId: '5' } });
  expect(mockCatalog.getOrderDetails).toHaveBeenCalledWith(5, 12);
  expect(d).toHaveProperty('client_mobile', null);
  expect(d).toHaveProperty('amount_paid', null);
});

test.each(['0', '-1', '1.5', 'x'])('bad order id %s -> 400 before any service call', async id => {
  await expect(run('GET', '/orders/:orderId', { params: { orderId: id } })).rejects.toMatchObject({ status: 400 });
  expect(mockCatalog.getOrderDetails).not.toHaveBeenCalled();
});

test('status: validates ownership first then delegates', async () => {
  mockCatalog.updateOrderStatusDetails.mockResolvedValue({ success: true });
  await run('POST', '/orders/:orderId/status', { params: { orderId: '5' }, body: { order_status: 'CONFIRMED', tenant_id: 1 } });
  expect(mockCatalog.getOrderDetails).toHaveBeenCalledWith(5, 12);
  expect(mockCatalog.updateOrderStatusDetails).toHaveBeenCalledWith(5, 12, { order_status: 'CONFIRMED' }, user, meta);
});

test('payment strips tenant keys and passes fields through', async () => {
  mockCatalog.updateOrderStatus.mockResolvedValue({ id: 5 });
  await run('POST', '/orders/:orderId/payment', { params: { orderId: '5' }, body: { paymentMethod: 'CASH', amountPaid: 50, tenantId: 99, tenant_id: 98 } });
  expect(mockCatalog.updateOrderStatus).toHaveBeenCalledWith(5, { paymentMethod: 'CASH', amountPaid: 50 }, user, meta);
});

test('payment forwards only the whitelisted payment fields', async () => {
  mockCatalog.updateOrderStatus.mockResolvedValue({ id: 5 });
  await run('POST', '/orders/:orderId/payment', { params: { orderId: '5' }, body: {
    id: 999, orderId: 999, orderStatus: 'COMPLETED', paymentStatus: 'PAID', paymentStage: 'FULL',
    razorpayOrderId: 'r1', razorpayPaymentId: 'p1', paymentMethodFee: 0, totalAmount: 1, balanceAmount: 0,
    tenantId: 99, tenant_id: 98, mode: 'CASH', extraPurchaseNotes: 'x',
    paymentMethod: 'CREDIT_CARD', amountPaid: '50.00', extraPurchaseAmount: 10,
  } });
  expect(mockCatalog.getOrderDetails).toHaveBeenCalledWith(5, 12);
  expect(mockCatalog.updateOrderStatus).toHaveBeenCalledWith(5, { paymentMethod: 'CREDIT_CARD', amountPaid: '50.00', extraPurchaseAmount: 10 }, user, meta);
});

test.each([[{ amountPaid: 'abc' }], [{ amountPaid: -1 }], [{ extraPurchaseAmount: 'x' }], [{ extraPurchaseAmount: -5 }], [{ paymentMethod: 7 }], [{}]])(
  'payment rejects %j with 400 and no write', async body => {
    await expect(run('POST', '/orders/:orderId/payment', { params: { orderId: '5' }, body })).rejects.toMatchObject({ status: 400 });
    expect(mockCatalog.updateOrderStatus).not.toHaveBeenCalled();
  });

test('payment on another tenant order -> 404, no write', async () => {
  mockCatalog.getOrderDetails.mockRejectedValue({ message: 'Order not found.', status: 404 });
  await expect(run('POST', '/orders/:orderId/payment', { params: { orderId: '5' }, body: { amountPaid: 1 } })).rejects.toMatchObject({ status: 404 });
  expect(mockCatalog.updateOrderStatus).not.toHaveBeenCalled();
});

test('referral on another tenant order -> 404, no write', async () => {
  mockCatalog.getOrderDetails.mockRejectedValue({ message: 'Order not found.', status: 404 });
  await expect(run('POST', '/orders/:orderId/referral', { params: { orderId: '5' }, body: { referral_code: 'X' } })).rejects.toMatchObject({ status: 404 });
  expect(mockCatalog.updateOrderReferral).not.toHaveBeenCalled();
});

test('referral delegates with code', async () => {
  mockCatalog.updateOrderReferral.mockResolvedValue({ id: 5 });
  await run('POST', '/orders/:orderId/referral', { params: { orderId: '5' }, body: { referral_code: 'ABC' } });
  expect(mockCatalog.updateOrderReferral).toHaveBeenCalledWith({ orderId: 5, referralCode: 'ABC' }, user, meta);
});

test('customer passes body minus tenant keys', async () => {
  mockCatalog.updateOrderCustomerDetails.mockResolvedValue({ success: true });
  await run('POST', '/orders/:orderId/customer', { params: { orderId: '5' }, body: { client_name: 'B', tenant_id: 3 } });
  expect(mockCatalog.updateOrderCustomerDetails).toHaveBeenCalledWith(5, 12, { client_name: 'B' }, user, meta);
});

const slots = [{ date: '2026-12-01', time: '10:00' }, { date: '2026-12-02', time: '11:00' }, { date: '2026-12-03', time: '12:00' }];
test('reschedule-offer takes contact from the order, advisor and slots from body', async () => {
  mockCatalog.rescheduleBooking.mockResolvedValue({ ok: true });
  await run('POST', '/orders/:orderId/reschedule-offer', { params: { orderId: '5' }, body: { advisor_name: 'Dr A', slots, mobileNumber: '1', customer_name: 'evil', tenantId: 99 } });
  expect(mockCatalog.rescheduleBooking).toHaveBeenCalledWith({
    tenantId: 12, mobileNumber: '9999999999', customer_name: 'Asha', advisor_name: 'Dr A',
    first_slot_date: '2026-12-01', first_slot_time: '10:00', second_slot_date: '2026-12-02', second_slot_time: '11:00',
    third_slot_date: '2026-12-03', third_slot_time: '12:00',
  });
});

test.each([
  ['two slots', { advisor_name: 'A', slots: slots.slice(0, 2) }],
  ['empty time', { advisor_name: 'A', slots: [slots[0], slots[1], { date: '2026-12-03', time: '' }] }],
  ['no slots', { advisor_name: 'A' }],
  ['no advisor_name', { slots }],
  ['blank advisor_name', { advisor_name: '  ', slots }],
  ['non-string advisor_name', { advisor_name: 5, slots }],
])('reschedule-offer %s -> 400', async (_n, body) => {
  await expect(run('POST', '/orders/:orderId/reschedule-offer', { params: { orderId: '5' }, body })).rejects.toMatchObject({ status: 400 });
  expect(mockCatalog.rescheduleBooking).not.toHaveBeenCalled();
});

test('calendar maps query and requires valid dates', async () => {
  mockSlot.getCalendarView.mockResolvedValue({ calendar: {} });
  await run('GET', '/calendar', { query: { date_from: '2026-11-01', date_to: '2026-11-30', resource_id: '4', service_id: '3' } });
  expect(mockSlot.getCalendarView).toHaveBeenCalledWith({ tenantId: 12, from: '2026-11-01', to: '2026-11-30', resourceId: 4, serviceId: 3 });
  await run('GET', '/calendar', { query: { date_from: '2026-11-01', date_to: '2026-11-30' } });
  expect(mockSlot.getCalendarView).toHaveBeenLastCalledWith({ tenantId: 12, from: '2026-11-01', to: '2026-11-30', resourceId: null, serviceId: null });
  await expect(run('GET', '/calendar', { query: { date_from: '11/01/2026', date_to: '2026-11-30' } })).rejects.toMatchObject({ status: 400 });
  await expect(run('GET', '/calendar', { query: { date_from: '2026-11-01' } })).rejects.toMatchObject({ status: 400 });
});

// ── manual booking ───────────────────────────────────────────────────────
test('POST /orders/preview is declared before any /orders/:orderId route', () => {
  const sig = feature.routes.map(([m, p]) => `${m} ${p}`);
  expect(sig.indexOf('POST /orders/preview')).toBeGreaterThanOrEqual(0);
  const firstParam = sig.findIndex(s => s.endsWith(' /orders/:orderId'));
  expect(sig.indexOf('POST /orders/preview')).toBeLessThan(firstParam);
});

test('GET /catalog forwards safe query keys only', async () => {
  mockCatalog.getPublicCatalog.mockResolvedValue([{ id: 1 }]);
  await run('GET', '/catalog', { query: { tenantId: '99', tenant_id: '98', serviceId: '3' } });
  expect(mockCatalog.getPublicCatalog).toHaveBeenCalledWith(12, { serviceId: '3' });
});

test('GET /payment-method-fees uses ctx tenant', async () => {
  mockCatalog.getTenantPaymentMethodFees.mockResolvedValue([{ m: 1 }]);
  expect(await run('GET', '/payment-method-fees')).toEqual([{ m: 1 }]);
  expect(mockCatalog.getTenantPaymentMethodFees).toHaveBeenCalledWith(12);
});

test('preview forces tenant and maps snake_case customer keys', async () => {
  mockCatalog.calculateTaxAndDiscountSummary.mockResolvedValue({ total: 1 });
  await run('POST', '/orders/preview', { body: { tenantId: 999, tenant_id: 998, client_mobile: '91', clientMobile: 'old', serviceId: 2 } });
  expect(mockCatalog.calculateTaxAndDiscountSummary).toHaveBeenCalledWith({ tenantId: 12, clientMobile: '91', serviceId: 2 }, user);
});

test('POST /orders forces tenant, catalog type and manual method, maps customer keys', async () => {
  mockCatalog.createOrder.mockResolvedValue({ id: 7 });
  const out = await run('POST', '/orders', { body: { tenantId: 999, tenant_id: 5, catalogType: 'X', bookingMethod: 'ONLINE', serviceId: 2,
    client_name: 'Asha', client_mobile: '91', client_email: 'a@b.c', clientName: 'old' } });
  expect(out).toEqual({ id: 7 });
  expect(mockCatalog.createOrder).toHaveBeenCalledWith({ tenantId: 12, catalogType: 'BOOKING', bookingMethod: 'MANUAL', serviceId: 2,
    clientName: 'Asha', clientMobile: '91', clientEmail: 'a@b.c' }, user, meta);
});

test('referral validation passes code, ctx tenant and client mobile', async () => {
  mockInfluencer.validateReferralCode.mockResolvedValue({ valid: true });
  await run('GET', '/referrals/validate', { query: { code: 'ABC', client_mobile: '91', tenantId: '9' } });
  expect(mockInfluencer.validateReferralCode).toHaveBeenCalledWith({ code: 'ABC', tenantId: 12, clientMobile: '91' });
});

test('referral validation requires code', async () => {
  await expect(run('GET', '/referrals/validate', { query: {} })).rejects.toMatchObject({ status: 400 });
  expect(mockInfluencer.validateReferralCode).not.toHaveBeenCalled();
});

test('availability parses variant_ids and forwards', async () => {
  mockSlot.getAvailableSlots.mockResolvedValue(['s']);
  await run('GET', '/availability', { query: { service_id: '3', date: '2026-12-01', variant_ids: '4,5', interval_minutes: '30' } });
  expect(mockSlot.getAvailableSlots).toHaveBeenCalledWith({ tenantId: 12, serviceId: 3, variantIds: [4, 5], date: '2026-12-01', intervalMinutes: 30 });
});

test('availability without optional params', async () => {
  await run('GET', '/availability', { query: { service_id: '3', date: '2026-12-01' } });
  expect(mockSlot.getAvailableSlots).toHaveBeenCalledWith({ tenantId: 12, serviceId: 3, variantIds: [], date: '2026-12-01', intervalMinutes: undefined });
});

test.each([
  ['no service_id', { date: '2026-12-01' }],
  ['no date', { service_id: '3' }],
  ['bad date', { service_id: '3', date: '12/01/2026' }],
  ['bad variant', { service_id: '3', date: '2026-12-01', variant_ids: '4,x' }],
  ['bad interval', { service_id: '3', date: '2026-12-01', interval_minutes: 'z' }],
])('availability %s -> 400', async (_n, query) => {
  await expect(run('GET', '/availability', { query })).rejects.toMatchObject({ status: 400 });
  expect(mockSlot.getAvailableSlots).not.toHaveBeenCalled();
});

test('GET /booked-slots uses ctx tenant', async () => {
  mockCatalog.bookedSlot.mockResolvedValue([1]);
  expect(await run('GET', '/booked-slots')).toEqual([1]);
  expect(mockCatalog.bookedSlot).toHaveBeenCalledWith(12);
});

// ── slot management ──────────────────────────────────────────────────────
const BOOKINGS_ROUTES = [
  'GET /orders', 'GET /orders/:orderId', 'POST /orders/:orderId/status', 'POST /orders/:orderId/payment', 'POST /orders/:orderId/customer',
  'POST /orders/:orderId/referral', 'POST /orders/:orderId/reschedule-offer', 'GET /calendar',
  'GET /catalog', 'GET /payment-method-fees', 'POST /orders/preview', 'GET /referrals/validate', 'POST /orders', 'GET /availability', 'GET /booked-slots',
  'GET /resources', 'POST /resources', 'PUT /resources/:resourceId', 'DELETE /resources/:resourceId',
  'GET /resources/:resourceId/services', 'POST /resources/:resourceId/services', 'DELETE /resources/:resourceId/services/:mappingId',
  'GET /resources/:resourceId/schedules', 'POST /resources/:resourceId/schedules', 'PUT /resources/:resourceId/schedules/:scheduleId', 'DELETE /resources/:resourceId/schedules/:scheduleId',
  'GET /resources/:resourceId/overrides', 'POST /resources/:resourceId/overrides', 'DELETE /resources/:resourceId/overrides/:overrideId',
  'GET /resources/:resourceId/effective-schedule',
  'GET /schedules', 'POST /schedules', 'PUT /schedules/:scheduleId', 'DELETE /schedules/:scheduleId',
  'GET /schedule-overrides', 'POST /schedule-overrides', 'POST /schedule-overrides/bulk', 'PUT /schedule-overrides/:overrideId',
  'DELETE /schedule-overrides/:overrideId', 'DELETE /schedule-overrides/date/:date', 'GET /schedule-overrides/check',
];

test('the bookings feature registers exactly the spec routes', () => {
  expect(BOOKINGS_ROUTES).toHaveLength(41);
  expect(feature.routes.map(([m, p]) => `${m} ${p}`).sort()).toEqual([...BOOKINGS_ROUTES].sort());
});

test('POST /resources: ctx tenant wins over body tenant', async () => {
  mockSlot.createResource.mockResolvedValue({ id: 1 });
  expect(await run('POST', '/resources', { body: { tenantId: 999, tenant_id: 998, name: 'A' } })).toEqual({ id: 1 });
  expect(mockSlot.createResource).toHaveBeenCalledWith({ name: 'A', tenantId: 12, createdBy: null });
});

test('GET /resources forwards status and resource_type', async () => {
  await run('GET', '/resources', { query: { status: 'ACTIVE', resource_type: 'WORKER', tenant_id: '99' } });
  expect(mockSlot.listResources).toHaveBeenCalledWith({ tenantId: 12, status: 'ACTIVE', resource_type: 'WORKER' });
});

test('PUT /resources/:resourceId: params win over body', async () => {
  await run('PUT', '/resources/:resourceId', { params: { resourceId: '7' }, body: { resourceId: 1, name: 'B', tenantId: 5 } });
  expect(mockSlotRepo.findResourceById).toHaveBeenCalledWith(12, 7);
  expect(mockSlot.updateResource).toHaveBeenCalledWith({ name: 'B', resourceId: 7, tenantId: 12 });
});

test('resource sub-routes call the service with typed ids', async () => {
  const p = { resourceId: '7' };
  await run('DELETE', '/resources/:resourceId', { params: p });
  expect(mockSlot.deleteResource).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12 });
  await run('GET', '/resources/:resourceId/services', { params: p });
  expect(mockSlot.getResourceServices).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12 });
  await run('POST', '/resources/:resourceId/services', { params: p, body: { service_id: 3, variant_id: 4 } });
  expect(mockSlot.addResourceService).toHaveBeenCalledWith({ service_id: 3, variant_id: 4, resourceId: 7, tenantId: 12 });
  await run('DELETE', '/resources/:resourceId/services/:mappingId', { params: { ...p, mappingId: '9' } });
  expect(mockSlot.removeResourceService).toHaveBeenCalledWith({ resourceId: 7, mappingId: 9, tenantId: 12 });
  await run('GET', '/resources/:resourceId/schedules', { params: p, query: { date: '2026-12-01', session: 'MORNING' } });
  expect(mockSlot.getSchedules).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12, date: '2026-12-01', session: 'MORNING' });
  await run('POST', '/resources/:resourceId/schedules', { params: p, body: { start_time: '09:00' } });
  expect(mockSlot.saveSchedule).toHaveBeenCalledWith({ start_time: '09:00', resourceId: 7, tenantId: 12, createdBy: null });
  await run('PUT', '/resources/:resourceId/schedules/:scheduleId', { params: { ...p, scheduleId: '2' }, body: { end_time: '17:00' } });
  expect(mockSlot.updateSchedule).toHaveBeenCalledWith({ end_time: '17:00', resourceId: 7, scheduleId: 2, tenantId: 12 });
  await run('DELETE', '/resources/:resourceId/schedules/:scheduleId', { params: { ...p, scheduleId: '2' } });
  expect(mockSlot.deleteSchedule).toHaveBeenCalledWith({ resourceId: 7, scheduleId: 2, tenantId: 12 });
  await run('GET', '/resources/:resourceId/overrides', { params: p, query: { date_from: '2026-12-01', date_to: '2026-12-31' } });
  expect(mockSlot.getOverrides).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12, date_from: '2026-12-01', date_to: '2026-12-31' });
  await run('POST', '/resources/:resourceId/overrides', { params: p, body: { override_date: '2026-12-25' } });
  expect(mockSlot.createOverride).toHaveBeenCalledWith({ override_date: '2026-12-25', resourceId: 7, tenantId: 12, createdBy: null });
  await run('DELETE', '/resources/:resourceId/overrides/:overrideId', { params: { ...p, overrideId: '4' } });
  expect(mockSlot.deleteOverride).toHaveBeenCalledWith({ resourceId: 7, overrideId: 4, tenantId: 12 });
  await run('GET', '/resources/:resourceId/effective-schedule', { params: p, query: { date: '2026-12-01' } });
  expect(mockSlot.getEffectiveResourceSchedule).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12, date: '2026-12-01' });
});

test('effective-schedule requires a valid date', async () => {
  await expect(run('GET', '/resources/:resourceId/effective-schedule', { params: { resourceId: '7' }, query: {} })).rejects.toMatchObject({ status: 400 });
  await expect(run('GET', '/resources/:resourceId/effective-schedule', { params: { resourceId: '7' }, query: { date: '2026-13-40' } })).rejects.toMatchObject({ status: 400 });
  expect(mockSlot.getEffectiveResourceSchedule).not.toHaveBeenCalled();
});

test.each([
  ['GET', '/resources/:resourceId/services', {}],
  ['POST', '/resources/:resourceId/services', { service_id: 1 }],
  ['PUT', '/resources/:resourceId', { name: 'x' }],
  ['DELETE', '/resources/:resourceId', {}],
  ['POST', '/resources/:resourceId/schedules', { start_time: '09:00' }],
  ['POST', '/resources/:resourceId/overrides', {}],
])('%s %s on another tenant\'s resource -> 404 and nothing written', async (method, path, body) => {
  mockSlotRepo.findResourceById.mockResolvedValue([[]]);
  await expect(run(method, path, { params: { resourceId: '7' }, body })).rejects.toMatchObject({ status: 404, message: 'Resource not found' });
  expect(mockSlotRepo.findResourceById).toHaveBeenCalledWith(12, 7);
  SLOT_FNS.forEach(n => expect(mockSlot[n]).not.toHaveBeenCalled());
});

test.each(['0', 'x', '1.5'])('bad resourceId %s -> 400 before lookup', async id => {
  await expect(run('GET', '/resources/:resourceId/services', { params: { resourceId: id } })).rejects.toMatchObject({ status: 400 });
  expect(mockSlotRepo.findResourceById).not.toHaveBeenCalled();
});

test('business hours: schedules', async () => {
  await run('GET', '/schedules');
  expect(mockSlot.getTenantSchedules).toHaveBeenCalledWith({ tenantId: 12 });
  await run('POST', '/schedules', { body: { tenantId: 1, schedule_type: 'DAY_OF_WEEK' } });
  expect(mockSlot.createTenantSchedule).toHaveBeenCalledWith({ schedule_type: 'DAY_OF_WEEK', tenantId: 12, createdBy: null });
  await run('PUT', '/schedules/:scheduleId', { params: { scheduleId: '5' }, body: { start_time: '10:00', scheduleId: 1 } });
  expect(mockSlot.updateTenantSchedule).toHaveBeenCalledWith({ start_time: '10:00', scheduleId: 5, tenantId: 12 });
  await run('DELETE', '/schedules/:scheduleId', { params: { scheduleId: '5' } });
  expect(mockSlot.deleteTenantSchedule).toHaveBeenCalledWith({ scheduleId: 5, tenantId: 12 });
  await expect(run('PUT', '/schedules/:scheduleId', { params: { scheduleId: 'x' } })).rejects.toMatchObject({ status: 400 });
});

test('business hours: overrides', async () => {
  await run('GET', '/schedule-overrides', { query: { from: '2026-12-01', to: '2026-12-31', type: 'CLOSED' } });
  expect(mockSlot.getTenantOverrides).toHaveBeenCalledWith({ tenantId: 12, from: '2026-12-01', to: '2026-12-31', type: 'CLOSED' });
  await run('POST', '/schedule-overrides', { body: { override_date: '2026-12-25', tenantId: 3 } });
  expect(mockSlot.createTenantOverride).toHaveBeenCalledWith({ override_date: '2026-12-25', tenantId: 12, createdBy: null });
  await run('POST', '/schedule-overrides/bulk', { body: { dates: ['2026-12-25'] } });
  expect(mockSlot.bulkCreateTenantOverrides).toHaveBeenCalledWith({ dates: ['2026-12-25'], tenantId: 12, createdBy: null });
  await run('PUT', '/schedule-overrides/:overrideId', { params: { overrideId: '8' }, body: { reason: 'x' } });
  expect(mockSlot.updateTenantOverride).toHaveBeenCalledWith({ reason: 'x', overrideId: 8, tenantId: 12 });
  await run('DELETE', '/schedule-overrides/:overrideId', { params: { overrideId: '8' } });
  expect(mockSlot.deleteTenantOverride).toHaveBeenCalledWith({ overrideId: 8, tenantId: 12 });
  await run('DELETE', '/schedule-overrides/date/:date', { params: { date: '2026-12-25' } });
  expect(mockSlot.deleteTenantOverridesByDate).toHaveBeenCalledWith({ date: '2026-12-25', tenantId: 12 });
  await run('GET', '/schedule-overrides/check', { query: { date: '2026-12-25' } });
  expect(mockSlot.checkTenantAvailabilityForDate).toHaveBeenCalledWith({ tenantId: 12, date: '2026-12-25' });
});

test('DELETE /schedule-overrides/date/:date rejects a bad date', async () => {
  await expect(run('DELETE', '/schedule-overrides/date/:date', { params: { date: '2026-13-40' } })).rejects.toMatchObject({ status: 400 });
  expect(mockSlot.deleteTenantOverridesByDate).not.toHaveBeenCalled();
});

test('GET /schedule-overrides/check requires a valid date', async () => {
  await expect(run('GET', '/schedule-overrides/check', { query: {} })).rejects.toMatchObject({ status: 400 });
  expect(mockSlot.checkTenantAvailabilityForDate).not.toHaveBeenCalled();
});

test('body createdBy/created_by never reach the service; creates get createdBy null', async () => {
  await run('POST', '/resources', { body: { name: 'A', createdBy: 'x', created_by: 'y' } });
  expect(mockSlot.createResource).toHaveBeenCalledWith({ name: 'A', tenantId: 12, createdBy: null });
  expect(mockSlot.createResource.mock.calls[0][0]).not.toHaveProperty('created_by');
  await run('PUT', '/schedules/:scheduleId', { params: { scheduleId: '5' }, body: { createdBy: 'x', created_by: 'y' } });
  expect(mockSlot.updateTenantSchedule.mock.calls[0][0]).toEqual({ scheduleId: 5, tenantId: 12 });
});
