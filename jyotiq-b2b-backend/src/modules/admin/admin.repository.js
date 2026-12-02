const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const db = require('../../config/db');

const searchTenants = async (searchText = '') => {
  const [rows] = await db.query(
    `
    SELECT
      t.id,
      t.tenant_name,
      t.status,
      t.created_at,
      s.id AS subscription_id,
      s.subscription_code,
      s.status AS subscription_status,
      s.plan_id
    FROM tenants t
    LEFT JOIN subscriptions s
      ON s.tenant_id = t.id
     AND s.status = 'ACTIVE'
    ORDER BY t.id DESC
    LIMIT 100
  `,
    []
  );
  return rows || null;
};


const getTenantDetail = async (tenantId) => {
  const sql = `
    SELECT
      t.id,
      t.name,
      t.status,
      t.created_at,
      t.updated_at
    FROM tenants t
    WHERE t.id = ?
    LIMIT 1
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [sql, tenantId]).catch(() => null);
  return result?.[0]?.[0] || null;
};

const updateTenantStatus = async (tenantId, status, connection) => {
  const sql = `
    UPDATE tenants
    SET status = ?,
        updated_at = NOW()
    WHERE id = ?
  `;
  await callProcedure('sp_execute_dynamic_query', [sql, status, tenantId], connection).catch(() => null);

  const fetchSql = `
    SELECT id, name, status, created_at, updated_at
    FROM tenants
    WHERE id = ?
    LIMIT 1
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [fetchSql, tenantId], connection).catch(() => null);
  return result?.[0]?.[0] || null;
};

const getSubscriptionDetail = async (subscriptionId) => {
  const sql = `
    SELECT
      s.*,
      p.plan_code,
      p.plan_name,
      t.name AS tenant_name
    FROM subscriptions s
    INNER JOIN plans p ON p.id = s.plan_id
    INNER JOIN tenants t ON t.id = s.tenant_id
    WHERE s.id = ?
    LIMIT 1
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [sql, subscriptionId]).catch(() => null);
  return result?.[0]?.[0] || null;
};

const getTenantEntitlements = async (tenantId) => {
  const sql = `
    SELECT
      ses.*
    FROM subscriptions s
    INNER JOIN subscription_entitlement_snapshots ses
      ON ses.subscription_id = s.id
    WHERE s.tenant_id = ?
      AND s.status = 'ACTIVE'
    ORDER BY ses.access_type, ses.access_code
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [sql, tenantId]).catch(() => null);
  return result?.[0] || [];
};

const getTenantUsageSummary = async (tenantId) => {
  const sql = `
    SELECT
      uc.*,
      pe.entity_code,
      pe.entity_name
    FROM usage_counters uc
    INNER JOIN product_entities pe
      ON pe.id = uc.product_entity_id
    WHERE uc.tenant_id = ?
    ORDER BY uc.period_start DESC, uc.id DESC
    LIMIT 200
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [sql, tenantId]).catch(() => null);
  return result?.[0] || [];
};

const getInvoiceDetail = async (invoiceId) => {
  const invoiceSql = `
    SELECT *
    FROM invoices
    WHERE id = ?
    LIMIT 1
  `;
  const itemsSql = `
    SELECT *
    FROM invoice_items
    WHERE invoice_id = ?
    ORDER BY id ASC
  `;
  const paymentsSql = `
    SELECT *
    FROM payments
    WHERE invoice_id = ?
    ORDER BY id ASC
  `;

  const invoiceResult = await callProcedure('sp_execute_dynamic_query', [invoiceSql, invoiceId]).catch(() => null);
  const itemResult = await callProcedure('sp_execute_dynamic_query', [itemsSql, invoiceId]).catch(() => null);
  const paymentResult = await callProcedure('sp_execute_dynamic_query', [paymentsSql, invoiceId]).catch(() => null);

  return {
    invoice: invoiceResult?.[0]?.[0] || null,
    items: itemResult?.[0] || [],
    payments: paymentResult?.[0] || []
  };
};

const voidInvoice = async (invoiceId, connection) => {
  const sql = `
    UPDATE invoices
    SET status = 'VOID',
        updated_at = NOW()
    WHERE id = ?
  `;
  await callProcedure('sp_execute_dynamic_query', [sql, invoiceId], connection).catch(() => null);

  const fetchSql = `
    SELECT *
    FROM invoices
    WHERE id = ?
    LIMIT 1
  `;
  const result = await callProcedure('sp_execute_dynamic_query', [fetchSql, invoiceId], connection).catch(() => null);
  return result?.[0]?.[0] || null;
};

const getTenantPayments = async (tenantId) => {
  const sql = `
    SELECT *
    FROM pending_payments
    WHERE tenant_id = ?
    ORDER BY id DESC
    LIMIT 200`;

  const [rows] = await db.query(sql,
    [tenantId]
  );
  return rows || [];
};

const getAuditLogs = async (entityType, entityId) => {
  const sql = `
    SELECT
      al.*
    FROM audit_logs al
    WHERE (? IS NULL OR al.entity_type = ?)
      AND (? IS NULL OR al.entity_id = ?)
    ORDER BY al.id DESC
    LIMIT 200
  `;
  const result = await callProcedure(
    'sp_execute_dynamic_query',
    [sql, entityType || null, entityType || null, entityId || null, entityId || null]
  ).catch(() => null);

  return result?.[0] || [];
};

const writeAdminActionLog = async (payload, connection) => {
  const result = await callProcedure(
    'sp_admin_write_action_log',
    [
      payload.adminUserId,
      payload.actionCode,
      payload.entityType,
      payload.entityId,
      payload.tenantId || null,
      JSON.stringify(payload.beforeJson || null),
      JSON.stringify(payload.afterJson || null),
      payload.remarks || null
    ],
    connection
  ).catch(() => null);

  return result?.[0]?.[0] || null;
};

module.exports = {
  searchTenants,
  getTenantDetail,
  updateTenantStatus,
  getSubscriptionDetail,
  getTenantEntitlements,
  getTenantUsageSummary,
  getInvoiceDetail,
  voidInvoice,
  getTenantPayments,
  getAuditLogs,
  writeAdminActionLog
};