ALTER TABLE catalog_orders
ADD COLUMN payment_method ENUM(
    'CASH',
    'ONLINE',
    'QR'
) NOT NULL DEFAULT 'CASH'
AFTER payment_status;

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
  
  SELECT * , v_service_name AS 'service_name' , v_marketing_id AS 'prmoto_id' FROM catalog_orders 
  WHERE id = p_id;
END$$

DELIMITER ;

CREATE TABLE `tenant_configurations` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `tenant_id` BIGINT(20) UNSIGNED NOT NULL,
  `default_currency_code` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `default_country_code` VARCHAR(10) NOT NULL DEFAULT '91' COMMENT 'Phone country dialing code like 91, 1, 55',
  `default_timezone` VARCHAR(100) NOT NULL DEFAULT 'Asia/Kolkata' COMMENT 'IANA timezone like Asia/Kolkata',
  `default_language_code` VARCHAR(20) NOT NULL DEFAULT 'en',
  `default_locale` VARCHAR(20) DEFAULT 'en-IN' COMMENT 'Locale like en-IN, pt-BR',
  `date_format` VARCHAR(30) DEFAULT 'YYYY-MM-DD',
  `time_format` VARCHAR(20) DEFAULT '24_HOUR' COMMENT '12_HOUR / 24_HOUR',
  `week_start_day` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '0=Sunday, 1=Monday',
  `default_mobile_country_iso2` VARCHAR(5) DEFAULT 'IN' COMMENT 'IN, US, BR',
  `default_whatsapp_country_code` VARCHAR(10) DEFAULT NULL,
  `default_tax_country_code` VARCHAR(5) DEFAULT NULL,
  `default_tax_name` VARCHAR(100) DEFAULT NULL COMMENT 'GST, VAT, Sales Tax',
  `default_tax_percentage` DECIMAL(10,2) DEFAULT NULL,
  `default_decimal_places` TINYINT(2) NOT NULL DEFAULT 2,
  `default_thousand_separator` VARCHAR(5) DEFAULT ',',
  `default_decimal_separator` VARCHAR(5) DEFAULT '.',
  `booking_slot_interval_minutes` INT(11) NOT NULL DEFAULT 15,
  `booking_buffer_before_minutes` INT(11) NOT NULL DEFAULT 0,
  `booking_buffer_after_minutes` INT(11) NOT NULL DEFAULT 0,
  `allow_guest_booking` TINYINT(1) NOT NULL DEFAULT 1,
  `allow_online_payment` TINYINT(1) NOT NULL DEFAULT 1,
  `default_payment_mode` VARCHAR(30) DEFAULT 'FULL_PAYMENT',
  `default_currency_symbol` VARCHAR(10) DEFAULT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_by` BIGINT(20) UNSIGNED DEFAULT NULL,
  `updated_by` BIGINT(20) UNSIGNED DEFAULT NULL,
  `created_on` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_on` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tenant_configurations_tenant_id` (`tenant_id`),
  KEY `idx_tenant_configurations_status` (`status`),
  CONSTRAINT `fk_tenant_configurations_tenant`
    FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_tenant_configuration_upsert`$$
