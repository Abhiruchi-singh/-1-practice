const AppError = require('../../common/errors/app-error');

const validateCreateTemplate = (req, res, next) => {
  const { tenantId, name, slotDuration } = req.body;
  if (!tenantId)     return next(new AppError('tenantId is required.', 400, '01'));
  if (!name)         return next(new AppError('name is required.', 400, '01'));
  if (!slotDuration) return next(new AppError('slotDuration (minutes) is required.', 400, '01'));
  next();
};

const validateUpdateTemplate = (req, res, next) => {
  if (!req.params.templateId) return next(new AppError('templateId is required.', 400, '01'));
  next();
};

const validateUpsertSchedule = (req, res, next) => {
  const { dayOfWeek, startTime, endTime } = req.body;
  if (dayOfWeek === undefined || dayOfWeek === null)
    return next(new AppError('dayOfWeek (0-6) is required.', 400, '01'));
  if (!startTime) return next(new AppError('startTime is required.', 400, '01'));
  if (!endTime)   return next(new AppError('endTime is required.', 400, '01'));
  if (startTime >= endTime)
    return next(new AppError('startTime must be before endTime.', 400, '01'));
  next();
};

const validateUpsertOverride = (req, res, next) => {
  const { overrideDate, isClosed, startTime, endTime } = req.body;
  if (!overrideDate) return next(new AppError('overrideDate is required.', 400, '01'));
  if (!isClosed && (!startTime || !endTime))
    return next(new AppError('startTime and endTime are required when not closing the day.', 400, '01'));
  next();
};

const validateCreateBooking = (req, res, next) => {
  const { tenantId, templateId, scheduledDate, scheduledStart, scheduledEnd } = req.body;
  if (!tenantId)      return next(new AppError('tenantId is required.', 400, '01'));
  if (!templateId)    return next(new AppError('templateId is required.', 400, '01'));
  if (!scheduledDate) return next(new AppError('scheduledDate is required.', 400, '01'));
  if (!scheduledStart)return next(new AppError('scheduledStart is required.', 400, '01'));
  if (!scheduledEnd)  return next(new AppError('scheduledEnd is required.', 400, '01'));
  next();
};

const validateCancelBooking = (req, res, next) => {
  if (!req.params.slotBookingId)
    return next(new AppError('slotBookingId is required.', 400, '01'));
  next();
};

const validateUpdateBookingStatus = (req, res, next) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'completed', 'no_show'];
  if (!status)              return next(new AppError('status is required.', 400, '01'));
  if (!allowed.includes(status))
    return next(new AppError(`status must be one of: ${allowed.join(', ')}`, 400, '01'));
  next();
};

module.exports = {
  validateCreateTemplate,
  validateUpdateTemplate,
  validateUpsertSchedule,
  validateUpsertOverride,
  validateCreateBooking,
  validateCancelBooking,
  validateUpdateBookingStatus
};