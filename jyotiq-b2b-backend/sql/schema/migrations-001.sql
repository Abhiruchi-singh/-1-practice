-- ── Step 1: Drop hard subscription FK (make it nullable + polymorphic) ─────────
ALTER TABLE `invoices`
  DROP FOREIGN KEY `fk_invoices_subscription_id`;

-- ── Step 2: Make subscription_id nullable ─────────────────────────────────────
ALTER TABLE `invoices`
  MODIFY COLUMN `subscription_id` bigint(20) unsigned DEFAULT NULL;

-- ── Step 3: Add all new columns ───────────────────────────────────────────────
ALTER TABLE `invoices`
  -- Polymorphic source
  ADD COLUMN `source_type` enum(
    'SUBSCRIPTION',
    'CATALOG_ORDER',
    'ADDON_PURCHASE',
    'CHARGE',
    'BILL_PAYMENT'
  ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBSCRIPTION'
    AFTER `subscription_id`,

  ADD COLUMN `source_id`   bigint(20) unsigned NOT NULL DEFAULT 0
    AFTER `source_type`,

  ADD COLUMN `source_ref`  varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL
    COMMENT 'Human-readable ref e.g. ORD-20260101-001'
    AFTER `source_id`,

  -- Client snapshot (denormalized for archival)
  ADD COLUMN `client_name`    varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `source_ref`,
  ADD COLUMN `client_mobile`  varchar(20)  COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `client_name`,
  ADD COLUMN `client_email`   varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `client_mobile`,
  ADD COLUMN `client_gstin`   varchar(50)  COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `client_email`,
  ADD COLUMN `client_address` text         COLLATE utf8mb4_unicode_ci             AFTER `client_gstin`,

  -- Biller snapshot
  ADD COLUMN `biller_name`       varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `client_address`,
  ADD COLUMN `biller_email`      varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `biller_name`,
  ADD COLUMN `biller_phone`      varchar(20)  COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `biller_email`,
  ADD COLUMN `biller_address`    text         COLLATE utf8mb4_unicode_ci             AFTER `biller_phone`,
  ADD COLUMN `biller_gstin`      varchar(50)  COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `biller_address`,

  -- Line items JSON
  ADD COLUMN `line_items` json DEFAULT NULL
    COMMENT 'Denormalized snapshot of items at invoice time'
    AFTER `biller_gstin`,

  -- Payment info
  ADD COLUMN `payment_method` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `line_items`,
  ADD COLUMN `payment_ref`    varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL
    COMMENT 'razorpay_payment_id / txn id'
    AFTER `payment_method`,
  ADD COLUMN `paid_by_user_id` bigint(20) unsigned DEFAULT NULL AFTER `payment_ref`,

  -- Grovit PDF storage
  ADD COLUMN `grovit_url`       varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `paid_by_user_id`,
  ADD COLUMN `grovit_file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `grovit_url`,

  -- Email delivery
  ADD COLUMN `sent_to_email`  varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `grovit_file_name`,
  ADD COLUMN `sent_at`        datetime DEFAULT NULL                                  AFTER `sent_to_email`,
  ADD COLUMN `resent_count`   int NOT NULL DEFAULT 0                                 AFTER `sent_at`,
  ADD COLUMN `last_resent_at` datetime DEFAULT NULL                                  AFTER `resent_count`,

  -- Misc
  ADD COLUMN `notes` text COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `last_resent_at`,
  ADD COLUMN `meta`  json DEFAULT NULL                             AFTER `notes`;

-- ── Step 4: Backfill source_type + source_id for existing subscription rows ───
UPDATE `invoices`
SET
  `source_type` = 'SUBSCRIPTION',
  `source_id`   = `subscription_id`
WHERE `source_id` = 0;

-- ── Step 5: Re-add subscription_id FK as optional ────────────────────────────
ALTER TABLE `invoices`
  ADD CONSTRAINT `fk_invoices_subscription_id`
    FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`);

-- ── Step 6: New indexes ───────────────────────────────────────────────────────
ALTER TABLE `invoices`
  ADD UNIQUE KEY `uq_source`          (`source_type`, `source_id`),
  ADD KEY       `idx_inv_client_email`(`client_email`),
  ADD KEY       `idx_inv_source_type` (`source_type`),
  ADD KEY       `idx_inv_status`      (`status`);



  