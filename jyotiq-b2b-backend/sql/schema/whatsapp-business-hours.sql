-- Task #65: business hours + away auto-reply settings, one row per tenant.
CREATE TABLE IF NOT EXISTS wa_business_hours (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id VARCHAR(50) NOT NULL,            -- prmoto_id / userid scope (same as other endpoints)
  away_enabled TINYINT(1) NOT NULL DEFAULT 0,
  away_message TEXT DEFAULT NULL,
  hours_json JSON DEFAULT NULL,              -- {"days":[1,2,3,4,5],"open":"09:00","close":"18:00"} (0=Sun)
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wa_business_hours_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
