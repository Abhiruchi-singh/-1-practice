-- ============================================================================
-- migrations-014.sql
-- "Sign in with Finance / Pandit Sathi": Grovit as a client of Core's central login.
--
--   core_account_links — one row per Core Member that has entered Grovit through Core.
--                        Links that Member to a Grovit user. Grovit-only users (who signed
--                        up on Grovit directly) never get a row and are untouched.
--   core_sso_sessions  — which Grovit sessions were started through Core, with Core's
--                        session id (sid), so Core's back-channel logout can end them and
--                        Grovit's logout can sign the person out of Core too.
--   core_sso_tickets   — one-time, 2-minute tickets that carry a finished Core sign-in from
--                        the backend callback to the frontend without putting a token in a URL.
--   core_business_provisioning — one row per Core Business that the super admin switched Grovit
--                        on for. Core pushes the Business + owner details (and the chosen plan)
--                        when the switch changes, so the Grovit user, business and plan exist
--                        before the distributor's first visit and onboarding never shows.
--
-- Additive only: no existing table is changed. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `core_account_links` (
  `id`               bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `core_member_id`   varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core Member id (id_token member_id)',
  `core_user_id`     varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core user id (id_token sub)',
  `core_business_id` varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core Business id (id_token business_id)',
  `core_domain_id`   varchar(64)  COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Finance / Pandit Sathi Domain id',
  `user_id`          bigint(20) unsigned NOT NULL COMMENT 'Grovit users.id',
  `last_login_at`    datetime DEFAULT NULL,
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_core_member` (`core_member_id`),
  KEY `idx_core_business` (`core_business_id`),
  KEY `idx_core_link_user` (`user_id`),
  CONSTRAINT `fk_core_account_links_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `core_sso_sessions` (
  `id`             bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `session_uuid`   char(36)     COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Grovit user_sessions.session_uuid',
  `sid`            varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Core login session id',
  `core_member_id` varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_token`       text         COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Sent back to Core as id_token_hint at logout',
  `created_at`     datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_core_sso_session_uuid` (`session_uuid`),
  KEY `idx_core_sso_sid` (`sid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `core_sso_tickets` (
  `id`             bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ticket_hash`    char(64)     COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'sha256 of the ticket; the ticket itself is never stored',
  `user_id`        bigint(20) unsigned NOT NULL,
  `sid`            varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL,
  `core_member_id` varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_token`       text         COLLATE utf8mb4_unicode_ci NOT NULL,
  `redirect_to`    varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `expires_at`     datetime NOT NULL,
  `used_at`        datetime DEFAULT NULL,
  `created_at`     datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_core_sso_ticket_hash` (`ticket_hash`),
  KEY `idx_core_sso_ticket_expiry` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `core_business_provisioning` (
  `id`               bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `core_business_id` varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL,
  `core_member_id`   varchar(64)  COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'The Business owner Member',
  `user_id`          bigint(20) unsigned DEFAULT NULL COMMENT 'Grovit users.id of the owner',
  `tenant_id`        bigint(20) unsigned DEFAULT NULL COMMENT 'Grovit tenants.id made for this Business',
  `enabled`          tinyint(1) NOT NULL DEFAULT 0,
  `plan_code`        varchar(50)  COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'plans.plan_code set by the super admin; NULL = no plan',
  `subscription_id`  bigint(20) unsigned DEFAULT NULL COMMENT 'The subscription this sync created (code CORE-...)',
  `version`          bigint(20) unsigned NOT NULL DEFAULT 0 COMMENT 'Core change time (µs); older pushes are ignored',
  `marketing_status` enum('PENDING','DONE','FAILED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING' COMMENT 'prmoto marketing account sign-up',
  `last_error`       varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_core_provisioning_business` (`core_business_id`),
  KEY `idx_core_provisioning_tenant` (`tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
