// invoice.repository.js
const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const db = require('../../config/db');

// ── Generate next invoice number ──────────────────────────────────────────────
const getNextInvoiceNumber = async () => {
  const random12Digit = Math.floor(
    100000000000 + Math.random() * 900000000000
  );

  return `INV-${random12Digit}`;
};

// ── Check idempotency ─────────────────────────────────────────────────────────
const findBySource = async (sourceType, sourceId) => {
  const [[row]] = await db.query(
    `SELECT id, invoice_number, grovit_url, client_email,
            biller_name, source_ref, resent_count
     FROM invoices
     WHERE source_type = ? AND source_id = ?`,
    [sourceType, sourceId]
  );
  return row || null;
};

// ── Find by invoice DB id ─────────────────────────────────────────────────────
const findById = async (id, tenantId) => {
  const [[row]] = await db.query(
    'SELECT * FROM invoices WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );
  return row || null;
};

// ── List invoices with filters ────────────────────────────────────────────────
const listInvoices = async (tenantId, filters) => {
  const {
    status, sourceType, search, from, to,
    page = 1, limit = 20
  } = filters;

  const conditions = ['tenant_id = ?'];
  const params     = [tenantId];

  if (status)     { conditions.push('status = ?');      params.push(status); }
  if (sourceType) { conditions.push('source_type = ?'); params.push(sourceType); }
  if (from)       { conditions.push('DATE(created_at) >= ?'); params.push(from); }
  if (to)         { conditions.push('DATE(created_at) <= ?'); params.push(to); }
  if (search) {
    conditions.push('(invoice_number LIKE ? OR client_name LIKE ? OR client_email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const where  = conditions.join(' AND ');
  const offset = (Number(page) - 1) * Number(limit);

  const [[{ total }]] = await db.query(
    `SELECT COUNT(*) AS total FROM invoices WHERE ${where}`,
    params
  );

  const [rows] = await db.query(
    `SELECT id, invoice_number, source_type, source_ref,
            client_name, client_email, client_mobile,
            total_amount, currency_code, status,
            payment_method, payment_ref,
            grovit_url, sent_at, created_at
     FROM invoices
     WHERE ${where}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), offset]
  );

  return { rows, total: Number(total), page: Number(page), limit: Number(limit) };
};

// ── Insert new invoice ────────────────────────────────────────────────────────
const createInvoice = async (data) => {
  const now = new Date();
  const [result] = await db.query(
    `INSERT INTO invoices (
       invoice_number, tenant_id, subscription_id,
       source_type, source_id, source_ref,
       client_name, client_mobile, client_email, client_gstin, client_address,
       biller_name, biller_email, biller_phone, biller_address, biller_gstin,
       billing_period_start, billing_period_end,
       status, currency_code,
       subtotal_amount, tax_amount, discount_amount, total_amount,
       due_date, finalized_at, paid_at,
       payment_method, payment_ref,
       line_items, grovit_url, grovit_file_name,
       sent_to_email, sent_at,
       notes, created_by, created_at, updated_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())`,
    [
      data.invoiceNumber,
      data.tenantId,
      data.subscriptionId        || null,
      data.sourceType,
      data.sourceId,
      data.sourceRef,
      data.clientName,
      data.clientMobile          || null,
      data.clientEmail           || null,
      data.clientGstin           || null,
      data.clientAddress         || null,
      data.billerName,
      data.billerEmail           || null,
      data.billerPhone           || null,
      data.billerAddress         || null,
      data.billerGstin           || null,
      data.billingPeriodStart    || now,
      data.billingPeriodEnd      || now,
      data.status,
      data.currencyCode,
      data.subtotal,
      data.taxAmount,
      data.discountAmount,
      data.totalAmount,
      data.dueDate               || null,
      ['FINALIZED','PAID'].includes(data.status) ? now : null,
      data.status === 'PAID'     ? now : null,
      data.paymentMethod         || null,
      data.paymentRef            || null,
      JSON.stringify(data.lineItems),
      data.grovitUrl             || null,
      data.grovitFileName        || null,
      data.sendEmail ? (data.clientEmail || null) : null,
      data.sendEmail && data.clientEmail ? now : null,
      data.notes                 || null,
      data.createdBy             || null,
    ]
  );
  return result.insertId;
};

// ── Update grovit url after regeneration ─────────────────────────────────────
const updateGrovitUrl = async (id, grovitUrl, grovitFileName) => {
  await db.query(
    `UPDATE invoices SET grovit_url = ?, grovit_file_name = ?, updated_at = NOW()
     WHERE id = ?`,
    [grovitUrl, grovitFileName, id]
  );
};

// ── Update status ─────────────────────────────────────────────────────────────
const updateStatus = async (id, tenantId, status) => {
  const now = new Date();
  const extra = status === 'PAID'
    ? ', paid_at = NOW()'
    : status === 'FINALIZED'
      ? ', finalized_at = NOW()'
      : '';
  await db.query(
    `UPDATE invoices SET status = ?${extra}, updated_at = NOW()
     WHERE id = ? AND tenant_id = ?`,
    [status, id, tenantId]
  );
  return findById(id, tenantId);
};

// ── Mark email sent ───────────────────────────────────────────────────────────
const markEmailSent = async (id, email, isResend = false) => {
  if (isResend) {
    await db.query(
      `UPDATE invoices
       SET sent_to_email = ?, resent_count = resent_count + 1,
           last_resent_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [email, id]
    );
  } else {
    await db.query(
      `UPDATE invoices
       SET sent_to_email = ?, sent_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [email, id]
    );
  }
};

const getSubscriptionForInvoice = async (subscriptionId) => {
  const result = await callProcedure(
    'sp_invoice_get_subscription_details',
    [subscriptionId]
  );

  return result?.[0]?.[0] || null;
};

// ── Get addon with subscription + tenant ─────────────────────────────────────
const getAddonForInvoice = async (addonId) => {
  const result = await callProcedure(
    'sp_invoice_get_addon_details',
    [addonId]
  );

  return result?.[0]?.[0] || null;
};

const getOverageBillForInvoice = async (billId) => {
  const result = await callProcedure(
    'sp_invoice_get_overage_bill_details',
    [billId]
  );

  return {
    bill: result?.[0]?.[0] || null,
    items: result?.[1] || []
  };
};

module.exports = {
  getNextInvoiceNumber,
  findBySource,
  findById,
  listInvoices,
  createInvoice,
  updateGrovitUrl,
  updateStatus,
  markEmailSent,
  getSubscriptionForInvoice,
  getAddonForInvoice,
  getOverageBillForInvoice
};