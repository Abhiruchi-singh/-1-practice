-- ==========================================================
-- 007_chatbot_website_schema.sql
-- Migration for chatbot-website module.
-- Matches existing architecture: BIGINT PKs, CHAR(36) UUIDs.
-- ==========================================================

-- 1. Update existing `users` table with chat agent properties
ALTER TABLE `users`
  ADD COLUMN `is_chat_agent` BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN `chat_status` VARCHAR(20) NOT NULL DEFAULT 'offline',
  ADD COLUMN `chat_last_seen_at` DATETIME DEFAULT NULL;

-- 2. Create `widgets` table
CREATE TABLE `widgets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `brand_color` VARCHAR(7) COLLATE utf8mb4_unicode_ci DEFAULT '#6366f1',
  `greeting_msg` TEXT COLLATE utf8mb4_unicode_ci,
  `fallback_msg` TEXT COLLATE utf8mb4_unicode_ci,
  `contact_phone` VARCHAR(30) COLLATE utf8mb4_unicode_ci,
  `allowed_domains` JSON,
  `auto_open_delay` INT DEFAULT 0,
  `bot_timeout_secs` INT DEFAULT 30,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_widgets_tenant_id` (`tenant_id`),
  CONSTRAINT `fk_widgets_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create `scrape_jobs` table
CREATE TABLE `scrape_jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` BIGINT UNSIGNED NOT NULL,
  `url` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `result` JSON,
  `error` TEXT COLLATE utf8mb4_unicode_ci,
  `started_at` DATETIME DEFAULT NULL,
  `completed_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_scrape_jobs_tenant_id` (`tenant_id`),
  CONSTRAINT `fk_scrape_jobs_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create `faqs` table
CREATE TABLE `faqs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` BIGINT UNSIGNED NOT NULL,
  `question` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
  `answer` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
  `keywords` JSON NOT NULL,
  `source` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT 'manual',
  `is_active` BOOLEAN DEFAULT TRUE,
  `sort_order` INT DEFAULT 0,
  `hit_count` INT DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_faqs_widget_id` (`widget_id`),
  CONSTRAINT `fk_faqs_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create `visitors` table
CREATE TABLE `visitors` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` BIGINT UNSIGNED NOT NULL,
  `fingerprint` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` VARCHAR(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` TEXT COLLATE utf8mb4_unicode_ci,
  `page_url` TEXT COLLATE utf8mb4_unicode_ci,
  `first_seen` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_visitors_widget_id` (`widget_id`),
  KEY `idx_visitors_fingerprint` (`fingerprint`),
  CONSTRAINT `fk_visitors_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Create `conversations` table
CREATE TABLE `conversations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` BIGINT UNSIGNED NOT NULL,
  `visitor_id` BIGINT UNSIGNED NOT NULL,
  `assigned_agent` BIGINT UNSIGNED DEFAULT NULL,
  `status` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT 'open',
  `handled_by` VARCHAR(10) COLLATE utf8mb4_unicode_ci DEFAULT 'bot',
  `page_url` TEXT COLLATE utf8mb4_unicode_ci,
  `referrer` TEXT COLLATE utf8mb4_unicode_ci,
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME DEFAULT NULL,
  `last_message_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_conversations_widget_id` (`widget_id`),
  KEY `fk_conversations_visitor_id` (`visitor_id`),
  KEY `fk_conversations_assigned_agent` (`assigned_agent`),
  KEY `idx_conv_status` (`status`),
  KEY `idx_conv_last_msg` (`last_message_at` DESC),
  CONSTRAINT `fk_conversations_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`),
  CONSTRAINT `fk_conversations_visitor_id` FOREIGN KEY (`visitor_id`) REFERENCES `visitors` (`id`),
  CONSTRAINT `fk_conversations_assigned_agent` FOREIGN KEY (`assigned_agent`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Create `messages` table
CREATE TABLE `messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conversation_id` BIGINT UNSIGNED NOT NULL,
  `sender_type` VARCHAR(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sender_id` BIGINT UNSIGNED DEFAULT NULL,
  `content` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT 'text',
  `attachment_url` TEXT COLLATE utf8mb4_unicode_ci,
  `match_type` VARCHAR(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `faq_id` BIGINT UNSIGNED DEFAULT NULL,
  `is_read` BOOLEAN DEFAULT FALSE,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_messages_conversation_id` (`conversation_id`),
  KEY `fk_messages_faq_id` (`faq_id`),
  KEY `idx_messages_conv_sent` (`conversation_id`, `sent_at`),
  CONSTRAINT `fk_messages_conversation_id` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_faq_id` FOREIGN KEY (`faq_id`) REFERENCES `faqs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Create `agent_conversation_events` table
CREATE TABLE `agent_conversation_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conversation_id` BIGINT UNSIGNED NOT NULL,
  `agent_id` BIGINT UNSIGNED DEFAULT NULL,
  `event_type` VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `metadata` JSON,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_events_conversation_id` (`conversation_id`),
  CONSTRAINT `fk_events_conversation_id` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
