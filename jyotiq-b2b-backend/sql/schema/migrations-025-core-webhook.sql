-- ============================================================================
-- migrations-025-core-webhook.sql
-- Where each queued WhatsApp event is delivered.
--
--   wa_api_deliveries.target — 'core'   = Core's one webhook (CORE_WA_CALLBACK_URL, signed with
--                                         CORE_WA_CALLBACK_SECRET), for tenants linked to a Core
--                                         Business through core_business_provisioning;
--                              'tenant' = the tenant's own wa_api_callbacks row (PUT /:tenantId/callback);
--                              NULL     = not an event to deliver. The chatbot also writes dedup claims
--                                         into this table; they keep NULL and the dispatcher skips them.
--
-- Additive. Backfill: undelivered events already queued for a tenant callback keep going there.
-- ============================================================================

ALTER TABLE `wa_api_deliveries`
    ADD COLUMN `target` ENUM('core','tenant') NULL DEFAULT NULL
        COMMENT 'core = Core webhook, tenant = wa_api_callbacks, NULL = not delivered (e.g. chatbot dedup claims)'
        AFTER `payload`;

UPDATE `wa_api_deliveries`
   SET `target` = 'tenant'
 WHERE `delivered_at` IS NULL
   AND JSON_UNQUOTE(JSON_EXTRACT(`payload`, '$.type')) IN ('message.status', 'message.received');
