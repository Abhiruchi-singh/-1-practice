-- ============================================================================
-- migrations-018.sql
-- WhatsApp booking bot — a standalone, code-driven interactive bot that books
-- consultation slots via the existing slot-management module. It does NOT use
-- the chatbot flow builder (chatbot_flows / chatbot_nodes). A phone number is
-- routed to this bot only when a row exists here and `enabled = 1`.
--
--   wa_booking_bot_config   — one row per onboarded WhatsApp phone_number_id.
--                             Holds WHAT to book (catalog service/variant) and
--                             tenant scoping. No config row => no behaviour
--                             change for that number (routing is opt-in).
--
--   wa_booking_bot_sessions — one row per (phone_number_id, wa_id) customer
--                             conversation. `state` is the state-machine step,
--                             `data` JSON carries collected answers (goal,
--                             budget, chosen slot, mode, booking_id, ad source).
--
-- Additive only: no existing table is changed. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `wa_booking_bot_config` (
  `id`                bigint unsigned NOT NULL AUTO_INCREMENT,
  `phone_number_id`   varchar(50)  NOT NULL COMMENT 'Meta phone_number_id — routing key',
  `tenant_id`         bigint unsigned NOT NULL COMMENT 'tenants.id (e.g. 47)',
  `service_id`        bigint unsigned NOT NULL COMMENT 'catalog_services.id to book',
  `variant_id`        bigint unsigned NOT NULL COMMENT 'catalog_variants.id — drives duration',
  `interval_minutes`  int NOT NULL DEFAULT 30 COMMENT 'slot grid interval passed to sp_get_available_slots',
  `slot_days_ahead`   int NOT NULL DEFAULT 3 COMMENT 'days scanned per slot offer',
  `advisor_label`     varchar(120) NULL COMMENT 'display name, e.g. "Mr. Sandeep"',
  `business_label`    varchar(120) NULL COMMENT 'display name, e.g. "InvXpert Wealth Advisors"',
  `meeting_modes`     json NULL COMMENT 'ordered subset of ["call","meet","office"]; NULL = all three',
  `meet_link`         varchar(500) NULL COMMENT 'static join link included in reminders when mode=meet',
  `reminder_template` varchar(255) NULL COMMENT 'approved Meta template for reminders outside the 24h window',
  `enabled`           tinyint(1) NOT NULL DEFAULT 1 COMMENT '0 = instant rollback to legacy engine',
  `created_at`        datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bbc_phone` (`phone_number_id`),
  KEY `idx_bbc_tenant` (`tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wa_booking_bot_sessions` (
  `id`               bigint unsigned NOT NULL AUTO_INCREMENT,
  `phone_number_id`  varchar(50) NOT NULL,
  `wa_id`            varchar(30) NOT NULL COMMENT 'customer WhatsApp number (digits)',
  `state`            varchar(40) NOT NULL DEFAULT 'NEW',
  `data`             json NULL COMMENT '{contact_name, source, goal, budget, slot_*, mode, booking_id, reminder flags}',
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bbs_number_contact` (`phone_number_id`, `wa_id`),
  KEY `idx_bbs_state` (`state`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED — tenant 47 (astroraaga). Fill in the real ids, then uncomment.
--   phone_number_id : aks_whatsapp_credentials.phone_no_id for the tenant number
--   service_id      : catalog_services.id  -> e.g. "Free Consultation"
--   variant_id      : catalog_variants.id  -> e.g. "30 min" (duration_minutes=30)
-- Also required once in slot-management:
--   slot_resources row for the advisor, slot_schedules (working hours),
--   slot_resource_services mapping resource -> service/variant.
-- ============================================================================
-- INSERT INTO `wa_booking_bot_config`
--   (`phone_number_id`, `tenant_id`, `service_id`, `variant_id`,
--    `interval_minutes`, `advisor_label`, `business_label`, `meeting_modes`, `enabled`)
-- VALUES
--   ('<PHONE_NUMBER_ID>', 47, <SERVICE_ID>, <VARIANT_ID>,
--    30, 'Mr. Sandeep', 'InvXpert Wealth Advisors',
--    JSON_ARRAY('call','meet','office'), 1);
