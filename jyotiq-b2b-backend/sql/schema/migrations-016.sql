-- ============================================================================
-- migrations-016.sql
-- One-time sign-in from the Saarthi app to the Grovit app.
--
--   core_mobile_signin_tokens — the `jti` of every token POST /api/auth/core/mobile/exchange has
--                               accepted, so each token works only once. Rows are removed a day
--                               after they expire.
--
-- Additive only: no existing table is changed. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `core_mobile_signin_tokens` (
  `jti`        varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique id of the Core token',
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`jti`),
  KEY `idx_core_mobile_signin_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
