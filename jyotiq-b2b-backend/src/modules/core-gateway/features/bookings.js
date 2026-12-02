/** Core gateway: BOOKINGS_MANAGEMENT feature. Thin adapters over Grovit's catalog and slot services. */
const catalog = require('../../product-catalog/catalog.service');
const slots = require('../../slot-management/slot.service');
const slotRepo = require('../../slot-management/slot.repository');
const influencer = require('../../influencer/influencer.service');

const META = { source: 'core-gateway' };
const bad = message => ({ message, status: 400 });

// ── helpers ──────────────────────────────────────────────────────────────
const userOf = ctx => ({ userId: null, source: 'core', coreMemberId: ctx.actor.member_id });

function positiveId(value, name) {
  const n = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isInteger(n) || n <= 0) throw bad(`${name} must be a positive integer.`);
  return n;
}

const optionalId = (value, name) => (value === undefined || value === null || value === '' ? null : positiveId(value, name));
const optionalText = value => (value === undefined || value === null || value === '' ? null : String(value));

function requireDate(value, name) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw bad(`${name} is required as YYYY-MM-DD.`);
  return value;
}

// Drops tenant and audit keys so a caller can set neither the tenant nor who created a record.
function withoutTenant(body) {
  const { tenantId, tenant_id, createdBy, created_by, ...rest } = body && typeof body === 'object' ? body : {};
  return rest;
}

// Core sends customer fields snake_case; createOrder and the preview read camelCase. snake_case wins.
function withCustomerKeys(body) {
  const { client_name, client_mobile, client_email, ...rest } = withoutTenant(body);
  if (client_name !== undefined) rest.clientName = client_name;
  if (client_mobile !== undefined) rest.clientMobile = client_mobile;
  if (client_email !== undefined) rest.clientEmail = client_email;
  return rest;
}

const pick = (source = {}, names = []) => Object.fromEntries(names.filter(n => source[n] !== undefined).map(n => [n, source[n]]));
const PAYMENT_FIELDS = ['amountPaid', 'paymentMethod', 'extraPurchaseAmount'];

const firstPresent = (row, keys) => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null) return row[key];
  return null;
};

// Core scopes clients by these two keys, so they must exist on every row it receives.
const withClientKeys = row => ({
  ...row,
  client_mobile: firstPresent(row, ['client_mobile', 'clientMobile', 'mobile_number']),
  amount_paid: firstPresent(row, ['amount_paid', 'amountPaid']),
});

const amount = (value, name) => {
  const n = typeof value === 'number' || (typeof value === 'string' && value.trim() !== '') ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 0) throw bad(`${name} must be a number of at least 0.`);
  return value;
};

/**
 * Record payment: only the fields Grovit's own payment modals send (`amountPaid`, `paymentMethod`, `extraPurchaseAmount`).
 * Never `id` (updateOrderStatus spreads the payload over the verified id), order/payment status or stage, or Razorpay ids.
 */
function paymentFields(body) {
  const fields = pick(body && typeof body === 'object' ? body : {}, PAYMENT_FIELDS);
  if (fields.amountPaid === undefined || fields.amountPaid === null) throw bad('amountPaid is required.');
  amount(fields.amountPaid, 'amountPaid');
  if (fields.extraPurchaseAmount !== undefined) amount(fields.extraPurchaseAmount, 'extraPurchaseAmount');
  if (fields.paymentMethod !== undefined && typeof fields.paymentMethod !== 'string') throw bad('paymentMethod must be a string.');
  return fields;
}

/** Loads the order for this tenant (404 if it belongs to another) before any read or write. */
async function ownedOrder(ctx, req) {
  const orderId = positiveId(req.params.orderId, 'orderId');
  const order = await catalog.getOrderDetails(orderId, ctx.tenantId);
  return { orderId, order };
}

