-- ============================================================================
-- migrations-011.sql
-- WhatsApp opt-in consent: tri-state opt_in + audit columns on aks_user_contacts.
--
-- opt_in semantics (enforced in application code):
--   NULL = unknown / contact never responded
--   1    = explicitly opted in
--   0    = explicitly opted out (STOP keyword, etc.)
--
-- Changes:
--   1. aks_user_contacts.opt_in becomes a NULL-able TINYINT (the column is
--      created if it does not exist yet, otherwise it is just relaxed to
--      allow NULL).
--   2. Adds consent audit columns if missing:
--        opt_in_at      DATETIME     when opt-in was recorded
--        opt_in_source  VARCHAR(50)  where consent came from
--        opt_out_at     DATETIME     when opt-out was recorded
--        opt_out_source VARCHAR(50)  where opt-out came from
--
-- Safe to re-run: every statement is guarded by an information_schema check.
--
-- NOTE: existing rows are NOT rewritten. Rows created while the old code
-- defaulted opt_in to 1 keep opt_in = 1. If you want to reclassify those
-- rows as "unknown", run this manually after reviewing:
--   UPDATE aks_user_contacts SET opt_in = NULL WHERE opt_in = 1;
-- ============================================================================

SET @db := DATABASE();

-- ----------------------------------------------------------------------------
-- 1) opt_in -> nullable tri-state TINYINT
-- ----------------------------------------------------------------------------
SET @has_optin := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'aks_user_contacts'
      AND COLUMN_NAME = 'opt_in'
);

SET @sql := IF(@has_optin = 0,
    'ALTER TABLE aks_user_contacts ADD COLUMN opt_in TINYINT NULL DEFAULT NULL',
    'ALTER TABLE aks_user_contacts MODIFY COLUMN opt_in TINYINT NULL DEFAULT NULL');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 2) opt_in_at
-- ----------------------------------------------------------------------------
SET @has_col := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'aks_user_contacts'
      AND COLUMN_NAME = 'opt_in_at'
);

SET @sql := IF(@has_col = 0,
    'ALTER TABLE aks_user_contacts ADD COLUMN opt_in_at DATETIME NULL',
    'SELECT 1');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 3) opt_in_source
-- ----------------------------------------------------------------------------
SET @has_col := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'aks_user_contacts'
      AND COLUMN_NAME = 'opt_in_source'
);

SET @sql := IF(@has_col = 0,
    'ALTER TABLE aks_user_contacts ADD COLUMN opt_in_source VARCHAR(50) NULL',
    'SELECT 1');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 4) opt_out_at
-- ----------------------------------------------------------------------------
SET @has_col := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'aks_user_contacts'
      AND COLUMN_NAME = 'opt_out_at'
);

SET @sql := IF(@has_col = 0,
    'ALTER TABLE aks_user_contacts ADD COLUMN opt_out_at DATETIME NULL',
    'SELECT 1');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 5) opt_out_source
-- ----------------------------------------------------------------------------
SET @has_col := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db
      AND TABLE_NAME = 'aks_user_contacts'
      AND COLUMN_NAME = 'opt_out_source'
);

SET @sql := IF(@has_col = 0,
    'ALTER TABLE aks_user_contacts ADD COLUMN opt_out_source VARCHAR(50) NULL',
    'SELECT 1');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
