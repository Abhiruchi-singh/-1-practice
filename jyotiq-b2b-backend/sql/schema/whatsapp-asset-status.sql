-- Task #27: persist per-asset (phone/WABA) restriction & ban state.
-- Meta-provided fields only — the reason is never guessed from error codes.
-- Manual fields (portfolio_status, app_status, bsh_screenshot_url) are for
-- operator-maintained data Meta does not expose via API.
CREATE TABLE IF NOT EXISTS wa_asset_status (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  phone_no_id VARCHAR(100) NOT NULL,
  waba_id VARCHAR(100) DEFAULT NULL,
  phone_number VARCHAR(30) DEFAULT NULL,
  event VARCHAR(50) NOT NULL,
  ban_state VARCHAR(50) DEFAULT NULL,
  banned_at DATETIME DEFAULT NULL,
  restriction_type VARCHAR(100) DEFAULT NULL,
  restriction_expiry DATETIME DEFAULT NULL,
  remediation_text TEXT DEFAULT NULL,
  violation_type VARCHAR(100) DEFAULT NULL,
  meta_error_codes JSON DEFAULT NULL,
  -- Operator-maintained fields (no Meta API source):
  portfolio_status VARCHAR(100) DEFAULT NULL,
  app_status VARCHAR(100) DEFAULT NULL,
  bsh_screenshot_url VARCHAR(2048) DEFAULT NULL,
  -- Task #36: per-tenant health state (poller + onboarding subscription):
  connection_state VARCHAR(30) DEFAULT NULL,   -- CONNECTED / FLAGGED / RESTRICTED / BANNED
  webhook_subscribed TINYINT(1) DEFAULT NULL,  -- 1 = verified app subscription
  quality_rating VARCHAR(20) DEFAULT NULL,     -- GREEN / YELLOW / RED
  last_health_poll_at DATETIME DEFAULT NULL,
  raw_payload JSON DEFAULT NULL,
  last_event_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wa_asset_status_phone (phone_no_id),
  KEY idx_wa_asset_status_waba (waba_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
