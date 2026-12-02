-- ============================================================================
-- migrations-024.sql
-- Tenant billing source: which system owns billing for a tenant.
--
--   tenants.source — 'DIRECT' (signed up on Grovit; Grovit plans/Razorpay/invoices
--                    apply, unchanged) or 'CORE' (provisioned by the Core platform;
--                    Core owns pricing, subscriptions and invoicing — Grovit only
--                    reports usage and enforces what Core allows).
--
-- The column is a writable stamp, not a one-time marker: if a direct tenant is
-- ever linked to Core later, flipping this value is the whole conversion.
--
-- Additive only. Backfill marks tenants already created by Core provisioning.
-- ============================================================================

ALTER TABLE `tenants`
    ADD COLUMN `source` VARCHAR(20) NOT NULL DEFAULT 'DIRECT'
        COMMENT 'DIRECT = billed by Grovit, CORE = billed by the Core platform'
        AFTER `status`;

UPDATE `tenants` t
JOIN `core_business_provisioning` p ON p.tenant_id = t.id
SET t.source = 'CORE';
