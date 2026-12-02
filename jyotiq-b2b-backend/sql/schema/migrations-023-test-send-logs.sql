-- ============================================================================
-- migrations-023-test-send-logs.sql
-- Task #47: Detailed WhatsApp Test Send Result & Tracking
-- Creates `aks_whatsapp_test_send_logs` table for tracking real-time status,
-- error codes, and delivery progression of campaign wizard test sends.
--
-- Safe to re-run: guarded by IF NOT EXISTS.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `aks_whatsapp_test_send_logs` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT NULL COMMENT 'Merchant user ID',
    `tenant_id` VARCHAR(100) NULL COMMENT 'Tenant client ID for multi-tenant isolation',
    `template_name` VARCHAR(200) NOT NULL COMMENT 'WhatsApp template name',
    `language_code` VARCHAR(20) DEFAULT 'en_US' COMMENT 'Language code',
    `recipient_phone` VARCHAR(50) NOT NULL COMMENT 'Recipient mobile number',
    `wamid` VARCHAR(255) NULL COMMENT 'Meta WhatsApp Message ID (wamid.HBg...)',
    `status` ENUM('QUEUED', 'ACCEPTED', 'SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL DEFAULT 'QUEUED' COMMENT 'Real-time progression status',
    `error_code` VARCHAR(50) NULL COMMENT 'Meta Cloud API error code',
    `error_title` VARCHAR(255) NULL COMMENT 'Short error title',
    `readable_error` TEXT NULL COMMENT 'Human-readable explanation of failure',
    `raw_response` JSON NULL COMMENT 'Full raw payload from Meta API or webhook',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_test_wamid` (`wamid`),
    INDEX `idx_test_user_created` (`user_id`, `created_at`),
    INDEX `idx_test_recipient` (`recipient_phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
