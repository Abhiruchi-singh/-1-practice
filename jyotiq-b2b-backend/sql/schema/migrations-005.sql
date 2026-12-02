DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_public_get`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_public_get`(
  IN p_tenant_id    BIGINT,
  IN p_catalog_type VARCHAR(50),
  IN p_provider_id  BIGINT
)
BEGIN
  -- Top-level services
  SELECT
    cs.id, cs.parent_id, cs.external_id, cs.name, cs.description,
    cs.icon, cs.catalog_type, cs.mode, cs.sort_order,
    cs.discount_type, cs.discount_value, cs.discount_label, cs.status
  FROM catalog_services cs
  WHERE cs.tenant_id = p_tenant_id
    AND cs.parent_id IS NULL
    AND cs.status = 'ACTIVE'
    AND (p_catalog_type IS NULL OR cs.catalog_type = p_catalog_type)
  ORDER BY cs.sort_order ASC;

  -- All subservices for tenant
  SELECT
    cs.id, cs.parent_id, cs.external_id, cs.name, cs.description,
    cs.icon, cs.sort_order, cs.discount_type, cs.discount_value, cs.discount_label
  FROM catalog_services cs
  WHERE cs.tenant_id = p_tenant_id
    AND cs.parent_id IS NOT NULL
    AND cs.status = 'ACTIVE'
  ORDER BY cs.sort_order ASC;

  -- All active providers for tenant
  SELECT
    cp.id, cp.external_id, cp.name, cp.description, cp.profile_image, cp.meta,
    csp.service_id, csp.subservice_id, csp.sort_order AS provider_sort_order
  FROM catalog_providers cp
  JOIN catalog_service_providers csp ON csp.provider_id = cp.id
  WHERE cp.tenant_id = p_tenant_id
    AND cp.status = 'ACTIVE'
    AND csp.status = 'ACTIVE'
    AND (p_provider_id IS NULL OR cp.id = p_provider_id)
  ORDER BY csp.sort_order ASC;

  -- All active variants with effective discount resolution
  SELECT
    cv.id,
    cv.service_id,
    cv.subservice_id,
    cv.provider_id,
    cv.external_id,
    cv.name,
    cv.description,

    cv.duration_minutes,
    cv.quantity,
    cv.unit,

    cv.price,
    cv.currency_code,

    cv.discount_type,
    cv.discount_value,
    cv.discount_label,

    co.id             AS offer_id,
    co.name           AS offer_name,
    co.offer_type     AS offer_type,
    co.discount_type  AS offer_discount_type,
    co.discount_value AS offer_discount_value,
    co.applies_to     AS offer_applies_to,
    co.variant_id     AS offer_variant_id,
    co.valid_from,
    co.valid_until,

    CASE
      WHEN co.id IS NOT NULL THEN
        CASE
          WHEN co.discount_type = 'PERCENTAGE'
            THEN ROUND(cv.price - (cv.price * co.discount_value / 100), 2)
          WHEN co.discount_type = 'FLAT'
            THEN GREATEST(0, cv.price - co.discount_value)
          ELSE cv.price
        END
      ELSE
        CASE
          WHEN cv.discount_type = 'PERCENTAGE'
            THEN ROUND(cv.price - (cv.price * cv.discount_value / 100), 2)
          WHEN cv.discount_type = 'FLAT'
            THEN GREATEST(0, cv.price - cv.discount_value)
          ELSE cv.price
        END
    END AS effective_price,

    CASE
      WHEN co.id IS NOT NULL THEN co.discount_type
      ELSE cv.discount_type
    END AS applied_discount_type,

    CASE
      WHEN co.id IS NOT NULL THEN co.discount_value
      ELSE cv.discount_value
    END AS applied_discount_value,

    CASE
      WHEN co.id IS NOT NULL THEN co.name
      ELSE cv.discount_label
    END AS applied_discount_label,

    CASE
      WHEN co.id IS NOT NULL THEN 'OFFER'
      WHEN cv.discount_type IS NOT NULL AND IFNULL(cv.discount_value, 0) > 0 THEN 'VARIANT'
      ELSE 'NONE'
    END AS applied_discount_source,

    cv.payment_mode,
    cv.advance_type,
    cv.advance_value,
    cv.advance_amount,
    cv.is_advance_refundable,

    CASE
      WHEN cv.payment_mode = 'FULL_PAYMENT' THEN
        CASE
          WHEN co.id IS NOT NULL THEN
            CASE
              WHEN co.discount_type = 'PERCENTAGE'
                THEN ROUND(cv.price - (cv.price * co.discount_value / 100), 2)
              WHEN co.discount_type = 'FLAT'
                THEN GREATEST(0, cv.price - co.discount_value)
              ELSE cv.price
            END
          ELSE
            CASE
              WHEN cv.discount_type = 'PERCENTAGE'
                THEN ROUND(cv.price - (cv.price * cv.discount_value / 100), 2)
              WHEN cv.discount_type = 'FLAT'
                THEN GREATEST(0, cv.price - cv.discount_value)
              ELSE cv.price
            END
        END

      WHEN cv.payment_mode IN ('ADVANCE_ONLY', 'ADVANCE_OR_FULL')
        THEN cv.advance_amount

      ELSE 0
    END AS minimum_payable_amount,

    CASE
      WHEN cv.payment_mode = 'FULL_PAYMENT'
        THEN 0

      WHEN cv.payment_mode IN ('ADVANCE_ONLY', 'ADVANCE_OR_FULL') THEN
        GREATEST(
          0,
          (
            CASE
              WHEN co.id IS NOT NULL THEN
                CASE
                  WHEN co.discount_type = 'PERCENTAGE'
                    THEN ROUND(cv.price - (cv.price * co.discount_value / 100), 2)
                  WHEN co.discount_type = 'FLAT'
                    THEN GREATEST(0, cv.price - co.discount_value)
                  ELSE cv.price
                END
              ELSE
                CASE
                  WHEN cv.discount_type = 'PERCENTAGE'
                    THEN ROUND(cv.price - (cv.price * cv.discount_value / 100), 2)
                  WHEN cv.discount_type = 'FLAT'
                    THEN GREATEST(0, cv.price - cv.discount_value)
                  ELSE cv.price
                END
            END
          ) - cv.advance_amount
        )

      ELSE 0
    END AS balance_amount,

    cv.sort_order,
    cv.`is_addon`

  FROM catalog_variants cv

  LEFT JOIN catalog_offers co
    ON co.id = (
      SELECT co2.id
      FROM catalog_offers co2
      WHERE co2.tenant_id = cv.tenant_id
        AND co2.service_id = cv.service_id
        AND co2.status = 'ACTIVE'
        AND (co2.valid_from IS NULL OR co2.valid_from <= CURDATE())
        AND (co2.valid_until IS NULL OR co2.valid_until >= CURDATE())
        AND (
          co2.applies_to = 'ALL_VARIANTS'
          OR (co2.applies_to = 'SPECIFIC_VARIANT' AND co2.variant_id = cv.id)
        )
      ORDER BY
        CASE
          WHEN co2.applies_to = 'SPECIFIC_VARIANT' AND co2.variant_id = cv.id THEN 1
          ELSE 2
        END,
        co2.discount_value DESC,
        co2.id DESC
      LIMIT 1
    )

  WHERE cv.tenant_id = p_tenant_id
    AND cv.status = 'ACTIVE'
    AND (p_provider_id IS NULL OR cv.provider_id = p_provider_id)

  ORDER BY cv.sort_order ASC, cv.id ASC;

  -- Active offers
  SELECT
    id, service_id, offer_type, NAME, description,
    buy_quantity, get_quantity, loyalty_threshold, first_n_count,
    discount_type, discount_value, applies_to, variant_id,
    valid_from, valid_until
  FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND STATUS = 'ACTIVE'
    AND (valid_from IS NULL OR valid_from <= CURDATE())
    AND (valid_until IS NULL OR valid_until >= CURDATE());
