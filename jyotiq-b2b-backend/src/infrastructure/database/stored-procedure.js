const pool = require('../../config/db');

const callProcedure = async (procedureName, params = [], connection = null) => {
  const executor = connection || pool;
  const placeholders = params.map(() => '?').join(', ');
  const sql = `CALL ${procedureName}(${placeholders})`;
  const [result] = await executor.query(sql, params);
  return result;
};

module.exports = {
  callProcedure
};