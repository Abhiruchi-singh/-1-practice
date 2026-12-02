const AppError = require('../../common/errors/app-error');

const validateCreateService = (req, res, next) => {
  const { tenantId, serviceName } = req.body;
  if (!tenantId || Number.isNaN(Number(tenantId)))
    return next(new AppError('tenantId is required.', 400, '01'));
  if (!serviceName || !String(serviceName).trim())
    return next(new AppError('serviceName is required.', 400, '01'));
  next();
};

const validateCreateDuration = (req, res, next) => {
  const { serviceId, durationMinutes } = req.body;
  if (!serviceId || Number.isNaN(Number(serviceId)))
    return next(new AppError('serviceId is required.', 400, '01'));
  if (!durationMinutes || Number.isNaN(Number(durationMinutes)) || Number(durationMinutes) <= 0)
    return next(new AppError('durationMinutes must be a positive number.', 400, '01'));
  next();
};

const validateUpsertPricing = (req, res, next) => {
  const { serviceId, durationId, price } = req.body;
  if (!serviceId || Number.isNaN(Number(serviceId)))
    return next(new AppError('serviceId is required.', 400, '01'));
  if (!durationId || Number.isNaN(Number(durationId)))
    return next(new AppError('durationId is required.', 400, '01'));
  if (price === undefined || price === null || Number.isNaN(Number(price)))
    return next(new AppError('price is required.', 400, '01'));
  next();
};

const validateCreateSlot = (req, res, next) => {
  const { tenantId, dayOfWeek, startTime, endTime } = req.body;
  if (!tenantId || Number.isNaN(Number(tenantId)))
    return next(new AppError('tenantId is required.', 400, '01'));
  if (dayOfWeek === undefined || dayOfWeek === null || Number.isNaN(Number(dayOfWeek)))
    return next(new AppError('dayOfWeek (0-6) is required.', 400, '01'));
  if (!startTime) return next(new AppError('startTime is required.', 400, '01'));
  if (!endTime) return next(new AppError('endTime is required.', 400, '01'));
  next();
};

const validateCreateBooking = (req, res, next) => {
  const { tenantId, serviceId, durationId, pricingId, clientName, clientMobile, bookingDate, startTime, endTime } = req.body;
  if (!tenantId) return next(new AppError('tenantId is required.', 400, '01'));
  if (!serviceId) return next(new AppError('serviceId is required.', 400, '01'));
  if (!durationId) return next(new AppError('durationId is required.', 400, '01'));
  if (!pricingId) return next(new AppError('pricingId is required.', 400, '01'));
  if (!clientName) return next(new AppError('clientName is required.', 400, '01'));
  if (!clientMobile) return next(new AppError('clientMobile is required.', 400, '01'));
  if (!bookingDate) return next(new AppError('bookingDate is required.', 400, '01'));
  if (!startTime) return next(new AppError('startTime is required.', 400, '01'));
  if (!endTime) return next(new AppError('endTime is required.', 400, '01'));
  next();
};

module.exports = {
  validateCreateService,
  validateCreateDuration,
  validateUpsertPricing,
  validateCreateSlot,
  validateCreateBooking
};