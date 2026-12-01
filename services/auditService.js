const { query } = require('../config/db');

async function logAudit({ userId = null, action, entityType, entityId = null, details = null }, client = null) {
  const executor = client || { query };
  await executor.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, action, entityType, entityId ? String(entityId) : null, details ? JSON.stringify(details) : null]
  );
}

async function createNotification({ userId, title, message }, client = null) {
  const executor = client || { query };
  await executor.query(
    `INSERT INTO notifications (user_id, title, message)
     VALUES ($1, $2, $3)`,
    [userId, title, message]
  );
}

module.exports = {
  logAudit,
  createNotification,
};
