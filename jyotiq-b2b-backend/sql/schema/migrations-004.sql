-- ── 1. Influencer profile (linked to users table) ─────────────────────────
CREATE TABLE `influencers` (
  `id`            bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id`       bigint(20) unsigned NOT NULL COMMENT 'FK to users.id, role must be influencer',
  `bio`           text COLLATE utf8mb4_unicode_ci,
  `social_handle` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status`        enum('ACTIVE','INACTIVE','BLOCKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at`    datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_influencer_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. Influencer ↔ Tenant mapping ────────────────────────────────────────
CREATE TABLE `influencer_tenants` (
  `id`              bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `influencer_id`   bigint(20) unsigned NOT NULL,
  `tenant_id`       bigint(20) unsigned NOT NULL,
  `commission_type` enum('PERCENTAGE','FLAT','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PERCENTAGE',
  `commission_value` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status`          enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at`      datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_influencer_tenant` (`influencer_id`, `tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. Referral codes ─────────────────────────────────────────────────────
CREATE TABLE `referral_codes` (
  `id`               bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `influencer_id`    bigint(20) unsigned NOT NULL,
  `tenant_id`        bigint(20) unsigned NOT NULL,
  `code`             varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_type`    enum('PERCENTAGE','FLAT','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_value`   decimal(10,2) NOT NULL DEFAULT '0.00',
  `max_discount_cap` decimal(10,2) DEFAULT NULL COMMENT 'Only for PERCENTAGE type',
  `usage_limit`      int(11) DEFAULT NULL COMMENT 'NULL = unlimited global uses',
  `usage_count`      int(11) NOT NULL DEFAULT '0',
  `per_customer_limit` int(11) DEFAULT '1' COMMENT 'Max uses per unique customer mobile',
  `valid_from`       date DEFAULT NULL,
  `valid_until`      date DEFAULT NULL,
  `status`           enum('ACTIVE','INACTIVE','EXPIRED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by_role`  enum('INFLUENCER','TENANT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INFLUENCER',
  `created_by`       bigint(20) unsigned DEFAULT NULL,
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_referral_code_tenant` (`code`, `tenant_id`),
  KEY `idx_rc_influencer` (`influencer_id`),
  KEY `idx_rc_tenant` (`tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 4. Referral links (token → code + tenant) ─────────────────────────────
CREATE TABLE `referral_links` (
  `id`             bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `referral_code_id` bigint(20) unsigned NOT NULL,
  `token`          varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Long random URL-safe token',
  `expires_at`     datetime DEFAULT NULL,
  `status`         enum('ACTIVE','EXPIRED','REVOKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at`     datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_referral_token` (`token`),
  KEY `idx_rl_referral_code` (`referral_code_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 5. Referral usage per order ───────────────────────────────────────────
CREATE TABLE `referral_usage` (
  `id`               bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `referral_code_id` bigint(20) unsigned NOT NULL,
  `order_id`         bigint(20) unsigned NOT NULL,
  `tenant_id`        bigint(20) unsigned NOT NULL,
  `client_mobile`    varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_given`   decimal(10,2) NOT NULL DEFAULT '0.00',
  `commission_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `commission_status` enum('PENDING','APPROVED','PAID','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `created_at`       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ru_referral_code` (`referral_code_id`),
  KEY `idx_ru_order` (`order_id`),
  KEY `idx_ru_tenant` (`tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$

-- ── sp_influencer_create ──────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_influencer_create`$$
CREATE PROCEDURE `sp_influencer_create`(
  IN p_user_id       BIGINT,
  IN p_bio           TEXT,
  IN p_social_handle VARCHAR(200)
)
BEGIN
  -- Set role to influencer in users table
  UPDATE users SET `role` = 'influencer' WHERE id = p_user_id;

  INSERT INTO influencers (user_id, bio, social_handle)
  VALUES (p_user_id, p_bio, p_social_handle)
  ON DUPLICATE KEY UPDATE
    bio           = VALUES(bio),
    social_handle = VALUES(social_handle),
    status        = 'ACTIVE',
    updated_at    = NOW();

  SELECT i.*, u.full_name, u.email, u.mobile
  FROM influencers i
  JOIN users u ON u.id = i.user_id
  WHERE i.user_id = p_user_id
  LIMIT 1;
END$$

-- ── sp_influencer_tenant_assign ───────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_influencer_tenant_assign`$$
CREATE PROCEDURE `sp_influencer_tenant_assign`(
  IN p_influencer_id    BIGINT,
  IN p_tenant_id        BIGINT,
  IN p_commission_type  VARCHAR(20),
  IN p_commission_value DECIMAL(10,2)
)
BEGIN
  INSERT INTO influencer_tenants (influencer_id, tenant_id, commission_type, commission_value)
  VALUES (p_influencer_id, p_tenant_id, p_commission_type, p_commission_value)
  ON DUPLICATE KEY UPDATE
    commission_type  = VALUES(commission_type),
    commission_value = VALUES(commission_value),
    status           = 'ACTIVE',
    updated_at       = NOW();

  SELECT * FROM influencer_tenants
  WHERE influencer_id = p_influencer_id AND tenant_id = p_tenant_id
  LIMIT 1;
END$$

-- ── sp_influencer_list ────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_influencer_list`$$
CREATE PROCEDURE `sp_influencer_list`(
  IN p_tenant_id BIGINT,
  IN p_status    VARCHAR(20)
)
BEGIN
  SELECT
    i.id AS influencer_id,
    i.user_id,
    u.full_name,
    u.email,
    u.mobile,
    i.bio,
    i.social_handle,
    i.status,
    it.commission_type,
    it.commission_value,
    it.tenant_id
  FROM influencers i
  JOIN users u ON u.id = i.user_id
  JOIN influencer_tenants it ON it.influencer_id = i.id
  WHERE it.tenant_id = p_tenant_id
    AND (p_status IS NULL OR i.status = p_status);
END$$

-- ── sp_referral_code_create ───────────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_referral_code_create`$$
CREATE PROCEDURE `sp_referral_code_create`(
  IN p_influencer_id      BIGINT,
  IN p_tenant_id          BIGINT,
  IN p_code               VARCHAR(50),
  IN p_discount_type      VARCHAR(20),
  IN p_discount_value     DECIMAL(10,2),
  IN p_max_discount_cap   DECIMAL(10,2),
  IN p_usage_limit        INT,
  IN p_per_customer_limit INT,
  IN p_valid_from         DATE,
  IN p_valid_until        DATE,
  IN p_created_by_role    VARCHAR(20),
  IN p_created_by         BIGINT
)
BEGIN
  DECLARE v_tenant_linked INT DEFAULT 0;

  -- Verify influencer is linked to this tenant
  SELECT COUNT(*) INTO v_tenant_linked
  FROM influencer_tenants
  WHERE influencer_id = p_influencer_id
    AND tenant_id     = p_tenant_id
    AND status        = 'ACTIVE';

  IF v_tenant_linked = 0 THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Influencer is not linked to this tenant.';
  END IF;

  INSERT INTO referral_codes (
    influencer_id, tenant_id, code,
    discount_type, discount_value, max_discount_cap,
    usage_limit, per_customer_limit,
    valid_from, valid_until,
    created_by_role, created_by
  )
  VALUES (
    p_influencer_id, p_tenant_id, UPPER(p_code),
    p_discount_type, p_discount_value, p_max_discount_cap,
    p_usage_limit, IFNULL(p_per_customer_limit, 1),
    p_valid_from, p_valid_until,
    p_created_by_role, p_created_by
  );

  SELECT * FROM referral_codes WHERE id = LAST_INSERT_ID();
END$$

-- ── sp_referral_link_create ───────────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_referral_link_create`$$
CREATE PROCEDURE `sp_referral_link_create`(
  IN p_referral_code_id BIGINT,
  IN p_token            VARCHAR(128),
  IN p_expires_at       DATETIME
)
BEGIN
  INSERT INTO referral_links (referral_code_id, token, expires_at)
  VALUES (p_referral_code_id, p_token, p_expires_at);

  SELECT
    rl.*,
    rc.code,
    rc.tenant_id,
    rc.discount_type,
    rc.discount_value,
    rc.max_discount_cap,
    rc.valid_until,
    rc.status AS code_status
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id = rl.referral_code_id
  WHERE rl.id = LAST_INSERT_ID();
END$$

-- ── sp_referral_link_resolve ──────────────────────────────────────────────
-- Called when customer opens the referral URL
DROP PROCEDURE IF EXISTS `sp_referral_link_resolve`$$
CREATE PROCEDURE `sp_referral_link_resolve`(
  IN p_token VARCHAR(128)
)
BEGIN
  DECLARE v_link_status    VARCHAR(20);
  DECLARE v_code_status    VARCHAR(20);
  DECLARE v_expires_at     DATETIME;
  DECLARE v_valid_until    DATE;

  SELECT rl.status, rl.expires_at, rc.status, rc.valid_until
  INTO v_link_status, v_expires_at, v_code_status, v_valid_until
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id = rl.referral_code_id
  WHERE rl.token = p_token
  LIMIT 1;

  -- Auto-expire link if past expires_at
  IF v_expires_at IS NOT NULL AND NOW() > v_expires_at AND v_link_status = 'ACTIVE' THEN
    UPDATE referral_links SET status = 'EXPIRED', updated_at = NOW() WHERE token = p_token;
    SET v_link_status = 'EXPIRED';
  END IF;

  -- Auto-expire code if past valid_until
  IF v_valid_until IS NOT NULL AND CURDATE() > v_valid_until AND v_code_status = 'ACTIVE' THEN
    UPDATE referral_codes SET status = 'EXPIRED', updated_at = NOW()
    WHERE id = (SELECT referral_code_id FROM referral_links WHERE token = p_token LIMIT 1);
    SET v_code_status = 'EXPIRED';
  END IF;

  SELECT
    rl.id              AS link_id,
    rl.token,
    rl.status          AS link_status,
    rl.expires_at,
    rc.id              AS referral_code_id,
    rc.code,
    rc.tenant_id,
    rc.discount_type,
    rc.discount_value,
    rc.max_discount_cap,
    rc.per_customer_limit,
    rc.usage_limit,
    rc.usage_count,
    rc.valid_from,
    rc.valid_until,
    rc.status          AS code_status,
    i.id               AS influencer_id,
    u.full_name        AS influencer_name
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id = rl.referral_code_id
  JOIN influencers i     ON i.id  = rc.influencer_id
  JOIN users u           ON u.id  = i.user_id
  WHERE rl.token = p_token
  LIMIT 1;
END$$

-- ── sp_referral_code_validate ─────────────────────────────────────────────
-- Called just before order creation to validate code + customer eligibility
DROP PROCEDURE IF EXISTS `sp_referral_code_validate`$$
CREATE PROCEDURE `sp_referral_code_validate`(
  IN p_code          VARCHAR(50),
  IN p_tenant_id     BIGINT,
  IN p_client_mobile VARCHAR(20)
)
BEGIN
  DECLARE v_code_id          BIGINT;
  DECLARE v_code_status      VARCHAR(20);
  DECLARE v_valid_until      DATE;
  DECLARE v_usage_limit      INT;
  DECLARE v_usage_count      INT;
  DECLARE v_per_cust_limit   INT;
  DECLARE v_customer_uses    INT DEFAULT 0;
  DECLARE v_discount_type    VARCHAR(20);
  DECLARE v_discount_value   DECIMAL(10,2);
  DECLARE v_max_discount_cap DECIMAL(10,2);
  DECLARE v_influencer_id    BIGINT;

  SELECT
    id, status, valid_until, usage_limit, usage_count,
    per_customer_limit, discount_type, discount_value,
    max_discount_cap, influencer_id
  INTO
    v_code_id, v_code_status, v_valid_until, v_usage_limit, v_usage_count,
    v_per_cust_limit, v_discount_type, v_discount_value,
    v_max_discount_cap, v_influencer_id
  FROM referral_codes
  WHERE code = UPPER(p_code) AND tenant_id = p_tenant_id
  LIMIT 1;

  IF v_code_id IS NULL THEN
    SELECT 'INVALID' AS validation_status, 'Referral code not found.' AS message, NULL AS referral_code_id,
           NULL AS discount_type, NULL AS discount_value, NULL AS max_discount_cap, NULL AS influencer_id;
  ELSEIF v_code_status != 'ACTIVE' THEN
    SELECT v_code_status AS validation_status,
           CONCAT('Referral code is ', v_code_status, '.') AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id;
  ELSEIF v_valid_until IS NOT NULL AND CURDATE() > v_valid_until THEN
    UPDATE referral_codes SET status = 'EXPIRED', updated_at = NOW() WHERE id = v_code_id;
    SELECT 'EXPIRED' AS validation_status, 'Referral code has expired.' AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id;
  ELSEIF v_usage_limit IS NOT NULL AND v_usage_count >= v_usage_limit THEN
    SELECT 'EXHAUSTED' AS validation_status, 'Referral code usage limit reached.' AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id;
  ELSE
    -- Check per-customer usage
    SELECT COUNT(*) INTO v_customer_uses
    FROM referral_usage
    WHERE referral_code_id = v_code_id AND client_mobile = p_client_mobile;

    IF v_per_cust_limit IS NOT NULL AND v_customer_uses >= v_per_cust_limit THEN
      SELECT 'PER_CUSTOMER_LIMIT' AS validation_status,
             'You have already used this referral code.' AS message,
             v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
             NULL AS max_discount_cap, v_influencer_id AS influencer_id;
    ELSE
      SELECT 'VALID' AS validation_status, 'Referral code is valid.' AS message,
             v_code_id AS referral_code_id, v_discount_type AS discount_type,
             v_discount_value AS discount_value, v_max_discount_cap AS max_discount_cap,
             v_influencer_id AS influencer_id;
    END IF;
  END IF;
END$$

-- ── sp_referral_usage_record ──────────────────────────────────────────────
-- Called inside order creation transaction after order is saved
DROP PROCEDURE IF EXISTS `sp_referral_usage_record`$$
CREATE PROCEDURE `sp_referral_usage_record`(
  IN p_referral_code_id   BIGINT,
  IN p_order_id           BIGINT,
  IN p_tenant_id          BIGINT,
  IN p_client_mobile      VARCHAR(20),
  IN p_discount_given     DECIMAL(10,2),
  IN p_commission_amount  DECIMAL(10,2)
)
BEGIN
  INSERT INTO referral_usage (
    referral_code_id, order_id, tenant_id,
    client_mobile, discount_given, commission_amount
  )
  VALUES (
    p_referral_code_id, p_order_id, p_tenant_id,
    p_client_mobile, p_discount_given, p_commission_amount
  );

  UPDATE referral_codes
  SET usage_count = usage_count + 1, updated_at = NOW()
  WHERE id = p_referral_code_id;
END$$

-- ── sp_referral_code_list ─────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_referral_code_list`$$
CREATE PROCEDURE `sp_referral_code_list`(
  IN p_tenant_id     BIGINT,
  IN p_influencer_id BIGINT,
  IN p_status        VARCHAR(20)
)
BEGIN
  SELECT
    rc.*,
    u.full_name AS influencer_name,
    u.email     AS influencer_email
  FROM referral_codes rc
  JOIN influencers i ON i.id  = rc.influencer_id
  JOIN users u       ON u.id  = i.user_id
  WHERE rc.tenant_id = p_tenant_id
    AND (p_influencer_id IS NULL OR rc.influencer_id = p_influencer_id)
    AND (p_status IS NULL OR rc.status = p_status)
  ORDER BY rc.created_at DESC;
END$$

-- ── sp_influencer_commission_summary ─────────────────────────────────────
DROP PROCEDURE IF EXISTS `sp_influencer_commission_summary`$$
CREATE PROCEDURE `sp_influencer_commission_summary`(
  IN p_influencer_id BIGINT,
  IN p_tenant_id     BIGINT
)
BEGIN
  SELECT
    rc.id           AS referral_code_id,
    rc.code,
    rc.tenant_id,
    COUNT(ru.id)    AS total_bookings,
    SUM(ru.discount_given)   AS total_discount_given,
    SUM(ru.commission_amount) AS total_commission_earned,
    SUM(CASE WHEN ru.commission_status = 'PENDING'  THEN ru.commission_amount ELSE 0 END) AS pending_commission,
    SUM(CASE WHEN ru.commission_status = 'PAID'     THEN ru.commission_amount ELSE 0 END) AS paid_commission
  FROM referral_codes rc
  LEFT JOIN referral_usage ru ON ru.referral_code_id = rc.id
  WHERE rc.influencer_id = p_influencer_id
    AND (p_tenant_id IS NULL OR rc.tenant_id = p_tenant_id)
  GROUP BY rc.id, rc.code, rc.tenant_id
  ORDER BY rc.created_at DESC;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_auth_get_user_by_email`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_user_by_email`(
    IN p_email VARCHAR(150),
    IN p_role VARCHAR(150)
)
BEGIN
     DECLARE _marketingId VARCHAR(20);
     
     SELECT `prmoto_id` INTO _marketingId FROM `tenants` 
     WHERE `id` = (SELECT `tenant_id` FROM `tenant_users` WHERE `user_id` = (SELECT `id` FROM `users` WHERE `email` = p_email ));
    
    IF(p_role='influencer') THEN
	SELECT
		id,
		UUID,
		full_name,
		email,
		mobile,
		password_hash,
		`status`,
		email_verified,
		last_login_at,
		created_at,
		`language`,
		`role` AS 'role',
		COALESCE(_marketingId,'') AS 'prmoto_id',COALESCE(`karmeq_id`,'') AS 'karmeq_id',COALESCE(`prmoto_access_username`,'') AS 'prmoto_access_username',
		COALESCE(`prmoto_access_password`,'') AS 'prmoto_access_password',COALESCE(`karmeq_access_username`,'') AS 'karmeq_access_username',COALESCE(`karmeq_access_password`,'') AS 'karmeq_access_password'
	    FROM users
	    WHERE email = p_email AND `role` = 'influencer'
	    LIMIT 1;
    
    ELSE
	   SELECT
		id,
		UUID,
		full_name,
		email,
		mobile,
		password_hash,
		`status`,
		email_verified,
		last_login_at,
		created_at,
		`language`,
		`role` AS 'role',
		COALESCE(_marketingId,'') AS 'prmoto_id',COALESCE(`karmeq_id`,'') AS 'karmeq_id',COALESCE(`prmoto_access_username`,'') AS 'prmoto_access_username',
		COALESCE(`prmoto_access_password`,'') AS 'prmoto_access_password',COALESCE(`karmeq_access_username`,'') AS 'karmeq_access_username',COALESCE(`karmeq_access_password`,'') AS 'karmeq_access_password'
	    FROM users
	    WHERE email = p_email
	    LIMIT 1;
    
    END IF;
    

END$$

DELIMITER ;

DELIMITER $$
DROP PROCEDURE IF EXISTS `sp_influencer_get_by_user`$$
CREATE PROCEDURE `sp_influencer_get_by_user`(IN p_user_id BIGINT)
BEGIN
  SELECT i.*, u.full_name, u.email, u.mobile
  FROM influencers i
  JOIN users u ON u.id = i.user_id
  WHERE i.user_id = p_user_id
  LIMIT 1;
END$$
DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_referral_link_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_link_create`(
  IN p_referral_code_id BIGINT,
  IN p_token            VARCHAR(128),
  IN p_expires_at       DATETIME,
  IN p_link_url VARCHAR(200),
  IN p_qr_url VARCHAR(200)
)
BEGIN
  INSERT INTO referral_links (referral_code_id, token, expires_at , `link_url`,`qr_url`)
  VALUES (p_referral_code_id, p_token, p_expires_at,p_link_url,p_qr_url);

  SELECT
    rl.*,
    rc.code,
    rc.tenant_id,
    rc.discount_type,
    rc.discount_value,
    rc.max_discount_cap,
    rc.valid_until,
    rc.status AS code_status
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id = rl.referral_code_id
  WHERE rl.id = LAST_INSERT_ID();
END$$

DELIMITER ;

ALTER TABLE `catalog_orders`
  ADD COLUMN `referral_code_id` BIGINT(20) unsigned DEFAULT NULL AFTER `offer_id`,
  ADD COLUMN `referral_code` VARCHAR(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `referral_code_id`,
  ADD COLUMN `referral_discount` DECIMAL(10,2) NOT NULL DEFAULT '0.00' AFTER `offer_discount`,
  ADD COLUMN `influencer_id` BIGINT(20) unsigned DEFAULT NULL AFTER `referral_discount`,
  ADD COLUMN `influencer_name` VARCHAR(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `influencer_id`;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id         BIGINT,
    IN p_catalog_type      VARCHAR(50),
    IN p_service_id        BIGINT,
    IN p_subservice_id     BIGINT,
    IN p_provider_id       BIGINT,
    IN p_variant_id        BIGINT,
    IN p_offer_id          BIGINT,
    IN p_referral_code_id  BIGINT,
    IN p_referral_code     VARCHAR(50),
    IN p_referral_discount DECIMAL(10,2),
    IN p_influencer_id     BIGINT,
    IN p_influencer_name   VARCHAR(200),
    IN p_client_user_id    BIGINT,
    IN p_client_name       VARCHAR(200),
    IN p_client_mobile     VARCHAR(20),
    IN p_client_email      VARCHAR(255),
    IN p_scheduled_date    DATE,
    IN p_scheduled_start   TIME,
    IN p_scheduled_end     TIME,
    IN p_quantity          DECIMAL(10,2),
    IN p_unit_price        DECIMAL(10,2),
    IN p_discount_amount   DECIMAL(10,2),
    IN p_offer_discount    DECIMAL(10,2),
    IN p_total_discount    DECIMAL(10,2),
    IN p_total_tax         DECIMAL(10,2),
    IN p_total_amount      DECIMAL(10,2),
    IN p_amount_paid       DECIMAL(10,2),
    IN p_currency_code     VARCHAR(10),
    IN p_notes             TEXT,
    IN p_meta              JSON,
    IN p_created_by        BIGINT
)
BEGIN
    DECLARE v_order_ref              VARCHAR(100);
    DECLARE v_order_id               BIGINT;

    DECLARE v_payment_mode           VARCHAR(30);
    DECLARE v_advance_type           VARCHAR(20);
    DECLARE v_advance_value          DECIMAL(10,2);
    DECLARE v_advance_amount         DECIMAL(10,2);
    DECLARE v_is_advance_refundable  TINYINT(1);

    DECLARE v_payment_stage          VARCHAR(30);
    DECLARE v_payment_status         VARCHAR(20);
    DECLARE v_completed_payment_at   DATETIME;
    DECLARE v_payment_static_qr_url  VARCHAR(2000);

    DECLARE v_final_amount_paid      DECIMAL(10,2) DEFAULT 0.00;
    DECLARE v_balance_amount         DECIMAL(10,2) DEFAULT 0.00;

    SET v_order_ref = CONCAT(
        'ORD-',
        DATE_FORMAT(NOW(), '%Y%m%d'),
        '-',
        LPAD(FLOOR(RAND() * 999999), 6, '0')
    );

    SELECT
        payment_mode,
        advance_type,
        advance_value,
        advance_amount,
        is_advance_refundable
    INTO
        v_payment_mode,
        v_advance_type,
        v_advance_value,
        v_advance_amount,
        v_is_advance_refundable
    FROM catalog_variants
    WHERE id = p_variant_id
    LIMIT 1;

    SET v_final_amount_paid = IFNULL(p_amount_paid, 0.00);
    SET v_balance_amount = ROUND(p_total_amount - v_final_amount_paid, 2);

    IF v_balance_amount < 0 THEN
        SET v_balance_amount = 0.00;
    END IF;

    IF v_final_amount_paid <= 0 THEN
        SET v_payment_stage = 'UNPAID';
        SET v_payment_status = 'PENDING';
        SET v_completed_payment_at = NULL;
    ELSEIF v_final_amount_paid >= p_total_amount THEN
        SET v_payment_stage = 'FULLY_PAID';
        SET v_payment_status = 'PAID';
        SET v_completed_payment_at = NOW();
    ELSE
        SET v_payment_stage = 'ADVANCE_PAID';
        SET v_payment_status = 'PARTIAL';
        SET v_completed_payment_at = NULL;
    END IF;

    SELECT static_payment_qr_url
    INTO v_payment_static_qr_url
    FROM tenant_configurations
    WHERE tenant_id = p_tenant_id
    LIMIT 1;

    INSERT INTO catalog_orders (
        tenant_id,
        order_ref,
        catalog_type,
        service_id,
        subservice_id,
        provider_id,
        variant_id,
        offer_id,
        referral_code_id,
        referral_code,
        referral_discount,
        influencer_id,
        influencer_name,
        client_user_id,
        client_name,
        client_mobile,
        client_email,
        scheduled_date,
        scheduled_start,
        scheduled_end,
        quantity,
        unit_price,
        discount_amount,
        offer_discount,
        total_discount,
        total_tax,
        total_amount,
        amount_paid,
        balance_amount,
        payment_stage,
        completed_payment_at,
        payment_mode,
        advance_type,
        advance_value,
        advance_amount,
        is_advance_refundable,
        payment_status,
        currency_code,
        notes,
        meta,
        created_by
    )
    VALUES (
        p_tenant_id,
        v_order_ref,
        p_catalog_type,
        p_service_id,
        p_subservice_id,
        p_provider_id,
        p_variant_id,
        p_offer_id,
        p_referral_code_id,
        p_referral_code,
        p_referral_discount,
        p_influencer_id,
        p_influencer_name,
        p_client_user_id,
        p_client_name,
        p_client_mobile,
        p_client_email,
        p_scheduled_date,
        p_scheduled_start,
        p_scheduled_end,
        p_quantity,
        p_unit_price,
        p_discount_amount,
        p_offer_discount,
        p_total_discount,
        p_total_tax,
        p_total_amount,
        v_final_amount_paid,
        v_balance_amount,
        v_payment_stage,
        v_completed_payment_at,
        v_payment_mode,
        v_advance_type,
        v_advance_value,
        v_advance_amount,
        v_is_advance_refundable,
        v_payment_status,
        p_currency_code,
        p_notes,
        p_meta,
        p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    IF p_offer_id IS NOT NULL THEN
        UPDATE catalog_offers
        SET usage_count = usage_count + 1
        WHERE id = p_offer_id;

        INSERT INTO catalog_offer_usage (
            offer_id,
            order_id,
            tenant_id,
            client_mobile,
            discount_given
        )
        VALUES (
            p_offer_id,
            v_order_id,
            p_tenant_id,
            p_client_mobile,
            p_offer_discount
        );
    END IF;

    SELECT
        co.*,
        v_payment_static_qr_url AS payment_static_qr_url
    FROM catalog_orders co
    WHERE co.id = v_order_id;

END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_referral_code_validate`$$
CREATE PROCEDURE `sp_referral_code_validate`(
  IN p_code          VARCHAR(50),
  IN p_tenant_id     BIGINT,
  IN p_client_mobile VARCHAR(20)
)
BEGIN
  DECLARE v_code_id          BIGINT;
  DECLARE v_code_status      VARCHAR(20);
  DECLARE v_valid_until      DATE;
  DECLARE v_usage_limit      INT;
  DECLARE v_usage_count      INT;
  DECLARE v_per_cust_limit   INT;
  DECLARE v_customer_uses    INT DEFAULT 0;
  DECLARE v_discount_type    VARCHAR(20);
  DECLARE v_discount_value   DECIMAL(10,2);
  DECLARE v_max_discount_cap DECIMAL(10,2);
  DECLARE v_influencer_id    BIGINT;
  DECLARE v_influencer_name  VARCHAR(200);

  SELECT
    rc.id, rc.status, rc.valid_until, rc.usage_limit, rc.usage_count,
    rc.per_customer_limit, rc.discount_type, rc.discount_value,
    rc.max_discount_cap, rc.influencer_id, u.full_name
  INTO
    v_code_id, v_code_status, v_valid_until, v_usage_limit, v_usage_count,
    v_per_cust_limit, v_discount_type, v_discount_value,
    v_max_discount_cap, v_influencer_id, v_influencer_name
  FROM referral_codes rc
  JOIN influencers i ON i.id = rc.influencer_id
  JOIN users u ON u.id = i.user_id
  WHERE rc.code = UPPER(p_code) AND rc.tenant_id = p_tenant_id
  LIMIT 1;

  IF v_code_id IS NULL THEN
    SELECT 'INVALID' AS validation_status, 'Referral code not found.' AS message, NULL AS referral_code_id,
           NULL AS discount_type, NULL AS discount_value, NULL AS max_discount_cap,
           NULL AS influencer_id, NULL AS influencer_name;
  ELSEIF v_code_status != 'ACTIVE' THEN
    SELECT v_code_status AS validation_status,
           CONCAT('Referral code is ', v_code_status, '.') AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id, v_influencer_name AS influencer_name;
  ELSEIF v_valid_until IS NOT NULL AND CURDATE() > v_valid_until THEN
    UPDATE referral_codes SET status = 'EXPIRED', updated_at = NOW() WHERE id = v_code_id;
    SELECT 'EXPIRED' AS validation_status, 'Referral code has expired.' AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id, v_influencer_name AS influencer_name;
  ELSEIF v_usage_limit IS NOT NULL AND v_usage_count >= v_usage_limit THEN
    SELECT 'EXHAUSTED' AS validation_status, 'Referral code usage limit reached.' AS message,
           v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
           NULL AS max_discount_cap, v_influencer_id AS influencer_id, v_influencer_name AS influencer_name;
  ELSE
    SELECT COUNT(*) INTO v_customer_uses
    FROM referral_usage
    WHERE referral_code_id = v_code_id AND client_mobile = p_client_mobile;

    IF v_per_cust_limit IS NOT NULL AND v_customer_uses >= v_per_cust_limit THEN
      SELECT 'PER_CUSTOMER_LIMIT' AS validation_status,
             'You have already used this referral code.' AS message,
             v_code_id AS referral_code_id, NULL AS discount_type, NULL AS discount_value,
             NULL AS max_discount_cap, v_influencer_id AS influencer_id, v_influencer_name AS influencer_name;
    ELSE
      SELECT 'VALID' AS validation_status, 'Referral code is valid.' AS message,
             v_code_id AS referral_code_id, v_discount_type AS discount_type,
             v_discount_value AS discount_value, v_max_discount_cap AS max_discount_cap,
             v_influencer_id AS influencer_id, v_influencer_name AS influencer_name;
    END IF;
  END IF;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_referral_usage_record`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_usage_record`(
  IN p_referral_code_id   BIGINT,
  IN p_order_id           BIGINT,
  IN p_tenant_id          BIGINT,
  IN p_client_mobile      VARCHAR(20),
  IN p_discount_given     DECIMAL(10,2),
  IN p_commission_amount  DECIMAL(10,2)
)
BEGIN
  INSERT INTO referral_usage (
    referral_code_id, order_id, tenant_id,
    client_mobile, discount_given, commission_amount
  )
  VALUES (
    p_referral_code_id, p_order_id, p_tenant_id,
    p_client_mobile, p_discount_given, p_commission_amount
  );

  UPDATE referral_codes
  SET usage_count = usage_count + 1, updated_at = NOW()
  WHERE id = p_referral_code_id;
  
  SELECT * FROM `referral_codes` WHERE id = p_referral_code_id;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_influencer_assigned_tenants_by_user`$$
CREATE PROCEDURE `sp_influencer_assigned_tenants_by_user`(
  IN p_user_id BIGINT
)
BEGIN
  SELECT
    it.id AS influencer_tenant_id,
    it.tenant_id,
    it.commission_type,
    it.commission_value,
    it.status AS mapping_status,
    i.id AS influencer_id,
    i.user_id,
    u.full_name AS influencer_name,
    t.name AS tenant_name,
    t.slug AS tenant_slug,
    t.status AS tenant_status
  FROM influencers i
  JOIN users u
    ON u.id = i.user_id
  JOIN influencer_tenants it
    ON it.influencer_id = i.id
   AND it.status = 'ACTIVE'
  JOIN tenants t
    ON t.id = it.tenant_id
  WHERE i.user_id = p_user_id
    AND i.status = 'ACTIVE'
  ORDER BY t.name ASC;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_influencer_assigned_tenants_by_user`$$
CREATE PROCEDURE `sp_influencer_assigned_tenants_by_user`(
  IN p_user_id BIGINT
)
BEGIN
  SELECT
    it.id AS influencer_tenant_id,
    it.tenant_id,
    it.commission_type,
    it.commission_value,
    it.status AS mapping_status,
    i.id AS influencer_id,
    i.user_id,
    u.full_name AS influencer_name,
    t.`tenant_name` AS tenant_name,
    t.status AS tenant_status
  FROM influencers i
  JOIN users u
    ON u.id = i.user_id
  JOIN influencer_tenants it
    ON it.influencer_id = i.id
   AND it.status = 'ACTIVE'
  JOIN tenants t
    ON t.id = it.tenant_id
  WHERE i.user_id = p_user_id
    AND i.status = 'ACTIVE'
  ORDER BY t.`tenant_name` ASC;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_referral_link_resolve`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_link_resolve`(
  IN p_token VARCHAR(128)
)
BEGIN
  DECLARE v_link_status    VARCHAR(20);
  DECLARE v_code_status    VARCHAR(20);
  DECLARE v_expires_at     DATETIME;
  DECLARE v_valid_until    DATE;

  SELECT rl.status, rl.expires_at, rc.status, rc.valid_until
  INTO v_link_status, v_expires_at, v_code_status, v_valid_until
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id = rl.referral_code_id
  WHERE rl.token = p_token
  LIMIT 1;

  -- Auto-expire link if past expires_at
  IF v_expires_at IS NOT NULL AND NOW() > v_expires_at AND v_link_status = 'ACTIVE' THEN
    UPDATE referral_links SET STATUS = 'EXPIRED', updated_at = NOW() WHERE token = p_token;
    SET v_link_status = 'EXPIRED';
  END IF;

  -- Auto-expire code if past valid_until
  IF v_valid_until IS NOT NULL AND CURDATE() > v_valid_until AND v_code_status = 'ACTIVE' THEN
    UPDATE referral_codes SET STATUS = 'EXPIRED', updated_at = NOW()
    WHERE id = (SELECT referral_code_id FROM referral_links WHERE token = p_token LIMIT 1);
    SET v_code_status = 'EXPIRED';
  END IF;

  SELECT
    rl.id                AS link_id,
    rl.token,
    rl.status            AS link_status,
    rl.expires_at,

    rc.id                AS referral_code_id,
    rc.code,
    rc.discount_type,
    rc.discount_value,
    rc.max_discount_cap,
    rc.per_customer_limit,
    rc.usage_limit,
    rc.usage_count,
    rc.valid_from,
    rc.valid_until,
    rc.status            AS code_status,

    t.id                 AS tenant_id,
    t.`tenant_name`               AS tenant_name,
    t.status             AS tenant_status,

    i.id                 AS influencer_id,
    u.full_name          AS influencer_name
  FROM referral_links rl
  JOIN referral_codes rc ON rc.id  = rl.referral_code_id
  JOIN tenants t         ON t.id   = rc.tenant_id
  JOIN influencers i     ON i.id   = rc.influencer_id
  JOIN users u           ON u.id   = i.user_id
  WHERE rl.token = p_token
  LIMIT 1;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_referral_code_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_code_list`(
  IN p_tenant_id     BIGINT,
  IN p_influencer_id BIGINT,
  IN p_status        VARCHAR(20)
)
BEGIN
  SELECT
    rc.*,
    u.full_name AS influencer_name,
    u.email     AS influencer_email,

    rl.id         AS referral_link_id,
    rl.token      AS referral_token,
    rl.link_url   AS referral_link_url,
    rl.qr_url     AS referral_qr_url,
    rl.expires_at AS referral_link_expires_at,
    rl.status     AS referral_link_status,
    rl.created_at AS referral_link_created_at,
    rl.updated_at AS referral_link_updated_at

  FROM referral_codes rc
  JOIN influencers i ON i.id = rc.influencer_id
  JOIN users u ON u.id = i.user_id
  LEFT JOIN referral_links rl ON rl.referral_code_id = rc.id
  WHERE rc.tenant_id = p_tenant_id
    AND (p_influencer_id IS NULL OR rc.influencer_id = p_influencer_id)
    AND (p_status IS NULL OR rc.status = p_status)
  ORDER BY rc.created_at DESC, rl.created_at DESC, rl.id DESC;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_catalog_order_update_referral`$$
CREATE PROCEDURE `sp_catalog_order_update_referral`(
  IN p_order_id            BIGINT,
  IN p_referral_code_id    BIGINT,
  IN p_referral_code       VARCHAR(50),
  IN p_referral_discount   DECIMAL(10,2),
  IN p_influencer_id       BIGINT,
  IN p_influencer_name     VARCHAR(200),
  IN p_total_discount      DECIMAL(10,2),
  IN p_total_amount        DECIMAL(10,2),
  IN p_updated_by          BIGINT
)
BEGIN
  UPDATE catalog_orders
  SET
    referral_code_id  = p_referral_code_id,
    referral_code     = p_referral_code,
    referral_discount = IFNULL(p_referral_discount, 0.00),
    influencer_id     = p_influencer_id,
    influencer_name   = p_influencer_name,
    total_discount    = p_total_discount,
    total_amount      = p_total_amount,
    updated_by        = p_updated_by,
    updated_at        = NOW()
  WHERE id = p_order_id;

  SELECT *
  FROM catalog_orders
  WHERE id = p_order_id
  LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_get_by_id`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_get_by_id`(
    IN p_order_id BIGINT
)
BEGIN
    SELECT
        co.*
    FROM catalog_orders co
    WHERE co.id = p_order_id
    LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_catalog_order_update_referral`$$
CREATE PROCEDURE `sp_catalog_order_update_referral`(
  IN p_order_id            BIGINT,
  IN p_referral_code_id    BIGINT,
  IN p_referral_code       VARCHAR(50),
  IN p_referral_discount   DECIMAL(10,2),
  IN p_influencer_id       BIGINT,
  IN p_influencer_name     VARCHAR(200),
  IN p_total_discount      DECIMAL(10,2),
  IN p_total_amount        DECIMAL(10,2),
  IN p_updated_by          BIGINT
)
BEGIN
  UPDATE catalog_orders
  SET
    referral_code_id  = p_referral_code_id,
    referral_code     = p_referral_code,
    referral_discount = IFNULL(p_referral_discount, 0.00),
    influencer_id     = p_influencer_id,
    influencer_name   = p_influencer_name,
    total_discount    = p_total_discount,
    total_amount      = p_total_amount,
    updated_at        = NOW()
  WHERE id = p_order_id;

  SELECT *
  FROM catalog_orders
  WHERE id = p_order_id
  LIMIT 1;
END$$

DELIMITER ;