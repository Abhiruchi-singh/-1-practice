-- ============================================================================
-- migrations-017.sql
-- Two-phase campaign consent: contacts whose opt_in is still NULL are first
-- sent the `whatsapp_consent` template. The campaign message goes out only
-- after they approve. This table tracks every consent ask per campaign.
--
--   whatsapp_campaign_consent — one row per (campaign_id, mobile). The unique
--                               key makes "ask once per campaign" atomic and
--                               dedupes cron-tick races. State machine:
--                                 ASKED      — consent template sent, waiting
--                                 GRANTED    — contact opted in afterwards
--                                 DECLINED   — contact opted out afterwards
--                                 EXPIRED    — no reply within the wait window
--                                 ASK_FAILED — consent send itself failed
--
-- Additive only: no existing table is changed. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `whatsapp_campaign_consent` (
  `id`                  bigint NOT NULL AUTO_INCREMENT,
  `campaign_id`         bigint NOT NULL,
  `recipient_id`        bigint NULL COMMENT 'whatsapp_campaign_contacts row id (v2.0 cron path)',
  `mobile`              varchar(20) NOT NULL,
  `userid`              varchar(64) NULL,
  `consent_template`    varchar(255) NOT NULL DEFAULT 'whatsapp_consent',
  `consent_message_id`  varchar(128) NULL COMMENT 'wamid of the consent send',
  `state`               enum('ASKED','GRANTED','DECLINED','EXPIRED','ASK_FAILED') NOT NULL DEFAULT 'ASKED',
  `ask_attempts`        int NOT NULL DEFAULT 1,
  `asked_at`            datetime NOT NULL,
  `granted_at`          datetime NULL,
  `error`               varchar(500) NULL,
  `created_at`          datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_consent_campaign_mobile` (`campaign_id`, `mobile`),
  KEY `idx_consent_state` (`state`),
  KEY `idx_consent_asked_at` (`asked_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
