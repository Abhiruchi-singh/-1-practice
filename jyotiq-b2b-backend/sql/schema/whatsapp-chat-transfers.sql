-- Task #67: chat transfer history — one row per transfer event.
CREATE TABLE IF NOT EXISTS wa_chat_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,            -- prmoto_id / userid scope
  contact_ref VARCHAR(50) NOT NULL,          -- contact number / ref as shown in chat
  contact_name VARCHAR(120) DEFAULT NULL,
  from_user VARCHAR(50) DEFAULT NULL,        -- previous assignee (NULL = unassigned)
  to_user VARCHAR(50) NOT NULL,              -- new assignee
  note TEXT DEFAULT NULL,
  read_at DATETIME DEFAULT NULL,             -- notification: NULL until member views it
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wa_transfers_tenant_contact (tenant_id, contact_ref),
  KEY idx_wa_transfers_to_user (to_user, read_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