// ── dashboard ────────────────────────────────────────────────────────────
const dashboard = [
  ['GET', '/orders', async (ctx, req) => {
    const q = req.query || {};
    const rows = await catalog.listOrders(ctx.tenantId, {
      orderStatus: optionalText(q.status),
      serviceId: optionalId(q.service_id, 'service_id'),
      providerId: optionalId(q.provider_id, 'provider_id'),
      fromDate: optionalText(q.date_from),
      toDate: optionalText(q.date_to),
      clientMobile: optionalText(q.client_mobile),
    });
    return (rows || []).map(withClientKeys);
  }],
  ['GET', '/orders/:orderId', async (ctx, req) => withClientKeys((await ownedOrder(ctx, req)).order)],
  ['POST', '/orders/:orderId/status', async (ctx, req) => {
    const { orderId } = await ownedOrder(ctx, req);
    return catalog.updateOrderStatusDetails(orderId, ctx.tenantId, { order_status: req.body?.order_status }, userOf(ctx), META);
  }],
  ['POST', '/orders/:orderId/payment', async (ctx, req) => {
    const { orderId } = await ownedOrder(ctx, req);
    return catalog.updateOrderStatus(orderId, paymentFields(req.body), userOf(ctx), META);
  }],
  ['POST', '/orders/:orderId/customer', async (ctx, req) => {
    const { orderId } = await ownedOrder(ctx, req);
    return catalog.updateOrderCustomerDetails(orderId, ctx.tenantId, withoutTenant(req.body), userOf(ctx), META);
  }],
  ['POST', '/orders/:orderId/referral', async (ctx, req) => {
    const { orderId } = await ownedOrder(ctx, req);
    return catalog.updateOrderReferral({ orderId, referralCode: req.body?.referral_code }, userOf(ctx), META);
  }],
  ['POST', '/orders/:orderId/reschedule-offer', async (ctx, req) => {
    const { order } = await ownedOrder(ctx, req);
    const { advisor_name: advisorName, slots: offered } = req.body || {};
    if (typeof advisorName !== 'string' || !advisorName.trim()) throw bad('advisor_name is required.');
    const complete = slot => slot && String(slot.date || '').trim() && String(slot.time || '').trim();
    if (!Array.isArray(offered) || offered.length !== 3 || !offered.every(complete)) throw bad('Exactly three slots with date and time are required.');
    const [first, second, third] = offered;
    return catalog.rescheduleBooking({
      tenantId: ctx.tenantId,
      mobileNumber: order.client_mobile,
      customer_name: order.client_name,
      advisor_name: advisorName,
      first_slot_date: first.date, first_slot_time: first.time,
      second_slot_date: second.date, second_slot_time: second.time,
      third_slot_date: third.date, third_slot_time: third.time,
    });
  }],
  ['GET', '/calendar', async (ctx, req) => {
    const q = req.query || {};
    return slots.getCalendarView({
      tenantId: ctx.tenantId,
      from: requireDate(q.date_from, 'date_from'),
      to: requireDate(q.date_to, 'date_to'),
      resourceId: optionalId(q.resource_id, 'resource_id'),
      serviceId: optionalId(q.service_id, 'service_id'),
    });
  }],
];

// ── manual booking ───────────────────────────────────────────────────────
const manual = [
  ['GET', '/catalog', async (ctx, req) => catalog.getPublicCatalog(ctx.tenantId, withoutTenant(req.query))],
  ['GET', '/payment-method-fees', async ctx => catalog.getTenantPaymentMethodFees(ctx.tenantId)],
  // Must stay ahead of any /orders/:orderId route.
  ['POST', '/orders/preview', async (ctx, req) =>
    catalog.calculateTaxAndDiscountSummary({ ...withCustomerKeys(req.body), tenantId: ctx.tenantId }, userOf(ctx))],
  ['GET', '/referrals/validate', async (ctx, req) => {
    const q = req.query || {};
    if (typeof q.code !== 'string' || !q.code.trim()) throw bad('code is required.');
    return influencer.validateReferralCode({ code: q.code, tenantId: ctx.tenantId, clientMobile: optionalText(q.client_mobile) });
  }],
  ['POST', '/orders', async (ctx, req) =>
    catalog.createOrder({ ...withCustomerKeys(req.body), tenantId: ctx.tenantId, catalogType: 'BOOKING', bookingMethod: 'MANUAL' }, userOf(ctx), META)],
  ['GET', '/availability', async (ctx, req) => {
    const q = req.query || {};
    const serviceId = positiveId(q.service_id, 'service_id');
    const date = requireDate(q.date, 'date');
    const variantIds = q.variant_ids === undefined || q.variant_ids === '' ? [] : String(q.variant_ids).split(',').map(v => positiveId(v.trim(), 'variant_ids'));
    const intervalMinutes = q.interval_minutes === undefined || q.interval_minutes === '' ? undefined : positiveId(q.interval_minutes, 'interval_minutes');
    return slots.getAvailableSlots({ tenantId: ctx.tenantId, serviceId, variantIds, date, intervalMinutes });
  }],
  ['GET', '/booked-slots', async ctx => catalog.bookedSlot(ctx.tenantId)],
];

