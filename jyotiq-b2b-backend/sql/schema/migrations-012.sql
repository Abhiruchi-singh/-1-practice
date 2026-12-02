-- ============================================================================
-- migrations-012.sql
-- Messaging governance: marketing frequency cap + quiet hours.
--
--   1. aks_messaging_settings   — one row per aks_user_login.pk_user_id
--      (weekly cap, quiet-hours window, evaluation timezone)
--   2. aks_frequency_send_log   — dispatch-time decision log; this is the
--      frequency-cap counter. Written by /executeTemplate, never by Meta
--      callbacks. decision='sent' rows with cs_window_exempt=0 are the only
--      rows that count toward the cap.
--   3. whatsapp_campaign_contacts.status — append 'SKIPPED' to the ENUM so
--      capped recipients can be marked without overloading FAILED.
--
-- Safe to re-run: every statement is guarded by an information_schema check.
-- ============================================================================

SET @db := DATABASE();

-- ----------------------------------------------------------------------------
-- 1) aks_messaging_settings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `aks_messaging_settings` (
    `pk_settings_id`       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `fk_user_id`           BIGINT          NOT NULL COMMENT 'aks_user_login.pk_user_id',
    `frequency_cap_enabled` TINYINT(1)     NOT NULL DEFAULT 1,
    `weekly_limit`         TINYINT UNSIGNED NOT NULL DEFAULT 2 COMMENT '2 | 4 | 7',
    `quiet_hours_enabled`  TINYINT(1)      NOT NULL DEFAULT 0,
    `quiet_hours_start`    CHAR(5)         NOT NULL DEFAULT '21:00' COMMENT 'HH:mm in `timezone`',
    `quiet_hours_end`      CHAR(5)         NOT NULL DEFAULT '08:00' COMMENT 'HH:mm in `timezone`',
    `timezone`             VARCHAR(64)     NOT NULL DEFAULT 'Asia/Kolkata' COMMENT 'IANA TZ used to evaluate quiet hours',
    `indate`               DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `update`               DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`pk_settings_id`),
    UNIQUE KEY `uq_messaging_settings_user` (`fk_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 2) aks_frequency_send_log
--    Counter source for the marketing frequency cap and the campaign-level
--    "skipped" count. contact is always digit-normalized (E.164 without '+').
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `aks_frequency_send_log` (
    `pk_send_id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `fk_user_id`         BIGINT          NOT NULL COMMENT 'aks_user_login.pk_user_id',
    `userid`             VARCHAR(50)     NOT NULL COMMENT 'raw userid as received (us_code or pk)',
    `campaign_id`        BIGINT          NULL COMMENT 'aks_user_campaign.pk_campaign_id, NULL for non-campaign sends',
    `contact`            VARCHAR(32)     NOT NULL COMMENT 'normalized digits, no + or separators',
    `template_name`      VARCHAR(255)    NULL,
    `template_category`  VARCHAR(32)     NULL,
    `decision`           VARCHAR(16)     NOT NULL COMMENT 'sent | skipped',
    `skip_reason`        VARCHAR(64)     NULL COMMENT 'daily_cap | weekly_cap',
    `cs_window_exempt`   TINYINT(1)      NOT NULL DEFAULT 0 COMMENT '1 = sent inside open 24h customer-service window; never counts toward the cap',
    `meta_message_id`    VARCHAR(128)    NULL,
    `indate`             DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`pk_send_id`),
    KEY `idx_fsl_user_contact_time` (`fk_user_id`, `contact`, `indate`),
    KEY `idx_fsl_campaign` (`campaign_id`),
    KEY `idx_fsl_user_time` (`fk_user_id`, `indate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 3) whatsapp_campaign_contacts.status — append 'SKIPPED' to the ENUM,
--    preserving the existing values, nullability and default.
-- ----------------------------------------------------------------------------
SET @ctype := (
    SELECT COLUMN_TYPE FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'whatsapp_campaign_contacts'
      AND COLUMN_NAME = 'status'
);
SET @is_null := (
    SELECT IS_NULLABLE FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'whatsapp_campaign_contacts'
      AND COLUMN_NAME = 'status'
);
SET @dflt := (
    SELECT COLUMN_DEFAULT FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'whatsapp_campaign_contacts'
      AND COLUMN_NAME = 'status'
);

-- COLUMN_TYPE looks like: enum('PENDING','SENT','FAILED')
-- Strip the trailing ')' and append ,'SKIPPED').
-- The DEFAULT clause is only re-applied when the stored default is itself a
-- valid enum member — legacy columns with DEFAULT '' (or a value not in the
-- list) fail with #1067 "Invalid default value" if copied verbatim.
SET @sql := IF(
    @ctype IS NOT NULL
        AND LOWER(@ctype) LIKE 'enum(%'
        AND LOWER(@ctype) NOT LIKE '%''skipped''%',
    CONCAT(
        'ALTER TABLE whatsapp_campaign_contacts MODIFY COLUMN status ',
        SUBSTRING(@ctype, 1, CHAR_LENGTH(@ctype) - 1),
        ', ''SKIPPED'')',
        IF(@is_null = 'YES', ' NULL', ' NOT NULL'),
        IF(@dflt IS NULL OR @dflt = '' OR LOCATE(CONCAT('''', @dflt, ''''), @ctype) = 0,
           '',
           CONCAT(' DEFAULT ''', REPLACE(@dflt, '''', ''''''), ''''))
    ),
    'SELECT 1');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
