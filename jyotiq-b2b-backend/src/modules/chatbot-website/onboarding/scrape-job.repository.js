const { query } = require('../../../infrastructure/database/mysql-client');

const createJob = async (payload) => {
  const sql = `
    INSERT INTO scrape_jobs (
      uuid, tenant_id, url, status
    ) VALUES (?, ?, ?, ?)
  `;
  const params = [
    payload.uuid,
    payload.tenantId,
    payload.url,
    payload.status || 'pending'
  ];

  const result = await query(sql, params);
  return getJobById(result.insertId);
};

const getJobById = async (id) => {
  const sql = 'SELECT * FROM scrape_jobs WHERE id = ?';
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getJobByUuid = async (uuid) => {
  const sql = 'SELECT * FROM scrape_jobs WHERE uuid = ?';
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const updateJob = async (id, payload) => {
  const sql = `
    UPDATE scrape_jobs SET
      status = COALESCE(?, status),
      result = COALESCE(?, result),
      error = COALESCE(?, error),
      started_at = COALESCE(?, started_at),
      completed_at = COALESCE(?, completed_at)
    WHERE id = ?
  `;
  const params = [
    payload.status !== undefined ? payload.status : null,
    payload.result !== undefined ? (payload.result ? JSON.stringify(payload.result) : null) : null,
    payload.error !== undefined ? payload.error : null,
    payload.startedAt !== undefined ? payload.startedAt : null,
    payload.completedAt !== undefined ? payload.completedAt : null,
    id
  ];

  await query(sql, params);
  return getJobById(id);
};

const getJobCountInLastHour = async (tenantId) => {
  const sql = `
    SELECT COUNT(*) as count 
    FROM scrape_jobs 
    WHERE tenant_id = ? 
      AND created_at >= NOW() - INTERVAL 1 HOUR
  `;
  const rows = await query(sql, [tenantId]);
  return rows[0] ? rows[0].count : 0;
};

module.exports = {
  createJob,
  getJobById,
  getJobByUuid,
  updateJob,
  getJobCountInLastHour
};
