const AppError = require('../../common/errors/app-error');

const validateCreateInvoice = (req, res, next) => {
  const {
    tenantId,
    subscriptionId,
    billingPeriodStart,
    billingPeriodEnd,
    baseAmount,
    dueDate
  } = req.body;

  if (!tenantId || !subscriptionId || !billingPeriodStart || !billingPeriodEnd || baseAmount === undefined || !dueDate) {
    return next(new AppError(
      'tenantId, subscriptionId, billingPeriodStart, billingPeriodEnd, baseAmount and dueDate are required.',
      400,
      '01'
    ));
  }

  next();
};

const validateRecordPayment = (req, res, next) => {
  const { invoiceId, tenantId, paymentReference, amount, paymentMethod, paidAt } = req.body;

  if (!invoiceId || !tenantId || !paymentReference || amount === undefined || !paymentMethod || !paidAt) {
    return next(new AppError(
      'invoiceId, tenantId, paymentReference, amount, paymentMethod and paidAt are required.',
      400,
      '01'
    ));
  }

  next();
};

module.exports = {
  validateCreateInvoice,
  validateRecordPayment
};