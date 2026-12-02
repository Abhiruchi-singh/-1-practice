-- ============================================================================
-- migrations-021-campaign-drafts.sql
-- Task #46: Campaign Wizard Draft Auto-Save & Restoration
-- Creates `aks_campaign_drafts` table to persist in-progress wizard drafts.
--
-- Safe to re-run: guarded by IF NOT EXISTS.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `aks_campaign_drafts` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` VARCHAR(100) NOT NULL COMMENT 'Merchant user ID / us_code',
    `tenant_id` VARCHAR(100) NULL COMMENT 'Tenant client ID for multi-tenant isolation',
    `draft_data` LONGTEXT NOT NULL COMMENT 'Serialized wizard state JSON (campaign name, template, audience, variables)',
    `current_step` INT DEFAULT 1 COMMENT 'Last active step in wizard (1, 2, 3)',
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE, DELETED, ARCHIVED',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_draft_user` (`user_id`),
    INDEX `idx_draft_tenant` (`tenant_id`),
    INDEX `idx_draft_updated` (`updated_at`),
    INDEX `idx_draft_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `aks_campaign_drafts` ADD COLUMN IF NOT EXISTS `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' AFTER `current_step`;

-- Alias view for backward compatibility with queries expecting `tbl_campaign_drafts`
CREATE OR REPLACE VIEW `tbl_campaign_drafts` AS SELECT * FROM `aks_campaign_drafts`;

