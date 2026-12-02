const pool = require('../../config/db');

const getPlanById = async (planId) => {
  const [rows] = await pool.query(
    `SELECT id, plan_code, plan_name, billing_cycle, base_price, currency_code, description, status
     FROM plans
     WHERE id = ? AND status = 'ACTIVE'`,
    [planId]
  );

  return rows[0] || null;
};

module.exports = {
  getPlanById
};