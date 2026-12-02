-- ============================================================================
-- migrations-013.sql
-- Meta messaging-tier usage ledger.
--
-- Meta enforces a rolling-24h cap on UNIQUE recipients a business can deliver
-- messages to OUTSIDE the 24h customer-service window. The limit is set per
-- Business Portfolio (WABA) and shared by all phone numbers in it
-- (whatsapp_business_manager_messaging_limit — TIER_250/2K/10K/100K/UNLIMITED).
--
--   aks_messaging_tier_usage — one row per (limit_scope, contact). Written ONLY
--   on Meta-accepted sends that were outside the customer-service window
--   (cs_window_exempt sends are never written). Upserted on re-send, so the
--   rolling unique-recipient count is simply:
--       COUNT(*) WHERE limit_scope = ? AND sent_at >= NOW() - INTERVAL 24 HOUR
--
-- Owned by messagingTierLimit.service.js. Written at send-acceptance time
-- inside /executeTemplate and sendTracked — never by Meta callbacks.
--
-- Safe to re-run: CREATE TABLE IF NOT EXISTS only.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `aks_messaging_tier_usage` (
    `pk_usage_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `limit_scope`      VARCHAR(64)     NOT NULL COMMENT 'business_acc_id (portfolio scope); falls back to phone_no_id when WABA id is unavailable',
    `fk_user_id`       BIGINT          NULL COMMENT 'aks_user_login.pk_user_id — observability only, not part of the key',
    `contact`          VARCHAR(32)     NOT NULL COMMENT 'normalized digits, no + or separators',
    `meta_message_id`  VARCHAR(128)    NULL COMMENT 'wamid of the last counted send',
    `sent_at`          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'last counted (business-initiated, outside-window) send',
    PRIMARY KEY (`pk_usage_id`),
    UNIQUE KEY `uq_tier_scope_contact` (`limit_scope`, `contact`),
    KEY `idx_tier_scope_time` (`limit_scope`, `sent_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