CREATE PROCEDURE `sp_tenant_configuration_upsert`(
    IN p_tenant_id BIGINT,
    IN p_default_currency_code VARCHAR(10),
    IN p_default_country_code VARCHAR(10),
    IN p_default_timezone VARCHAR(100),
    IN p_default_language_code VARCHAR(20),
    IN p_default_locale VARCHAR(20),
    IN p_date_format VARCHAR(30),
    IN p_time_format VARCHAR(20),
    IN p_week_start_day TINYINT,
    IN p_default_mobile_country_iso2 VARCHAR(5),
    IN p_default_whatsapp_country_code VARCHAR(10),
    IN p_default_tax_country_code VARCHAR(5),
    IN p_default_tax_name VARCHAR(100),
    IN p_default_tax_percentage DECIMAL(10,2),
    IN p_default_decimal_places TINYINT,
    IN p_default_thousand_separator VARCHAR(5),
    IN p_default_decimal_separator VARCHAR(5),
    IN p_booking_slot_interval_minutes INT,
    IN p_booking_buffer_before_minutes INT,
    IN p_booking_buffer_after_minutes INT,
    IN p_allow_guest_booking TINYINT,
    IN p_allow_online_payment TINYINT,
    IN p_default_payment_mode VARCHAR(30),
    IN p_default_currency_symbol VARCHAR(10),
    IN p_updated_by BIGINT
)
BEGIN
    DECLARE v_exists BIGINT DEFAULT 0;

    SELECT COUNT(1)
      INTO v_exists
    FROM tenant_configurations
    WHERE tenant_id = p_tenant_id;

    IF v_exists > 0 THEN
        UPDATE tenant_configurations
        SET
            default_currency_code = COALESCE(p_default_currency_code, default_currency_code),
            default_country_code = COALESCE(p_default_country_code, default_country_code),
            default_timezone = COALESCE(p_default_timezone, default_timezone),
            default_language_code = COALESCE(p_default_language_code, default_language_code),
            default_locale = COALESCE(p_default_locale, default_locale),
            date_format = COALESCE(p_date_format, date_format),
            time_format = COALESCE(p_time_format, time_format),
            week_start_day = COALESCE(p_week_start_day, week_start_day),
            default_mobile_country_iso2 = COALESCE(p_default_mobile_country_iso2, default_mobile_country_iso2),
            default_whatsapp_country_code = COALESCE(p_default_whatsapp_country_code, default_whatsapp_country_code),
            default_tax_country_code = COALESCE(p_default_tax_country_code, default_tax_country_code),
            default_tax_name = COALESCE(p_default_tax_name, default_tax_name),
            default_tax_percentage = COALESCE(p_default_tax_percentage, default_tax_percentage),
            default_decimal_places = COALESCE(p_default_decimal_places, default_decimal_places),
            default_thousand_separator = COALESCE(p_default_thousand_separator, default_thousand_separator),
            default_decimal_separator = COALESCE(p_default_decimal_separator, default_decimal_separator),
            booking_slot_interval_minutes = COALESCE(p_booking_slot_interval_minutes, booking_slot_interval_minutes),
            booking_buffer_before_minutes = COALESCE(p_booking_buffer_before_minutes, booking_buffer_before_minutes),
            booking_buffer_after_minutes = COALESCE(p_booking_buffer_after_minutes, booking_buffer_after_minutes),
            allow_guest_booking = COALESCE(p_allow_guest_booking, allow_guest_booking),
            allow_online_payment = COALESCE(p_allow_online_payment, allow_online_payment),
            default_payment_mode = COALESCE(p_default_payment_mode, default_payment_mode),
            default_currency_symbol = COALESCE(p_default_currency_symbol, default_currency_symbol),
            updated_by = p_updated_by,
            updated_on = NOW()
        WHERE tenant_id = p_tenant_id;
    ELSE
        INSERT INTO tenant_configurations
        (
            tenant_id,
            default_currency_code,
            default_country_code,
            default_timezone,
            default_language_code,
            default_locale,
            date_format,
            time_format,
            week_start_day,
            default_mobile_country_iso2,
            default_whatsapp_country_code,
            default_tax_country_code,
            default_tax_name,
            default_tax_percentage,
            default_decimal_places,
            default_thousand_separator,
            default_decimal_separator,
            booking_slot_interval_minutes,
            booking_buffer_before_minutes,
            booking_buffer_after_minutes,
            allow_guest_booking,
            allow_online_payment,
            default_payment_mode,
            default_currency_symbol,
            created_by,
            updated_by
        )
        VALUES
        (
            p_tenant_id,
            COALESCE(p_default_currency_code, 'INR'),
            COALESCE(p_default_country_code, '91'),
            COALESCE(p_default_timezone, 'Asia/Kolkata'),
            COALESCE(p_default_language_code, 'en'),
            COALESCE(p_default_locale, 'en-IN'),
            COALESCE(p_date_format, 'YYYY-MM-DD'),
            COALESCE(p_time_format, '24_HOUR'),
            COALESCE(p_week_start_day, 1),
            COALESCE(p_default_mobile_country_iso2, 'IN'),
            COALESCE(p_default_whatsapp_country_code, p_default_country_code, '91'),
            p_default_tax_country_code,
            p_default_tax_name,
            p_default_tax_percentage,
            COALESCE(p_default_decimal_places, 2),
            COALESCE(p_default_thousand_separator, ','),
            COALESCE(p_default_decimal_separator, '.'),
            COALESCE(p_booking_slot_interval_minutes, 15),
            COALESCE(p_booking_buffer_before_minutes, 0),
            COALESCE(p_booking_buffer_after_minutes, 0),
            COALESCE(p_allow_guest_booking, 1),
            COALESCE(p_allow_online_payment, 1),
            COALESCE(p_default_payment_mode, 'FULL_PAYMENT'),
            p_default_currency_symbol,
            p_updated_by,
            p_updated_by
        );
    END IF;

    SELECT
        id,
        tenant_id,
        default_currency_code,
        default_country_code,
        default_timezone,
        default_language_code,
        default_locale,
        date_format,
        time_format,
        week_start_day,
        default_mobile_country_iso2,
        default_whatsapp_country_code,
        default_tax_country_code,
        default_tax_name,
        default_tax_percentage,
        default_decimal_places,
        default_thousand_separator,
        default_decimal_separator,
        booking_slot_interval_minutes,
        booking_buffer_before_minutes,
        booking_buffer_after_minutes,
        allow_guest_booking,
        allow_online_payment,
        default_payment_mode,
        default_currency_symbol,
        status,
        created_by,
        updated_by,
        created_on,
        updated_on
    FROM tenant_configurations
    WHERE tenant_id = p_tenant_id
    LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_tenant_configuration_get_by_tenant_id`$$
CREATE PROCEDURE `sp_tenant_configuration_get_by_tenant_id`(
    IN p_tenant_id BIGINT
)
BEGIN
    SELECT
        id,
        tenant_id,
        default_currency_code,
        default_country_code,
        default_timezone,
        default_language_code,
        default_locale,
        `date_format`,
        `time_format`,
        week_start_day,
        default_mobile_country_iso2,
        default_whatsapp_country_code,
        default_tax_country_code,
        default_tax_name,
        default_tax_percentage,
        default_decimal_places,
        default_thousand_separator,
        default_decimal_separator,
        booking_slot_interval_minutes,
        booking_buffer_before_minutes,
        booking_buffer_after_minutes,
        allow_guest_booking,
        allow_online_payment,
        default_payment_mode,
        default_currency_symbol,
        `status`,
        created_by,
        updated_by,
        created_on,
        updated_on
    FROM tenant_configurations
    WHERE tenant_id = p_tenant_id
    LIMIT 1;
END$$

DELIMITER ;

ALTER TABLE `tenant_configurations`
ADD COLUMN `static_payment_qr_url` VARCHAR(500) DEFAULT NULL
AFTER `default_currency_symbol`;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_tenant_configuration_get_by_tenant_id`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_configuration_get_by_tenant_id`(
    IN p_tenant_id BIGINT
)
BEGIN
    SELECT
        id,
        tenant_id,
        default_currency_code,
        default_country_code,
        default_timezone,
        default_language_code,
        default_locale,
        `date_format`,
        `time_format`,
        week_start_day,
        default_mobile_country_iso2,
        default_whatsapp_country_code,
        default_tax_country_code,
        default_tax_name,
        default_tax_percentage,
        default_decimal_places,
        default_thousand_separator,
        default_decimal_separator,
        booking_slot_interval_minutes,
        booking_buffer_before_minutes,
        booking_buffer_after_minutes,
        allow_guest_booking,
        allow_online_payment,
        default_payment_mode,
        default_currency_symbol,
        `status`,
        created_by,
        updated_by,
        created_on,
        updated_on,
        `static_payment_qr_url`
    FROM tenant_configurations
    WHERE tenant_id = p_tenant_id
    LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id BIGINT,
    IN p_catalog_type VARCHAR(50),
    IN p_service_id BIGINT,
    IN p_subservice_id BIGINT,
    IN p_provider_id BIGINT,
    IN p_variant_id BIGINT,
    IN p_offer_id BIGINT,
    IN p_client_user_id BIGINT,
    IN p_client_name VARCHAR(200),
    IN p_client_mobile VARCHAR(20),
    IN p_client_email VARCHAR(255),
    IN p_scheduled_date DATE,
    IN p_scheduled_start TIME,
    IN p_scheduled_end TIME,
    IN p_quantity DECIMAL(10,2),
    IN p_unit_price DECIMAL(10,2),
    IN p_discount_amount DECIMAL(10,2),
    IN p_offer_discount DECIMAL(10,2),

    /* Actual service value */
    IN p_total_amount DECIMAL(10,2),

    /* Amount customer is paying now */
    IN p_amount_paid DECIMAL(10,2),

    IN p_currency_code VARCHAR(10),
    IN p_notes TEXT,
    IN p_meta JSON,
    IN p_created_by BIGINT
)
BEGIN

    DECLARE v_order_ref VARCHAR(100);
    DECLARE v_order_id BIGINT;

    DECLARE v_payment_mode VARCHAR(30);
    DECLARE v_advance_type VARCHAR(20);
    DECLARE v_advance_value DECIMAL(10,2);
    DECLARE v_advance_amount DECIMAL(10,2);
    DECLARE v_is_advance_refundable TINYINT(1);

    DECLARE v_balance_amount DECIMAL(10,2);
    DECLARE v_payment_stage VARCHAR(30);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_payment_static_qr_url VARCHAR(2000);
    DECLARE v_completed_payment_at DATETIME;
    
    INSERT INTO `aks_logs`(`logs`)VALUES(p_total_amount);

    /* ----------------------------------------
       Generate Order Reference
    ----------------------------------------- */

    SET v_order_ref = CONCAT(
        'ORD-',
        DATE_FORMAT(NOW(), '%Y%m%d'),
        '-',
        LPAD(FLOOR(RAND() * 999999), 6, '0')
    );

    /* ----------------------------------------
       Read Variant Payment Configuration
    ----------------------------------------- */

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

    /* ----------------------------------------
       Calculate Balance
    ----------------------------------------- */
    
    SET p_amount_paid =0;

    SET v_balance_amount = 0 ; -- p_total_amount;

    /* ----------------------------------------
       Payment Stage
    ----------------------------------------- */

        SET v_payment_stage = 'UNPAID';
        SET v_payment_status = 'PENDING';
        SET v_completed_payment_at = NULL;
        
        
        SELECT `static_payment_qr_url` INTO v_payment_static_qr_url FROM `tenant_configurations` 
        WHERE `tenant_id` = p_tenant_id LIMIT 1;

    /* ----------------------------------------
       Insert Order
    ----------------------------------------- */

    INSERT INTO catalog_orders
    (
        tenant_id,
        order_ref,
        catalog_type,

        service_id,
        subservice_id,
        provider_id,
        variant_id,
        offer_id,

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
    VALUES
    (
        p_tenant_id,
        v_order_ref,
        p_catalog_type,

        p_service_id,
        p_subservice_id,
        p_provider_id,
        p_variant_id,
        p_offer_id,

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

        p_total_amount,

        p_amount_paid,
        p_total_amount,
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

    /* ----------------------------------------
       Offer Usage Tracking
    ----------------------------------------- */

    IF p_offer_id IS NOT NULL THEN

        UPDATE catalog_offers
        SET usage_count = usage_count + 1
        WHERE id = p_offer_id;

        INSERT INTO catalog_offer_usage
        (
            offer_id,
            order_id,
            tenant_id,
            client_mobile,
            discount_given
        )
        VALUES
        (
            p_offer_id,
            v_order_id,
            p_tenant_id,
            p_client_mobile,
            p_offer_discount
        );

    END IF;

    /* ----------------------------------------
       Return Created Order
    ----------------------------------------- */

    SELECT * , v_payment_static_qr_url AS 'payment_static_qr_url'
    FROM catalog_orders
    WHERE id = v_order_id;

END$$

DELIMITER ;