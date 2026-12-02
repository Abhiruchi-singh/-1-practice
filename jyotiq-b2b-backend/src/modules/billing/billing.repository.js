const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createInvoice = async (payload, connection) => {
  const result = await callProcedure(
    'sp_billing_create_invoice',
    [
      payload.invoiceNumber,
      payload.tenantId,
      payload.subscriptionId,
      payload.billingPeriodStart,
      payload.billingPeriodEnd,
      payload.currencyCode,
      payload.dueDate,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const addInvoiceItem = async (payload, connection) => {
  const result = await callProcedure(
    'sp_billing_add_invoice_item',
    [
      payload.invoiceId,
      payload.lineType,
      payload.productEntityId,
      payload.description,
      payload.quantity,
      payload.unitPrice,
      payload.lineAmount,
      JSON.stringify(payload.metadataJson || {})
    ],
    connection
  );

  return result[0][0] || null;
};

const finalizeInvoice = async (invoiceId, connection) => {
  const result = await callProcedure('sp_billing_finalize_invoice', [invoiceId], connection);
  return result[0][0] || null;
};

const recordPayment = async (payload, connection) => {
  const result = await callProcedure(
    'sp_billing_record_payment',
    [
      payload.invoiceId,
      payload.tenantId,
      payload.paymentReference,
      payload.amount,
      payload.currencyCode,
      payload.paymentMethod,
      payload.paidAt,
      JSON.stringify(payload.metadataJson || {}),
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const getInvoicesByTenant = async (tenantId) => {
  const result = await callProcedure('sp_billing_get_invoices_by_tenant', [tenantId]);
  return result[0] || [];
};

const getInvoiceDetail = async (invoiceId) => {
  const result = await callProcedure('sp_billing_get_invoice_detail', [invoiceId]);
  return {
    invoice: result[0][0] || null,
    items: result[1] || [],
    payments: result[2] || []
  };
};

module.exports = {
  createInvoice,
  addInvoiceItem,
  finalizeInvoice,
  recordPayment,
  getInvoicesByTenant,
  getInvoiceDetail
};