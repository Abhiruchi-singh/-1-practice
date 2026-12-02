CREATE TABLE IF NOT EXISTS wa_api_conversations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL UNIQUE,
  tenant_id BIGINT UNSIGNED NOT NULL,
  phone_number_id VARCHAR(100) NOT NULL,
  contact VARCHAR(30) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wa_api_conversation (tenant_id, phone_number_id, contact),
  KEY idx_wa_api_conversation_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS wa_api_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL UNIQUE,
  tenant_id BIGINT UNSIGNED NOT NULL,
  conversation_id BIGINT UNSIGNED NOT NULL,
  phone_number_id VARCHAR(100) NOT NULL,
  contact VARCHAR(30) NOT NULL,
  direction ENUM('outbound','inbound') NOT NULL,
  meta_message_id VARCHAR(255) DEFAULT NULL,
  reply_to_meta_message_id VARCHAR(255) DEFAULT NULL,
  message_type VARCHAR(30) NOT NULL DEFAULT 'text',
  content TEXT,
  status ENUM('pending','accepted','sent','delivered','read','failed','received') NOT NULL,
  status_at DATETIME DEFAULT NULL,
  error_code VARCHAR(100) DEFAULT NULL,
  error_message TEXT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wa_api_meta_message (phone_number_id, meta_message_id),
  KEY idx_wa_api_lookup (tenant_id, uuid),
  KEY idx_wa_api_conversation (conversation_id, id),
  KEY idx_wa_api_reply (phone_number_id, reply_to_meta_message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS wa_api_callbacks (
  tenant_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  callback_url VARCHAR(2048) NOT NULL,
  signing_secret VARCHAR(128) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS wa_api_deliveries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  event_id CHAR(36) NOT NULL UNIQUE,
  payload JSON NOT NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_until DATETIME DEFAULT NULL,
  delivered_at DATETIME DEFAULT NULL,
  KEY idx_wa_api_delivery (delivered_at, next_attempt_at, locked_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