END$$

DELIMITER ;

CREATE TABLE `tenant_schedules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `schedule_type` enum('ALL_DAYS','DAY_OF_WEEK','SPECIFIC_DATE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ALL_DAYS',
  `day_of_week` tinyint(1) DEFAULT NULL COMMENT '0=Sunday,1=Monday,...,6=Saturday',
  `specific_date` date DEFAULT NULL COMMENT 'Used when schedule_type=SPECIFIC_DATE',
  `session` enum('MORNING','AFTERNOON','EVENING','NIGHT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ts_tenant_id` (`tenant_id`),
  KEY `idx_ts_date` (`specific_date`),
  KEY `idx_ts_dow` (`day_of_week`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `slot_resources`
ADD COLUMN `use_tenant_schedule_as_default` TINYINT(1) NOT NULL DEFAULT '1'
AFTER `timezone`;


DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_get_effective_resource_working_windows`$$

CREATE PROCEDURE `sp_get_effective_resource_working_windows`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_resource_id BIGINT UNSIGNED,
  IN p_date DATE
)
BEGIN
  DECLARE v_mysql_weekday TINYINT;
  DECLARE v_day_of_week TINYINT;
  DECLARE v_use_tenant_schedule TINYINT DEFAULT 1;

  SET v_mysql_weekday = WEEKDAY(p_date);

  SET v_day_of_week = CASE
    WHEN v_mysql_weekday = 6 THEN 0
    ELSE v_mysql_weekday + 1
  END;

  SELECT COALESCE(use_tenant_schedule_as_default, 1)
  INTO v_use_tenant_schedule
  FROM slot_resources
  WHERE id = p_resource_id
    AND tenant_id = p_tenant_id
  LIMIT 1;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_best;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_best;

  CREATE TEMPORARY TABLE tmp_resource_best (
    SESSION ENUM('MORNING','AFTERNOON','EVENING','NIGHT') NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    timezone VARCHAR(50) NOT NULL,
    source_type VARCHAR(20) NOT NULL
  );

  CREATE TEMPORARY TABLE tmp_tenant_best (
    SESSION ENUM('MORNING','AFTERNOON','EVENING','NIGHT') NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    timezone VARCHAR(50) NOT NULL,
    source_type VARCHAR(20) NOT NULL
  );

  INSERT INTO tmp_resource_best (SESSION, start_time, end_time, timezone, source_type)
  SELECT
    s1.session,
    s1.start_time,
    s1.end_time,
    s1.timezone,
    'RESOURCE' AS source_type
  FROM slot_schedules s1
  INNER JOIN (
    SELECT
      s.session,
      MIN(
        CASE s.schedule_type
          WHEN 'SPECIFIC_DATE' THEN 1
          WHEN 'DAY_OF_WEEK' THEN 2
          WHEN 'ALL_DAYS' THEN 3
        END
      ) AS min_priority
    FROM slot_schedules s
    WHERE s.tenant_id = p_tenant_id
      AND s.resource_id = p_resource_id
      AND s.is_active = 1
      AND (
        (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
        OR (s.schedule_type = 'DAY_OF_WEEK' AND s.day_of_week = v_day_of_week)
        OR (s.schedule_type = 'ALL_DAYS')
      )
    GROUP BY s.session
  ) X
    ON x.session = s1.session
   AND (
      CASE s1.schedule_type
        WHEN 'SPECIFIC_DATE' THEN 1
        WHEN 'DAY_OF_WEEK' THEN 2
        WHEN 'ALL_DAYS' THEN 3
      END
   ) = x.min_priority
  WHERE s1.tenant_id = p_tenant_id
    AND s1.resource_id = p_resource_id
    AND s1.is_active = 1
    AND (
      (s1.schedule_type = 'SPECIFIC_DATE' AND s1.specific_date = p_date)
      OR (s1.schedule_type = 'DAY_OF_WEEK' AND s1.day_of_week = v_day_of_week)
      OR (s1.schedule_type = 'ALL_DAYS')
    );

  INSERT INTO tmp_tenant_best (SESSION, start_time, end_time, timezone, source_type)
  SELECT
    ts1.session,
    ts1.start_time,
    ts1.end_time,
    ts1.timezone,
    'TENANT' AS source_type
  FROM tenant_schedules ts1
  INNER JOIN (
    SELECT
      ts.session,
      MIN(
        CASE ts.schedule_type
          WHEN 'SPECIFIC_DATE' THEN 1
          WHEN 'DAY_OF_WEEK' THEN 2
          WHEN 'ALL_DAYS' THEN 3
        END
      ) AS min_priority
    FROM tenant_schedules ts
    WHERE ts.tenant_id = p_tenant_id
      AND ts.is_active = 1
      AND (
        (ts.schedule_type = 'SPECIFIC_DATE' AND ts.specific_date = p_date)
        OR (ts.schedule_type = 'DAY_OF_WEEK' AND ts.day_of_week = v_day_of_week)
        OR (ts.schedule_type = 'ALL_DAYS')
      )
    GROUP BY ts.session
  ) Y
    ON y.session = ts1.session
   AND (
      CASE ts1.schedule_type
        WHEN 'SPECIFIC_DATE' THEN 1
        WHEN 'DAY_OF_WEEK' THEN 2
        WHEN 'ALL_DAYS' THEN 3
      END
   ) = y.min_priority
  WHERE ts1.tenant_id = p_tenant_id
    AND ts1.is_active = 1
    AND (
      (ts1.schedule_type = 'SPECIFIC_DATE' AND ts1.specific_date = p_date)
      OR (ts1.schedule_type = 'DAY_OF_WEEK' AND ts1.day_of_week = v_day_of_week)
      OR (ts1.schedule_type = 'ALL_DAYS')
    );

  SELECT
    final_data.session,
    final_data.start_time,
    final_data.end_time,
    final_data.timezone,
    final_data.source_type,
    CASE
      WHEN EXISTS (
        SELECT 1
        FROM slot_overrides so
        WHERE so.tenant_id = p_tenant_id
          AND so.resource_id = p_resource_id
          AND so.override_date = p_date
          AND (
            so.start_time IS NULL
            OR (so.start_time <= final_data.start_time AND so.end_time >= final_data.end_time)
          )
      ) THEN 1 ELSE 0
    END AS is_fully_blocked
  FROM (
    SELECT
      rb.session,
      rb.start_time,
      rb.end_time,
      rb.timezone,
      rb.source_type
    FROM tmp_resource_best rb

    UNION ALL

    SELECT
      tb.session,
      tb.start_time,
      tb.end_time,
      tb.timezone,
      tb.source_type
    FROM tmp_tenant_best tb
    WHERE v_use_tenant_schedule = 1
      AND NOT EXISTS (
        SELECT 1
        FROM tmp_resource_best rb2
        WHERE rb2.session = tb.session
      )
  ) final_data
  ORDER BY FIELD(final_data.session, 'MORNING','AFTERNOON','EVENING','NIGHT'), final_data.start_time;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_best;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_best;
END$$

DELIMITER ;

CREATE TABLE `tenant_schedule_overrides` (
  `id`              BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `tenant_id`       BIGINT(20) UNSIGNED NOT NULL,
  `override_date`   DATE NOT NULL,
  `override_type`   ENUM('FULL_DAY_CLOSED', 'HALF_DAY_CLOSED', 'CUSTOM_HOURS') 
                    COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FULL_DAY_CLOSED'
                    COMMENT 'FULL_DAY_CLOSED = entire day shut, HALF_DAY_CLOSED = start_time to end_time blocked, CUSTOM_HOURS = override working window for that day',
  `start_time`      TIME DEFAULT NULL 
                    COMMENT 'NULL = full day. For HALF_DAY_CLOSED: blocked FROM this time. For CUSTOM_HOURS: open FROM this time.',
  `end_time`        TIME DEFAULT NULL 
                    COMMENT 'NULL = full day. For HALF_DAY_CLOSED: blocked UNTIL this time. For CUSTOM_HOURS: open UNTIL this time.',
  `reason`          VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `label`           VARCHAR(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL 
                    COMMENT 'e.g. "Diwali Holiday", "Staff Training", "Emergency Closure"',
  `timezone`        VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC',
  `created_by`      BIGINT(20) UNSIGNED DEFAULT NULL,
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tso_tenant_id`     (`tenant_id`),
  KEY `idx_tso_override_date` (`override_date`),
  UNIQUE KEY `uq_tenant_override_date` (`tenant_id`, `override_date`, `override_type`, `start_time`, `end_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$

CREATE PROCEDURE `sp_upsert_tenant_schedule_override`(
  IN  p_tenant_id      BIGINT UNSIGNED,
  IN  p_override_date  DATE,
  IN  p_override_type  VARCHAR(30),
  IN  p_start_time     TIME,
  IN  p_end_time       TIME,
  IN  p_reason         VARCHAR(500),
  IN  p_label          VARCHAR(200),
  IN  p_timezone       VARCHAR(50),
  IN  p_created_by     BIGINT UNSIGNED,
  OUT p_result         VARCHAR(50),
  OUT p_override_id    BIGINT UNSIGNED
)
sp_label: BEGIN                         -- ← label goes HERE on the BEGIN line
  DECLARE v_existing_id    BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_fullday_exists TINYINT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_result     = 'ERROR';
    SET p_override_id = NULL;
  END;

  START TRANSACTION;

  -- If adding FULL_DAY_CLOSED, remove all partial overrides for that date first
  IF p_override_type = 'FULL_DAY_CLOSED' THEN
    DELETE FROM tenant_schedule_overrides
    WHERE tenant_id    = p_tenant_id
      AND override_date = p_override_date
      AND override_type != 'FULL_DAY_CLOSED';
  END IF;

  -- If adding partial override, check if full-day closed already exists
  IF p_override_type != 'FULL_DAY_CLOSED' THEN
    SELECT COUNT(*) INTO v_fullday_exists
    FROM tenant_schedule_overrides
    WHERE tenant_id    = p_tenant_id
      AND override_date = p_override_date
      AND override_type = 'FULL_DAY_CLOSED';

    IF v_fullday_exists > 0 THEN
      SET p_result     = 'FULL_DAY_OVERRIDE_EXISTS';
      SET p_override_id = NULL;
      ROLLBACK;
      LEAVE sp_label;                   -- ← now matches the label above
    END IF;
  END IF;

  -- Check if identical record exists (upsert)
  SELECT id INTO v_existing_id
  FROM tenant_schedule_overrides
  WHERE tenant_id     = p_tenant_id
    AND override_date = p_override_date
    AND override_type = p_override_type
    AND (start_time   = p_start_time OR (start_time IS NULL AND p_start_time IS NULL))
    AND (end_time     = p_end_time   OR (end_time   IS NULL AND p_end_time   IS NULL))
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    UPDATE tenant_schedule_overrides
    SET reason     = p_reason,
        label      = p_label,
        timezone   = p_timezone,
        updated_at = NOW()
    WHERE id = v_existing_id;
    SET p_override_id = v_existing_id;
    SET p_result      = 'UPDATED';
  ELSE
    INSERT INTO tenant_schedule_overrides
      (tenant_id, override_date, override_type, start_time, end_time,
       reason, label, timezone, created_by)
    VALUES
      (p_tenant_id, p_override_date, p_override_type, p_start_time, p_end_time,
       p_reason, p_label, p_timezone, p_created_by);
    SET p_override_id = LAST_INSERT_ID();
    SET p_result      = 'CREATED';
  END IF;

  COMMIT;

END sp_label$$                          -- ← optional but clean to close with label too

DELIMITER ;


-- ============================================================
-- SP 2: sp_get_tenant_overrides
-- Fetch all overrides for a tenant in a date range.
-- Used by calendar view and availability checks.
-- ============================================================
CREATE PROCEDURE `sp_get_tenant_overrides`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_date_from   DATE,
  IN p_date_to     DATE,
  IN p_override_type VARCHAR(30)  -- NULL = all types
)
BEGIN
  SELECT
    id,
    tenant_id,
    override_date,
    override_type,
    start_time,
    end_time,
    reason,
    label,
    timezone,
    created_by,
    created_at,
    updated_at
  FROM tenant_schedule_overrides
  WHERE tenant_id = p_tenant_id
    AND override_date BETWEEN p_date_from AND p_date_to
    AND (p_override_type IS NULL OR override_type = p_override_type)
  ORDER BY override_date ASC, start_time ASC;
END$$


-- ============================================================
-- SP 3: sp_check_tenant_availability_for_date
-- Returns whether a tenant is open/closed for a given date,
-- and returns any partial blocked windows.
-- Used internally before serving available slots.
-- ============================================================
CREATE PROCEDURE `sp_check_tenant_availability_for_date`(
  IN p_tenant_id  BIGINT UNSIGNED,
  IN p_date       DATE
)
BEGIN
  SELECT
    override_date,
    override_type,
    start_time,
    end_time,
    reason,
    label,
    CASE
      WHEN override_type = 'FULL_DAY_CLOSED' THEN 1
      ELSE 0
    END AS is_full_day_closed
  FROM tenant_schedule_overrides
  WHERE tenant_id    = p_tenant_id
    AND override_date = p_date
  ORDER BY override_type, start_time;
END$$


-- ============================================================
-- SP 4: sp_bulk_create_tenant_overrides
-- Bulk-create overrides for multiple dates (e.g., national
-- holidays list for the year).
-- ============================================================
CREATE PROCEDURE `sp_bulk_create_tenant_overrides`(
  IN p_tenant_id      BIGINT UNSIGNED,
  IN p_dates_json     JSON,    -- ["2026-12-25","2026-12-26","2027-01-01"]
  IN p_override_type  VARCHAR(30),
  IN p_start_time     TIME,
  IN p_end_time       TIME,
  IN p_reason         VARCHAR(500),
  IN p_label          VARCHAR(200),
  IN p_timezone       VARCHAR(50),
  IN p_created_by     BIGINT UNSIGNED,
  OUT p_inserted_count INT
)
BEGIN
  DECLARE v_i       INT DEFAULT 0;
  DECLARE v_len     INT DEFAULT JSON_LENGTH(p_dates_json);
  DECLARE v_date    DATE;
  DECLARE v_count   INT DEFAULT 0;

  WHILE v_i < v_len DO
    SET v_date = JSON_UNQUOTE(JSON_EXTRACT(p_dates_json, CONCAT('$[', v_i, ']')));

    INSERT IGNORE INTO tenant_schedule_overrides
      (tenant_id, override_date, override_type, start_time, end_time,
       reason, label, timezone, created_by)
    VALUES
      (p_tenant_id, v_date, p_override_type, p_start_time, p_end_time,
       p_reason, p_label, p_timezone, p_created_by);

    IF ROW_COUNT() > 0 THEN
      SET v_count = v_count + 1;
    END IF;

    SET v_i = v_i + 1;
  END WHILE;

  SET p_inserted_count = v_count;
END$$


DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_variant_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_create`(
  IN p_tenant_id        BIGINT,
  IN p_service_id       BIGINT,
  IN p_provider_id      BIGINT,
  IN p_external_id      VARCHAR(255),
  IN p_name             VARCHAR(200),
  IN p_description      TEXT,
  IN p_duration_minutes INT,
  IN p_quantity         DECIMAL(10,2),
  IN p_unit             VARCHAR(50),
  IN p_price            DECIMAL(10,2),
  IN p_currency_code    VARCHAR(10),
  IN p_discount_type    VARCHAR(20),
  IN p_discount_value   DECIMAL(10,2),
  IN p_discount_label   VARCHAR(100),
  IN p_sort_order       INT,
  IN p_created_by       BIGINT,
  IN p_is_addon       BIGINT
)
BEGIN
  INSERT INTO catalog_variants (
    tenant_id, service_id, provider_id, external_id, NAME, description,
    duration_minutes, quantity, unit, price, currency_code,
    discount_type, discount_value, discount_label, sort_order, created_by , `is_addon`
  ) VALUES (
    p_tenant_id, p_service_id, p_provider_id, p_external_id, p_name, p_description,
    p_duration_minutes, p_quantity, p_unit, p_price, p_currency_code,
    p_discount_type, p_discount_value, p_discount_label, p_sort_order, p_created_by , p_is_addon
  );
  SELECT * FROM catalog_variants WHERE id = LAST_INSERT_ID();
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_variant_update`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_update`(
  IN p_id             BIGINT,
  IN p_name           VARCHAR(200),
  IN p_description    TEXT,
  IN p_duration_minutes INT,
  IN p_quantity       DECIMAL(10,2),
  IN p_unit           VARCHAR(50),
  IN p_price          DECIMAL(10,2),
  IN p_discount_type  VARCHAR(20),
  IN p_discount_value DECIMAL(10,2),
  IN p_discount_label VARCHAR(100),
  IN p_sort_order     INT,
  IN p_status         VARCHAR(20),
  IN p_is_addon  BIGINT
)
BEGIN
  UPDATE catalog_variants
  SET NAME = p_name, description = p_description,
      duration_minutes = p_duration_minutes, quantity = p_quantity,
      unit = p_unit, price = p_price, discount_type = p_discount_type,
      discount_value = p_discount_value, discount_label = p_discount_label,
      sort_order = p_sort_order, `status` = p_status,
      `is_addon` = COALESCE(p_is_addon,`is_addon`)
  WHERE id = p_id;
  SELECT * FROM catalog_variants WHERE id = p_id;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_get_available_slots`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_available_slots`(
  IN p_tenant_id              BIGINT UNSIGNED,
  IN p_service_id             BIGINT UNSIGNED,
  IN p_variant_ids_json       JSON,
  IN p_date                   DATE,
  IN p_slot_interval_minutes  INT
)
sp_label: BEGIN
  DECLARE v_total_duration INT DEFAULT 0;
  DECLARE v_dow            TINYINT DEFAULT WEEKDAY(p_date);

  SELECT COALESCE(SUM(cv.duration_minutes), 0)
    INTO v_total_duration
  FROM catalog_variants cv
  WHERE cv.service_id = p_service_id
    AND JSON_CONTAINS(p_variant_ids_json, CAST(cv.id AS JSON));

  IF v_total_duration = 0 THEN
    SELECT 'ERROR' AS result_type, 'No valid variants or zero duration' AS message;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  CREATE TEMPORARY TABLE tmp_capable_resources AS
  SELECT DISTINCT
    sr.id    AS resource_id,
    sr.name  AS resource_name,
    sr.color
  FROM slot_resources sr
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status    = 'ACTIVE'
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.resource_id = sr.id
        AND srs.service_id  = p_service_id
        AND (
          srs.variant_id IS NULL
          OR JSON_CONTAINS(p_variant_ids_json, CAST(srs.variant_id AS JSON))
        )
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
  CREATE TEMPORARY TABLE tmp_tenant_schedules (
    SESSION    VARCHAR(20),
    start_time TIME,
    end_time   TIME,
    priority   TINYINT
  );

  INSERT INTO tmp_tenant_schedules (SESSION, start_time, end_time, priority)
  SELECT
    s.session,
    s.start_time,
    s.end_time,
    CASE s.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK'   THEN 2
      WHEN 'ALL_DAYS'      THEN 3
    END AS priority
  FROM tenant_schedules s
  WHERE s.tenant_id = p_tenant_id
    AND s.is_active = 1
    AND (
      (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
      OR (s.schedule_type = 'DAY_OF_WEEK' AND s.day_of_week = v_dow)
      OR (s.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  CREATE TEMPORARY TABLE tmp_tenant_windows AS
  SELECT a.session, a.start_time, a.end_time
  FROM tmp_tenant_schedules a
  WHERE a.priority = (
    SELECT MIN(b.priority)
    FROM tmp_tenant_schedules b
    WHERE b.session = a.session
  );

  IF EXISTS (
    SELECT 1
    FROM tenant_schedule_overrides tso
    WHERE tso.tenant_id = p_tenant_id
      AND tso.override_date = p_date
      AND tso.override_type = 'FULL_DAY_CLOSED'
  ) THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    SELECT
      NULL AS resource_id,
      NULL AS resource_name,
      NULL AS resource_color,
      NULL AS SESSION,
      NULL AS window_start,
      NULL AS window_end,
      v_total_duration AS required_duration_minutes,
      JSON_ARRAY() AS busy_blocks,
      'TENANT_FULL_DAY_CLOSED' AS result_type;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_busy_blocks;
  CREATE TEMPORARY TABLE tmp_tenant_busy_blocks AS
  SELECT
    tso.start_time AS busy_start,
    tso.end_time   AS busy_end
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type IN ('HALF_DAY_CLOSED', 'CUSTOM_HOURS')
    AND tso.start_time IS NOT NULL
    AND tso.end_time IS NOT NULL
    AND tso.start_time < tso.end_time;

  DROP TEMPORARY TABLE IF EXISTS tmp_all_schedules;
  CREATE TEMPORARY TABLE tmp_all_schedules (
    resource_id  BIGINT UNSIGNED,
    SESSION      VARCHAR(20),
    start_time   TIME,
    end_time     TIME,
    priority     TINYINT
  );

  INSERT INTO tmp_all_schedules (resource_id, SESSION, start_time, end_time, priority)
  SELECT
    s.resource_id,
    s.session,
    s.start_time,
    s.end_time,
    CASE s.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK'   THEN 2
      WHEN 'ALL_DAYS'      THEN 3
    END AS priority
  FROM slot_schedules s
  JOIN tmp_capable_resources cr ON cr.resource_id = s.resource_id
  WHERE s.tenant_id = p_tenant_id
    AND s.is_active = 1
    AND (
      (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
      OR (s.schedule_type = 'DAY_OF_WEEK' AND s.day_of_week = v_dow)
      OR (s.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  CREATE TEMPORARY TABLE tmp_resource_windows AS
  SELECT a.resource_id, a.session, a.start_time, a.end_time
  FROM tmp_all_schedules a
  WHERE a.priority = (
    SELECT MIN(b.priority)
    FROM tmp_all_schedules b
    WHERE b.resource_id = a.resource_id
      AND b.session = a.session
  )
  AND NOT EXISTS (
    SELECT 1
    FROM slot_overrides so
    WHERE so.tenant_id    = p_tenant_id
      AND so.resource_id  = a.resource_id
      AND so.override_date = p_date
      AND so.start_time IS NULL
  );

  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  CREATE TEMPORARY TABLE tmp_effective_windows AS
  SELECT
    rw.resource_id,
    rw.session,
    GREATEST(
      TIME_TO_SEC(rw.start_time),
      IFNULL(
        (SELECT MIN(TIME_TO_SEC(tw.start_time))
         FROM tmp_tenant_windows tw
         WHERE tw.session = rw.session),
        TIME_TO_SEC(rw.start_time)
      )
    ) AS start_sec,
    LEAST(
      TIME_TO_SEC(rw.end_time),
      IFNULL(
        (SELECT MAX(TIME_TO_SEC(tw.end_time))
         FROM tmp_tenant_windows tw
         WHERE tw.session = rw.session),
        TIME_TO_SEC(rw.end_time)
      )
    ) AS end_sec
  FROM tmp_resource_windows rw
  WHERE EXISTS (
    SELECT 1
    FROM tmp_tenant_windows tw
    WHERE tw.session = rw.session
  );

  DELETE FROM tmp_effective_windows
  WHERE start_sec >= end_sec;

  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;
  CREATE TEMPORARY TABLE tmp_busy_blocks AS
  SELECT
    sb.resource_id,
    sb.start_time AS busy_start,
    sb.end_time   AS busy_end
  FROM slot_bookings sb
  WHERE sb.tenant_id    = p_tenant_id
    AND sb.booking_date = p_date
    AND sb.status NOT IN ('CANCELLED')

  UNION ALL

  SELECT
    so.resource_id,
    so.start_time AS busy_start,
    so.end_time   AS busy_end
  FROM slot_overrides so
  WHERE so.tenant_id     = p_tenant_id
    AND so.override_date = p_date
    AND so.start_time IS NOT NULL
    AND so.end_time IS NOT NULL

  UNION ALL

  SELECT
    -1 AS resource_id,
    tso.start_time AS busy_start,
    tso.end_time   AS busy_end
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id     = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type IN ('HALF_DAY_CLOSED', 'CUSTOM_HOURS')
    AND tso.start_time IS NOT NULL
    AND tso.end_time IS NOT NULL;

  SELECT
    ew.resource_id,
    cr.resource_name,
    cr.color AS resource_color,
    ew.session,
    SEC_TO_TIME(ew.start_sec) AS window_start,
    SEC_TO_TIME(ew.end_sec)   AS window_end,
    v_total_duration AS required_duration_minutes,
    (
      SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
          'start', DATE_FORMAT(bb.busy_start, '%H:%i'),
          'end',   DATE_FORMAT(bb.busy_end,   '%H:%i')
        )
      )
      FROM tmp_busy_blocks bb
      WHERE (bb.resource_id = ew.resource_id OR bb.resource_id = -1)
        AND bb.busy_start < SEC_TO_TIME(ew.end_sec)
        AND bb.busy_end   > SEC_TO_TIME(ew.start_sec)
    ) AS busy_blocks
  FROM tmp_effective_windows ew
  JOIN tmp_capable_resources cr ON cr.resource_id = ew.resource_id
  ORDER BY ew.resource_id, ew.start_sec;

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_busy_blocks;
  DROP TEMPORARY TABLE IF EXISTS tmp_all_schedules;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;

END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_get_available_slots`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_available_slots`(
  IN p_tenant_id              BIGINT UNSIGNED,
  IN p_service_id             BIGINT UNSIGNED,
  IN p_variant_ids_json       JSON,
  IN p_date                   DATE,
  IN p_slot_interval_minutes  INT
)
sp_label: BEGIN
  DECLARE v_total_duration INT DEFAULT 0;
  DECLARE v_dow            TINYINT DEFAULT WEEKDAY(p_date);

  SELECT COALESCE(SUM(cv.duration_minutes), 0)
    INTO v_total_duration
  FROM catalog_variants cv
  WHERE cv.service_id = p_service_id
    AND JSON_CONTAINS(p_variant_ids_json, CAST(cv.id AS JSON));

  IF v_total_duration = 0 THEN
    SELECT 'ERROR' AS result_type, 'No valid variants or zero duration' AS message;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  CREATE TEMPORARY TABLE tmp_capable_resources AS
  SELECT DISTINCT
    sr.id    AS resource_id,
    sr.name  AS resource_name,
    sr.color
  FROM slot_resources sr
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status = 'ACTIVE'
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.resource_id = sr.id
        AND srs.service_id = p_service_id
        AND (
          srs.variant_id IS NULL
          OR JSON_CONTAINS(p_variant_ids_json, CAST(srs.variant_id AS JSON))
        )
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
  CREATE TEMPORARY TABLE tmp_tenant_schedules (
    session    VARCHAR(20),
    start_time TIME,
    end_time   TIME,
    priority   TINYINT
  );

  INSERT INTO tmp_tenant_schedules (session, start_time, end_time, priority)
  SELECT
    s.session,
    s.start_time,
    s.end_time,
    CASE s.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK'   THEN 2
      WHEN 'ALL_DAYS'      THEN 3
    END AS priority
  FROM tenant_schedules s
  WHERE s.tenant_id = p_tenant_id
    AND s.is_active = 1
    AND (
      (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
      OR (s.schedule_type = 'DAY_OF_WEEK' AND s.day_of_week = v_dow)
      OR (s.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedule_priority;
  CREATE TEMPORARY TABLE tmp_tenant_schedule_priority AS
  SELECT
    session,
    MIN(priority) AS min_priority
  FROM tmp_tenant_schedules
  GROUP BY session;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  CREATE TEMPORARY TABLE tmp_tenant_windows AS
  SELECT
    ts.session,
    ts.start_time,
    ts.end_time
  FROM tmp_tenant_schedules ts
  JOIN tmp_tenant_schedule_priority tp
    ON tp.session = ts.session
   AND tp.min_priority = ts.priority;

  IF EXISTS (
    SELECT 1
    FROM tenant_schedule_overrides tso
    WHERE tso.tenant_id = p_tenant_id
      AND tso.override_date = p_date
      AND tso.override_type = 'FULL_DAY_CLOSED'
  ) THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedule_priority;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;

    SELECT
      NULL AS resource_id,
      NULL AS resource_name,
      NULL AS resource_color,
      NULL AS session,
      NULL AS window_start,
      NULL AS window_end,
      v_total_duration AS required_duration_minutes,
      JSON_ARRAY() AS busy_blocks,
      'TENANT_FULL_DAY_CLOSED' AS result_type;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_all_schedules;
  CREATE TEMPORARY TABLE tmp_all_schedules (
    resource_id BIGINT UNSIGNED,
    session     VARCHAR(20),
    start_time  TIME,
    end_time    TIME,
    priority    TINYINT
  );

  INSERT INTO tmp_all_schedules (resource_id, session, start_time, end_time, priority)
  SELECT
    s.resource_id,
    s.session,
    s.start_time,
    s.end_time,
    CASE s.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK'   THEN 2
      WHEN 'ALL_DAYS'      THEN 3
    END AS priority
  FROM slot_schedules s
  JOIN tmp_capable_resources cr
    ON cr.resource_id = s.resource_id
  WHERE s.tenant_id = p_tenant_id
    AND s.is_active = 1
    AND (
      (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
      OR (s.schedule_type = 'DAY_OF_WEEK' AND s.day_of_week = v_dow)
      OR (s.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_schedule_priority;
  CREATE TEMPORARY TABLE tmp_resource_schedule_priority AS
  SELECT
    resource_id,
    session,
    MIN(priority) AS min_priority
  FROM tmp_all_schedules
  GROUP BY resource_id, session;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  CREATE TEMPORARY TABLE tmp_resource_windows AS
  SELECT
    a.resource_id,
    a.session,
    a.start_time,
    a.end_time
  FROM tmp_all_schedules a
  JOIN tmp_resource_schedule_priority p
    ON p.resource_id = a.resource_id
   AND p.session = a.session
   AND p.min_priority = a.priority
  WHERE NOT EXISTS (
    SELECT 1
    FROM slot_overrides so
    WHERE so.tenant_id = p_tenant_id
      AND so.resource_id = a.resource_id
      AND so.override_date = p_date
      AND so.start_time IS NULL
  );

  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  CREATE TEMPORARY TABLE tmp_effective_windows AS
  SELECT
    rw.resource_id,
    rw.session,
    GREATEST(TIME_TO_SEC(rw.start_time), TIME_TO_SEC(tw.start_time)) AS start_sec,
    LEAST(TIME_TO_SEC(rw.end_time), TIME_TO_SEC(tw.end_time)) AS end_sec
  FROM tmp_resource_windows rw
  JOIN tmp_tenant_windows tw
    ON tw.session = rw.session
  WHERE TIME_TO_SEC(rw.start_time) < TIME_TO_SEC(tw.end_time)
    AND TIME_TO_SEC(rw.end_time) > TIME_TO_SEC(tw.start_time);

  DELETE FROM tmp_effective_windows
  WHERE start_sec >= end_sec;

  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;
  CREATE TEMPORARY TABLE tmp_busy_blocks AS
  SELECT
    sb.resource_id,
    sb.start_time AS busy_start,
    sb.end_time   AS busy_end
  FROM slot_bookings sb
  WHERE sb.tenant_id = p_tenant_id
    AND sb.booking_date = p_date
    AND sb.status NOT IN ('CANCELLED')

  UNION ALL

  SELECT
    so.resource_id,
    so.start_time AS busy_start,
    so.end_time   AS busy_end
  FROM slot_overrides so
  WHERE so.tenant_id = p_tenant_id
    AND so.override_date = p_date
    AND so.start_time IS NOT NULL
    AND so.end_time IS NOT NULL

  UNION ALL

  SELECT
    0 AS resource_id,
    tso.start_time AS busy_start,
    tso.end_time   AS busy_end
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'HALF_DAY_CLOSED'
    AND tso.start_time IS NOT NULL
    AND tso.end_time IS NOT NULL;

  SELECT
    ew.resource_id,
    cr.resource_name,
    cr.color AS resource_color,
    ew.session,
    SEC_TO_TIME(ew.start_sec) AS window_start,
    SEC_TO_TIME(ew.end_sec)   AS window_end,
    v_total_duration AS required_duration_minutes,
    (
      SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
          'start', DATE_FORMAT(bb.busy_start, '%H:%i'),
          'end', DATE_FORMAT(bb.busy_end, '%H:%i')
        )
      )
      FROM tmp_busy_blocks bb
      WHERE (bb.resource_id = ew.resource_id OR bb.resource_id = 0)
        AND bb.busy_start < SEC_TO_TIME(ew.end_sec)
        AND bb.busy_end > SEC_TO_TIME(ew.start_sec)
    ) AS busy_blocks
  FROM tmp_effective_windows ew
  JOIN tmp_capable_resources cr
    ON cr.resource_id = ew.resource_id
  ORDER BY ew.resource_id, ew.start_sec;

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedules;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_schedule_priority;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_all_schedules;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_schedule_priority;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_update_status`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_update_status`(
  IN p_id           BIGINT,
  IN p_order_status VARCHAR(30),
  IN p_payment_status VARCHAR(20),
  IN p_razorpay_order_id   VARCHAR(255),
  IN p_razorpay_payment_id VARCHAR(255),
  IN p_amount_paid DECIMAL(28,6),
  IN p_payment_method VARCHAR(200)
)
BEGIN

   
   DECLARE v_tenant_id , v_service_id VARCHAR(200);
	
   DECLARE v_marketing_id , v_service_name , v_payment_stage  VARCHAR(200);
   
   DECLARE v_total_amount  DECIMAL(28,6);
   
   SELECT `tenant_id` , `service_id` ,  `total_amount`
   INTO v_tenant_id , v_service_id , v_total_amount
   FROM `catalog_orders` WHERE id = p_id LIMIT 1;
   
   SELECT `name` INTO v_service_name FROM `catalog_services` WHERE `id` = v_service_id LIMIT 1;
   
   SELECT `prmoto_id` INTO v_marketing_id FROM `tenants` WHERE `id` = v_tenant_id LIMIT 1;
   
   SET v_payment_stage = 'UNPAID';
   
   IF(p_amount_paid<v_total_amount) THEN
	SET v_payment_stage = 'ADVANCE_PAID';
	SET p_payment_status = 'PARTIAL';
   ELSEIF(p_amount_paid >= v_total_amount) THEN
	SET v_payment_stage = 'FULLY_PAID';
   END IF;
   
  UPDATE catalog_orders
  SET
    order_status   = COALESCE(p_order_status, order_status),
    payment_status = COALESCE(p_payment_status, payment_status),
    razorpay_order_id   = COALESCE(p_razorpay_order_id, razorpay_order_id),
    razorpay_payment_id = COALESCE(p_razorpay_payment_id, razorpay_payment_id),
    `payment_stage` = COALESCE(v_payment_stage,payment_stage) ,
    `balance_amount` = COALESCE((v_total_amount-p_amount_paid),balance_amount),
    `payment_method` = COALESCE(p_payment_method,`payment_method`)
  WHERE id = p_id;
  
  SELECT * , v_service_name AS 'service_name' , v_marketing_id AS 'prmoto_id' , DATE_FORMAT(scheduled_date, '%Y-%m-%d') AS 'scheduled_date'
  FROM catalog_orders 
  WHERE id = p_id;
END$$

DELIMITER ;

DROP PROCEDURE IF EXISTS sp_create_resource_with_all_services;
DELIMITER $$

CREATE PROCEDURE sp_create_resource_with_all_services(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_name VARCHAR(200),
    IN p_resource_type ENUM('WORKER','MACHINE','CHAIR','TECHNICIAN','ASTROLOGER','ASSISTANT','OTHER'),
    IN p_description TEXT,
    IN p_color VARCHAR(20),
    IN p_is_owner TINYINT(1),
    IN p_status ENUM('ACTIVE','INACTIVE'),
    IN p_created_by BIGINT UNSIGNED,
    OUT p_result VARCHAR(50),
    OUT p_resource_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_resource_id BIGINT UNSIGNED DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_result = 'ERROR';
        SET p_resource_id = NULL;
    END;

    START TRANSACTION;

    INSERT INTO slot_resources (
        tenant_id,
        name,
        resource_type,
        description,
        color,
        is_owner,
        status,
        created_by
    ) VALUES (
        p_tenant_id,
        p_name,
        COALESCE(p_resource_type, 'WORKER'),
        p_description,
        p_color,
        COALESCE(p_is_owner, 0),
        COALESCE(p_status, 'ACTIVE'),
        p_created_by
    );

    SET v_resource_id = LAST_INSERT_ID();
    SET p_resource_id = v_resource_id;

    INSERT INTO slot_resource_services (
        tenant_id,
        resource_id,
        service_id,
        variant_id
    )
    SELECT
        p_tenant_id,
        v_resource_id,
        cs.id,
        NULL
    FROM catalog_services cs
    WHERE cs.tenant_id = p_tenant_id;

    COMMIT;

    SET p_result = 'SUCCESS';
END$$

DELIMITER ;

DROP PROCEDURE IF EXISTS sp_create_resource_with_all_services;
DELIMITER $$

CREATE PROCEDURE sp_create_resource_with_all_services(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_name VARCHAR(200),
    IN p_resource_type VARCHAR(50),
    IN p_description TEXT,
    IN p_color VARCHAR(20),
    IN p_is_owner TINYINT(1),
    IN p_status VARCHAR(20),
    IN p_created_by BIGINT UNSIGNED,
    OUT p_result VARCHAR(50),
    OUT p_resource_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_resource_id BIGINT UNSIGNED DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_result = 'ERROR';
        SET p_resource_id = NULL;
    END;

    START TRANSACTION;

    INSERT INTO slot_resources (
        tenant_id,
        name,
        resource_type,
        description,
        color,
        is_owner,
        status,
        created_by
    ) VALUES (
        p_tenant_id,
        p_name,
        COALESCE(p_resource_type, 'WORKER'),
        p_description,
        p_color,
        COALESCE(p_is_owner, 0),
        COALESCE(p_status, 'ACTIVE'),
        p_created_by
    );

    SET v_resource_id = LAST_INSERT_ID();
    SET p_resource_id = v_resource_id;

    INSERT INTO slot_resource_services (
        tenant_id,
        resource_id,
        service_id,
        variant_id
    )
    SELECT
        p_tenant_id,
        v_resource_id,
        cs.id,
        NULL
    FROM catalog_services cs
    WHERE cs.tenant_id = p_tenant_id;

    INSERT INTO slot_schedules (
        tenant_id,
        resource_id,
        schedule_type,
        day_of_week,
        specific_date,
        session,
        start_time,
        end_time,
        timezone,
        is_active,
        created_by
    )
    SELECT
        ts.tenant_id,
        v_resource_id,
        ts.schedule_type,
        ts.day_of_week,
        ts.specific_date,
        ts.session,
        ts.start_time,
        ts.end_time,
        ts.timezone,
        ts.is_active,
        p_created_by
    FROM tenant_schedules ts
    WHERE ts.tenant_id = p_tenant_id;

    COMMIT;

    SET p_result = 'SUCCESS';
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_create_slot_booking`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_slot_booking`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_order_id    BIGINT UNSIGNED,
  IN p_service_id  BIGINT UNSIGNED,
  IN p_variant_id  BIGINT UNSIGNED,
  IN p_date        DATE,
  IN p_start_time  TIME,
  IN p_created_by  BIGINT UNSIGNED
)
sp_label: BEGIN
  DECLARE v_duration INT DEFAULT 0;
  DECLARE v_end_time TIME;
  DECLARE v_day_of_week TINYINT DEFAULT DAYOFWEEK(p_date) - 1;
  DECLARE v_selected_resource_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_booking_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_tenant_full_day_closed INT DEFAULT 0;
  DECLARE v_has_custom_hours INT DEFAULT 0;
  DECLARE v_has_tenant_window INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT
      'ERROR' AS result,
      'Unexpected SQL exception while creating booking' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      NULL AS booking_date,
      NULL AS start_time,
      NULL AS end_time;
  END;

  START TRANSACTION;

  SELECT COALESCE(cv.duration_minutes, 0)
    INTO v_duration
  FROM catalog_variants cv
  WHERE cv.id = p_variant_id
    AND cv.service_id = p_service_id
    AND cv.tenant_id = p_tenant_id
    AND cv.status = 'ACTIVE'
  LIMIT 1;

  IF v_duration = 0 THEN
    ROLLBACK;
    SELECT
      'INVALID_VARIANT' AS result,
      'Variant not found or duration is zero' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      NULL AS end_time;
    LEAVE sp_label;
  END IF;

  SET v_end_time = ADDTIME(p_start_time, SEC_TO_TIME(v_duration * 60));

  SELECT COUNT(*)
    INTO v_tenant_full_day_closed
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'FULL_DAY_CLOSED';

  IF v_tenant_full_day_closed > 0 THEN
    ROLLBACK;
    SELECT
      'TENANT_UNAVAILABLE' AS result,
      'Business is fully closed for selected date' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  CREATE TEMPORARY TABLE tmp_capable_resources AS
  SELECT DISTINCT sr.id AS resource_id
  FROM slot_resources sr
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status = 'ACTIVE'
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.tenant_id = p_tenant_id
        AND srs.resource_id = sr.id
        AND srs.service_id = p_service_id
        AND (srs.variant_id IS NULL OR srs.variant_id = p_variant_id)
    );

  IF NOT EXISTS (SELECT 1 FROM tmp_capable_resources) THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    ROLLBACK;
    SELECT
      'RESOURCE_NOT_CAPABLE' AS result,
      'No active capable resource found for selected service/variant' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
  CREATE TEMPORARY TABLE tmp_tenant_ranked AS
  SELECT
    ts.session,
    ts.start_time,
    ts.end_time,
    CASE ts.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK' THEN 2
      WHEN 'ALL_DAYS' THEN 3
      ELSE 9
    END AS priority
  FROM tenant_schedules ts
  WHERE ts.tenant_id = p_tenant_id
    AND ts.is_active = 1
    AND (
      (ts.schedule_type = 'SPECIFIC_DATE' AND ts.specific_date = p_date)
      OR (ts.schedule_type = 'DAY_OF_WEEK' AND ts.day_of_week = v_day_of_week)
      OR (ts.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
  CREATE TEMPORARY TABLE tmp_tenant_ranked_min AS
  SELECT
    SESSION,
    MIN(priority) AS min_priority
  FROM tmp_tenant_ranked
  GROUP BY SESSION;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
  CREATE TEMPORARY TABLE tmp_tenant_windows_base AS
  SELECT
    tr.session,
    tr.start_time,
    tr.end_time
  FROM tmp_tenant_ranked tr
  JOIN tmp_tenant_ranked_min tm
    ON tm.session = tr.session
   AND tm.min_priority = tr.priority;

  IF NOT EXISTS (SELECT 1 FROM tmp_tenant_windows_base) THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
    ROLLBACK;
    SELECT
      'OUTSIDE_WORKING_HOURS' AS result,
      'No tenant working hours found for selected date' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  SELECT COUNT(*)
    INTO v_has_custom_hours
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'CUSTOM_HOURS'
    AND tso.start_time IS NOT NULL
    AND tso.end_time IS NOT NULL;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  CREATE TEMPORARY TABLE tmp_tenant_windows (
    SESSION ENUM('MORNING','AFTERNOON','EVENING','NIGHT'),
    start_time TIME,
    end_time TIME
  );

  IF v_has_custom_hours > 0 THEN
    INSERT INTO tmp_tenant_windows (SESSION, start_time, end_time)
    SELECT
      'MORNING' AS SESSION,
      tso.start_time,
      tso.end_time
    FROM tenant_schedule_overrides tso
    WHERE tso.tenant_id = p_tenant_id
      AND tso.override_date = p_date
      AND tso.override_type = 'CUSTOM_HOURS'
      AND tso.start_time IS NOT NULL
      AND tso.end_time IS NOT NULL;
  ELSE
    INSERT INTO tmp_tenant_windows (SESSION, start_time, end_time)
    SELECT
      twb.session,
      twb.start_time,
      twb.end_time
    FROM tmp_tenant_windows_base twb;
  END IF;

  DELETE tw
  FROM tmp_tenant_windows tw
  WHERE EXISTS (
    SELECT 1
    FROM tenant_schedule_overrides tso
    WHERE tso.tenant_id = p_tenant_id
      AND tso.override_date = p_date
      AND tso.override_type = 'HALF_DAY_CLOSED'
      AND tso.start_time IS NOT NULL
      AND tso.end_time IS NOT NULL
      AND tso.start_time < tw.end_time
      AND tso.end_time > tw.start_time
      AND tso.start_time <= tw.start_time
      AND tso.end_time >= tw.end_time
  );

  SELECT COUNT(*)
    INTO v_has_tenant_window
  FROM tmp_tenant_windows
  WHERE start_time < end_time;

  IF v_has_tenant_window = 0 THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    ROLLBACK;
    SELECT
      'TENANT_UNAVAILABLE' AS result,
      'Tenant override blocks all working windows for selected date/time' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
  CREATE TEMPORARY TABLE tmp_resource_ranked AS
  SELECT
    ss.resource_id,
    ss.session,
    ss.start_time,
    ss.end_time,
    CASE ss.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK' THEN 2
      WHEN 'ALL_DAYS' THEN 3
      ELSE 9
    END AS priority
  FROM slot_schedules ss
  JOIN tmp_capable_resources cr
    ON cr.resource_id = ss.resource_id
  WHERE ss.tenant_id = p_tenant_id
    AND ss.is_active = 1
    AND (
      (ss.schedule_type = 'SPECIFIC_DATE' AND ss.specific_date = p_date)
      OR (ss.schedule_type = 'DAY_OF_WEEK' AND ss.day_of_week = v_day_of_week)
      OR (ss.schedule_type = 'ALL_DAYS')
    )
    AND NOT EXISTS (
      SELECT 1
      FROM slot_overrides so
      WHERE so.tenant_id = p_tenant_id
        AND so.resource_id = ss.resource_id
        AND so.override_date = p_date
        AND so.start_time IS NULL
        AND so.end_time IS NULL
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
  CREATE TEMPORARY TABLE tmp_resource_ranked_min AS
  SELECT
    resource_id,
    SESSION,
    MIN(priority) AS min_priority
  FROM tmp_resource_ranked
  GROUP BY resource_id, SESSION;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  CREATE TEMPORARY TABLE tmp_resource_windows AS
  SELECT
    rr.resource_id,
    rr.session,
    rr.start_time,
    rr.end_time
  FROM tmp_resource_ranked rr
  JOIN tmp_resource_ranked_min rm
    ON rm.resource_id = rr.resource_id
   AND rm.session = rr.session
   AND rm.min_priority = rr.priority;

  IF NOT EXISTS (SELECT 1 FROM tmp_resource_windows) THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
    ROLLBACK;
    SELECT
      'RESOURCE_UNAVAILABLE' AS result,
      'No resource schedule found for selected date' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  CREATE TEMPORARY TABLE tmp_effective_windows AS
  SELECT
    rw.resource_id,
    rw.session,
    GREATEST(TIME_TO_SEC(rw.start_time), TIME_TO_SEC(tw.start_time)) AS start_sec,
    LEAST(TIME_TO_SEC(rw.end_time), TIME_TO_SEC(tw.end_time)) AS end_sec
  FROM tmp_resource_windows rw
  JOIN tmp_tenant_windows tw
    ON TIME_TO_SEC(rw.start_time) < TIME_TO_SEC(tw.end_time)
   AND TIME_TO_SEC(rw.end_time) > TIME_TO_SEC(tw.start_time)
  WHERE GREATEST(TIME_TO_SEC(rw.start_time), TIME_TO_SEC(tw.start_time))
      < LEAST(TIME_TO_SEC(rw.end_time), TIME_TO_SEC(tw.end_time));

  DELETE FROM tmp_effective_windows
  WHERE start_sec >= end_sec;

  SELECT ew.resource_id
    INTO v_selected_resource_id
  FROM tmp_effective_windows ew
  WHERE ew.start_sec <= TIME_TO_SEC(p_start_time)
    AND ew.end_sec >= TIME_TO_SEC(v_end_time)
    AND NOT EXISTS (
      SELECT 1
      FROM slot_overrides so
      WHERE so.tenant_id = p_tenant_id
        AND so.resource_id = ew.resource_id
        AND so.override_date = p_date
        AND so.start_time IS NOT NULL
        AND so.end_time IS NOT NULL
        AND so.start_time < v_end_time
        AND so.end_time > p_start_time
    )
    AND NOT EXISTS (
      SELECT 1
      FROM slot_bookings sb
      WHERE sb.tenant_id = p_tenant_id
        AND sb.resource_id = ew.resource_id
        AND sb.booking_date = p_date
        AND sb.status <> 'CANCELLED'
        AND sb.start_time < v_end_time
        AND sb.end_time > p_start_time
    )
  ORDER BY ew.resource_id ASC
  LIMIT 1
  FOR UPDATE;

  IF v_selected_resource_id IS NULL THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
    ROLLBACK;
    SELECT
      'SLOT_ALREADY_BOOKED' AS result,
      'No free resource available for selected slot' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  INSERT INTO slot_bookings (
    tenant_id,
    order_id,
    resource_id,
    service_id,
    variant_id,
    booking_date,
    start_time,
    end_time,
    duration_minutes,
    STATUS,
    created_by
  ) VALUES (
    p_tenant_id,
    p_order_id,
    v_selected_resource_id,
    p_service_id,
    p_variant_id,
    p_date,
    p_start_time,
    v_end_time,
    v_duration,
    'CONFIRMED',
    p_created_by
  );

  SET v_booking_id = LAST_INSERT_ID();

  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows_base;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;

  COMMIT;

  SELECT
    'SUCCESS' AS result,
    'Booking created successfully' AS message,
    v_booking_id AS booking_id,
    v_selected_resource_id AS resource_id,
    p_date AS booking_date,
    p_start_time AS start_time,
    v_end_time AS end_time,
    v_duration AS duration_minutes;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_create_slot_booking`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_slot_booking`(
  IN p_tenant_id    BIGINT UNSIGNED,
  IN p_order_id     BIGINT UNSIGNED,
  IN p_resource_id  BIGINT UNSIGNED,
  IN p_service_id   BIGINT UNSIGNED,
  IN p_variant_id   BIGINT UNSIGNED,
  IN p_date         DATE,
  IN p_start_time   TIME,
  IN p_created_by   BIGINT UNSIGNED
)
sp_label: BEGIN
  DECLARE v_duration INT DEFAULT 0;
  DECLARE v_end_time TIME;
  DECLARE v_booking_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_conflict_count INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT
      'ERROR' AS result,
      'Unexpected SQL exception while creating booking' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      NULL AS end_time;
  END;

  START TRANSACTION;

  SELECT COALESCE(cv.duration_minutes, 0)
    INTO v_duration
  FROM catalog_variants cv
  WHERE cv.id = p_variant_id
    AND cv.service_id = p_service_id
    AND cv.tenant_id = p_tenant_id
    AND cv.status = 'ACTIVE'
  LIMIT 1;

  IF v_duration = 0 THEN
    ROLLBACK;
    SELECT
      'INVALID_VARIANT' AS result,
      'Variant not found or duration is zero' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      NULL AS end_time;
    LEAVE sp_label;
  END IF;

  SET v_end_time = ADDTIME(p_start_time, SEC_TO_TIME(v_duration * 60));

  SELECT COUNT(*)
    INTO v_conflict_count
  FROM slot_bookings sb
  WHERE sb.tenant_id = p_tenant_id
    AND sb.resource_id = p_resource_id
    AND sb.booking_date = p_date
    AND sb.status <> 'CANCELLED'
    AND sb.start_time < v_end_time
    AND sb.end_time > p_start_time
  FOR UPDATE;

  IF v_conflict_count > 0 THEN
    ROLLBACK;
    SELECT
      'SLOT_ALREADY_BOOKED' AS result,
      'Selected resource is already booked for this slot' AS message,
      NULL AS booking_id,
      p_resource_id AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time;
    LEAVE sp_label;
  END IF;

  INSERT INTO slot_bookings (
    tenant_id,
    order_id,
    resource_id,
    service_id,
    variant_id,
    booking_date,
    start_time,
    end_time,
    duration_minutes,
    status,
    created_by
  ) VALUES (
    p_tenant_id,
    p_order_id,
    p_resource_id,
    p_service_id,
    p_variant_id,
    p_date,
    p_start_time,
    v_end_time,
    v_duration,
    'CONFIRMED',
    p_created_by
  );

  SET v_booking_id = LAST_INSERT_ID();

  COMMIT;

  SELECT
    'SUCCESS' AS result,
    'Booking created successfully' AS message,
    v_booking_id AS booking_id,
    p_resource_id AS resource_id,
    p_date AS booking_date,
    p_start_time AS start_time,
    v_end_time AS end_time,
    v_duration AS duration_minutes;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_get_tenant_overrides`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_tenant_overrides`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_date_from   DATE,
  IN p_date_to     DATE,
  IN p_override_type VARCHAR(30)  -- NULL = all types
)
BEGIN
  SELECT
    id,
    tenant_id,
    DATE_FORMAT(override_date, '%Y-%m-%d') AS override_date,
    override_type,
    start_time,
    end_time,
    reason,
    label,
    timezone,
    created_by,
    created_at,
    updated_at
  FROM tenant_schedule_overrides
  WHERE tenant_id = p_tenant_id
    AND override_date BETWEEN p_date_from AND p_date_to
    AND (p_override_type IS NULL OR override_type = p_override_type)
  ORDER BY override_date ASC, start_time ASC;
END$$

DELIMITER ;