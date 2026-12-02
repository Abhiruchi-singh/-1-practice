const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const billingRepository = require('./billing.repository');
const subscriptionRepository = require('../subscription/subscription.repository');
const usageRepository = require('../usage/usage.repository');
const authRepository = require('../auth/auth.repository');

const createInvoice = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const invoice = await billingRepository.createInvoice(
      {
        invoiceNumber: payload.invoiceNumber || `INV-${Date.now()}`,
        tenantId: payload.tenantId,
        subscriptionId: payload.subscriptionId,
        billingPeriodStart: payload.billingPeriodStart,
        billingPeriodEnd: payload.billingPeriodEnd,
        currencyCode: payload.currencyCode || 'INR',
        dueDate: payload.dueDate,
        createdBy: currentUser.userId
      },
      connection
    );

    await billingRepository.addInvoiceItem(
      {
        invoiceId: invoice.id,
        lineType: 'BASE_PLAN',
        productEntityId: null,
        description: payload.basePlanDescription || 'Base subscription fee',
        quantity: 1,
        unitPrice: payload.baseAmount,
        lineAmount: payload.baseAmount,
        metadataJson: {
          billingCycle: payload.billingCycle || 'MONTHLY'
        }
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'billing.invoice_created',
        entityType: 'INVOICE',
        entityId: String(invoice.id),
        payloadJson: {
          invoiceNumber: invoice.invoice_number
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return billingRepository.getInvoiceDetail(invoice.id);
  });
};

const addManualInvoiceItem = async (payload) => {
  return billingRepository.addInvoiceItem(payload);
};

const finalizeInvoice = async (invoiceId) => {
  const finalized = await billingRepository.finalizeInvoice(invoiceId);
  if (!finalized) {
    throw new AppError('Invoice not found or cannot be finalized.', 404, '04');
  }
  return finalized;
};

const recordPayment = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const payment = await billingRepository.recordPayment(
      {
        invoiceId: payload.invoiceId,
        tenantId: payload.tenantId,
        paymentReference: payload.paymentReference,
        amount: payload.amount,
        currencyCode: payload.currencyCode || 'INR',
        paymentMethod: payload.paymentMethod,
        paidAt: payload.paidAt,
        metadataJson: payload.metadataJson || {},
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'billing.payment_recorded',
        entityType: 'PAYMENT',
        entityId: String(payment.id),
        payloadJson: {
          invoiceId: payload.invoiceId,
          amount: payload.amount
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return payment;
  });
};

const getInvoicesByTenant = async (tenantId) => {
  return billingRepository.getInvoicesByTenant(tenantId);
};

const getInvoiceDetail = async (invoiceId) => {
  return billingRepository.getInvoiceDetail(invoiceId);
};

module.exports = {
  createInvoice,
  addManualInvoiceItem,
  finalizeInvoice,
  recordPayment,
  getInvoicesByTenant,
  getInvoiceDetail
};