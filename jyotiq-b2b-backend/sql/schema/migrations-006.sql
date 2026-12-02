DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_get_modules_features_plans`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_modules_features_plans`(
  IN p_product_id BIGINT UNSIGNED
)
BEGIN
  SELECT JSON_OBJECT(
    'modules', (
      SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
          'module_id', m.id,
          'module_code', m.module_code,
          'module_name', m.module_name,
          'description', m.description,
          'addon_price', m.addon_price,
          'currency_code', m.currency_code,
          'features', (
            SELECT JSON_ARRAYAGG(
              JSON_OBJECT(
                'feature_id', f.id,
                'feature_code', f.feature_code,
                'feature_name', f.feature_name,
                'description', f.description,
                'addon_price', f.addon_price,
                'currency_code', f.currency_code,
                'plans', (
                  SELECT JSON_ARRAYAGG(
                    JSON_OBJECT(
                      'plan_id', p.id,
                      'plan_name', p.plan_name,
                      'feature_included',
                      IF(
                        EXISTS (
                          SELECT 1
                          FROM plan_modules pm
                          WHERE pm.plan_id = p.id
                            AND pm.module_id = m.id
                            AND pm.is_enabled = 1
                        ),
                        'Y',
                        'N'
                      )
                    )
                  )
                  FROM plans p
                )
              )
            )
            FROM features f
            WHERE f.module_id = m.id
              AND f.status = 'ACTIVE'
          )
        )
      )
      FROM modules m
      WHERE (p_product_id IS NULL OR m.product_id = p_product_id)
        AND m.status = 'ACTIVE'
    )
  ) AS result;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_get_effective_resource_working_windows`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_effective_resource_working_windows`(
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
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;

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

  CREATE TEMPORARY TABLE tmp_effective_windows (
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
    'RESOURCE'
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

  INSERT INTO tmp_effective_windows (SESSION, start_time, end_time, timezone, source_type)
  SELECT
    rb.session,
    rb.start_time,
    rb.end_time,
    rb.timezone,
    rb.source_type
  FROM tmp_resource_best rb;

  INSERT INTO tmp_tenant_best (SESSION, start_time, end_time, timezone, source_type)
  SELECT
    ts1.session,
    ts1.start_time,
    ts1.end_time,
    ts1.timezone,
    'TENANT'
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
    )
    AND v_use_tenant_schedule = 1
    AND NOT EXISTS (
      SELECT 1
      FROM tmp_effective_windows ew
      WHERE ew.session = ts1.session
    );

  INSERT INTO tmp_effective_windows (SESSION, start_time, end_time, timezone, source_type)
  SELECT
    tb.session,
    tb.start_time,
    tb.end_time,
    tb.timezone,
    tb.source_type
  FROM tmp_tenant_best tb;

  SELECT
    ew.session,
    ew.start_time,
    ew.end_time,
    ew.timezone,
    ew.source_type,
    CASE
      WHEN EXISTS (
        SELECT 1
        FROM slot_overrides so
        WHERE so.tenant_id = p_tenant_id
          AND so.resource_id = p_resource_id
          AND so.override_date = p_date
          AND (
            so.start_time IS NULL
            OR (so.start_time <= ew.start_time AND so.end_time >= ew.end_time)
          )
      ) THEN 1 ELSE 0
    END AS is_fully_blocked
  FROM tmp_effective_windows ew
  ORDER BY FIELD(ew.session, 'MORNING','AFTERNOON','EVENING','NIGHT'), ew.start_time;

  DROP TEMPORARY TABLE IF EXISTS tmp_resource_best;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_best;
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
END$$

DELIMITER ;