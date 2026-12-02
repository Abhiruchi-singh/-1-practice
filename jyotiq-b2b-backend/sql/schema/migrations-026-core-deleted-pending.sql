-- ============================================================================
-- migrations-026-core-deleted-pending.sql
-- A Client deleted in Core no longer opts its number out (core-sso.contacts.js): its consent goes
-- back to pending, so the same person can be added again and asked for consent.
--
-- Data fix for numbers the old rule opted out (opt_out_source = 'core_deleted'): back to pending.
-- Opt-outs the person gave themselves (STOP, a No tap, an advisor's edit) have other sources and
-- are not touched. Safe to run more than once.
-- ============================================================================

UPDATE `aks_user_contacts`
   SET `opt_in` = NULL
 WHERE `opt_in` = 0
   AND `opt_out_source` = 'core_deleted';
