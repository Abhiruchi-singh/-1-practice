-- ============================================================================
-- migrations-015.sql
-- Contact sync from Core (Finance / Pandit Sathi): a Business's Clients appear as contacts in the
-- owner's Grovit marketing account, and contacts that opt out in Grovit are reported back to Core.
--
--   core_contact_links — one row per Core Client synced into Grovit. Links it to the Grovit contact
--                        (aks_user_contacts.pk_contact_id). Contacts created in Grovit itself never get
--                        a row and are never touched by the sync.
--
-- Additive only: no existing table is changed. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `core_contact_links` (
  `id`               bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `core_client_id`   varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core Client id',
  `core_business_id` varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core Business id',
  `fk_user_id`       bigint DEFAULT NULL COMMENT 'aks_user_login.pk_user_id (the marketing account)',
  `contact_id`       bigint DEFAULT NULL COMMENT 'aks_user_contacts.pk_contact_id',
  `core_version`     bigint(20) unsigned NOT NULL DEFAULT 0 COMMENT 'Core change time (µs) last applied; older pushes are ignored',
  `core_tags`        text COLLATE utf8mb4_unicode_ci COMMENT 'Tags the sync added (JSON array), so they can be replaced without touching Grovit''s own',
  `status`           enum('ACTIVE','INACTIVE','DELETED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_core_contact_client` (`core_client_id`),
  KEY `idx_core_contact_business` (`core_business_id`),
  KEY `idx_core_contact_contact` (`contact_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
