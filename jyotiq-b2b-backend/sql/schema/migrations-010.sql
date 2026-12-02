-- ============================================================================
-- migrations-010.sql
-- Fix collation crash in email open/click tracking.
--
-- Problem:
--   email_campaign_recipients.tracking_token is utf8mb4_0900_ai_ci, while the
--   tracking_token parameters of sp_email_track_open / sp_email_track_click
--   are utf8mb4_unicode_ci (schema default at creation time). Comparing them
--   raises:
--       ERROR 1267 Illegal mix of collations
--       (utf8mb4_0900_ai_ci,IMPLICIT) and (utf8mb4_unicode_ci,IMPLICIT)
--   so every pixel/click hit throws inside the procedure and nothing is
--   recorded (the API still returns the GIF, so it fails silently).
--
-- Fix:
--   Align the column to the schema default collation (utf8mb4_unicode_ci).
--   Token values are random hex, so comparison semantics are unaffected.
--   The UNIQUE index on tracking_token is preserved by MODIFY COLUMN.
--
-- Safe to re-run: MODIFY COLUMN is idempotent.
-- ============================================================================

START TRANSACTION;

ALTER TABLE email_campaign_recipients
    MODIFY tracking_token VARCHAR(64)
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL;

COMMIT;