// ── slot management ──────────────────────────────────────────────────────
const ID_PARAMS = ['resourceId', 'mappingId', 'scheduleId', 'overrideId'];

/** Parses path ids (positive ints) and `:date`; returns them keyed by name. */
function typedParams(params = {}) {
  const typed = {};
  for (const name of ID_PARAMS) if (name in params) typed[name] = positiveId(params[name], name);
  if ('date' in params) typed.date = requireDate(params.date, 'date');
  return typed;
}

/** Loads the resource for this tenant (404 if it belongs to another) before any read or write. */
async function ownedResource(ctx, resourceId) {
  const [[resource]] = await slotRepo.findResourceById(ctx.tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };
}

/**
 * One route handler for a slot service call: `{ ...body, ...pathParams, ...query, tenantId }`, so path params and the
 * authenticated tenant win over the body. `audited` (create calls) sets `createdBy` to null: created_by columns are Grovit user ids, which Core calls do not have. `queryNames` are the only query keys forwarded; `dateQuery` makes `date` required.
 */
function forTenant(fn, { queryNames = [], dateQuery = false, audited = false } = {}) {
  return async (ctx, req) => {
    const params = typedParams(req.params);
    if (params.resourceId !== undefined) await ownedResource(ctx, params.resourceId);
    const query = pick(req.query, queryNames);
    if (dateQuery) query.date = requireDate(query.date, 'date');
    const audit = audited ? { createdBy: null } : {};
    return slots[fn]({ ...withoutTenant(req.body), ...params, ...query, ...audit, tenantId: ctx.tenantId });
  };
}

const hosts = [
  ['GET', '/resources', forTenant('listResources', { queryNames: ['status', 'resource_type'] })],
  ['POST', '/resources', forTenant('createResource', { audited: true })],
  ['PUT', '/resources/:resourceId', forTenant('updateResource')],
  ['DELETE', '/resources/:resourceId', forTenant('deleteResource')],
  ['GET', '/resources/:resourceId/services', forTenant('getResourceServices')],
  ['POST', '/resources/:resourceId/services', forTenant('addResourceService')],
  ['DELETE', '/resources/:resourceId/services/:mappingId', forTenant('removeResourceService')],
  ['GET', '/resources/:resourceId/schedules', forTenant('getSchedules', { queryNames: ['date', 'session'] })],
  ['POST', '/resources/:resourceId/schedules', forTenant('saveSchedule', { audited: true })],
  ['PUT', '/resources/:resourceId/schedules/:scheduleId', forTenant('updateSchedule')],
  ['DELETE', '/resources/:resourceId/schedules/:scheduleId', forTenant('deleteSchedule')],
  ['GET', '/resources/:resourceId/overrides', forTenant('getOverrides', { queryNames: ['date_from', 'date_to'] })],
  ['POST', '/resources/:resourceId/overrides', forTenant('createOverride', { audited: true })],
  ['DELETE', '/resources/:resourceId/overrides/:overrideId', forTenant('deleteOverride')],
  ['GET', '/resources/:resourceId/effective-schedule', forTenant('getEffectiveResourceSchedule', { queryNames: ['date'], dateQuery: true })],
];

const businessHours = [
  ['GET', '/schedules', forTenant('getTenantSchedules')],
  ['POST', '/schedules', forTenant('createTenantSchedule', { audited: true })],
  ['PUT', '/schedules/:scheduleId', forTenant('updateTenantSchedule')],
  ['DELETE', '/schedules/:scheduleId', forTenant('deleteTenantSchedule')],
  ['GET', '/schedule-overrides', forTenant('getTenantOverrides', { queryNames: ['from', 'to', 'type'] })],
  ['POST', '/schedule-overrides', forTenant('createTenantOverride', { audited: true })],
  ['POST', '/schedule-overrides/bulk', forTenant('bulkCreateTenantOverrides', { audited: true })],
  ['PUT', '/schedule-overrides/:overrideId', forTenant('updateTenantOverride')],
  ['DELETE', '/schedule-overrides/:overrideId', forTenant('deleteTenantOverride')],
  ['DELETE', '/schedule-overrides/date/:date', forTenant('deleteTenantOverridesByDate')],
  ['GET', '/schedule-overrides/check', forTenant('checkTenantAvailabilityForDate', { queryNames: ['date'], dateQuery: true })],
];

module.exports = { module: 'BOOKINGS_MANAGEMENT', routes: [...manual, ...dashboard, ...hosts, ...businessHours] };
