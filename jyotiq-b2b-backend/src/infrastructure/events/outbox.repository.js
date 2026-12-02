const { query } = require('../database/mysql-client');

const fetchPendingEvents = async (limit = 50) => {
  return query(
    `SELECT * FROM outbox_events WHERE status = 'PENDING' AND available_at <= NOW() ORDER BY id ASC LIMIT ?`,
    [limit]
  );
};

const markEventProcessed = async (id) => {
  return query(
    `UPDATE outbox_events SET status = 'PROCESSED', processed_at = NOW(), updated_at = NOW() WHERE id = ?`,
    [id]
  );
};

const markEventFailed = async (id, errorMessage) => {
  return query(
    `UPDATE outbox_events SET status = 'FAILED', retry_count = retry_count + 1, error_message = ?, updated_at = NOW() WHERE id = ?`,
    [errorMessage, id]
  );
};

module.exports = {
  fetchPendingEvents,
  markEventProcessed,
  markEventFailed
};
