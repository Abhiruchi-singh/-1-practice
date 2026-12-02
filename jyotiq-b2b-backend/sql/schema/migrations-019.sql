-- migrations-019.sql
-- AI layer for the standalone WhatsApp booking bot.
-- All changes are additive; ai stays OFF until ai_enabled is set to 1.

ALTER TABLE wa_booking_bot_config
    ADD COLUMN ai_enabled TINYINT(1) NOT NULL DEFAULT 0 AFTER enabled,
    ADD COLUMN ai_shadow  TINYINT(1) NOT NULL DEFAULT 0 AFTER ai_enabled,
    ADD COLUMN ai_faq     TEXT NULL AFTER ai_shadow;

-- ai_enabled : master per-number switch for AI answers/parsing
-- ai_shadow  : when 1, AI answers are generated + logged but the canned
--              fallback is sent instead (safe preview before going live)
-- ai_faq     : tenant's knowledge block the AI is allowed to answer from

CREATE TABLE IF NOT EXISTS wa_booking_bot_ai_logs (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    phone_number_id VARCHAR(64)  NOT NULL,
    wa_id           VARCHAR(32)  NOT NULL,
    kind            VARCHAR(20)  NOT NULL,  -- qa | qa_shadow | time_parse | intent
    prompt_text     TEXT NULL,
    response_text   TEXT NULL,
    ok              TINYINT(1)   NOT NULL DEFAULT 1,
    latency_ms      INT NULL,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_wbal_phone (phone_number_id),
    INDEX idx_wbal_wa    (wa_id),
    INDEX idx_wbal_kind  (kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
