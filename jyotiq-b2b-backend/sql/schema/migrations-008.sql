
-- 1) Tenant payment method fee config
DROP TABLE IF EXISTS tenant_payment_method_fees;

CREATE TABLE tenant_payment_method_fees (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  payment_method ENUM('CREDIT_CARD','DEBIT_CARD','CASH','QR','PAYMENT_GATEWAY') NOT NULL,
  fee_type ENUM('PERCENTAGE','FIXED') NOT NULL,
  fee_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  STATUS ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_by BIGINT UNSIGNED DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_tenant_payment_method (tenant_id, payment_method),
  KEY idx_tenant_payment_method_status (tenant_id, payment_method, STATUS)
);

-- 2) Extend catalog_orders
ALTER TABLE catalog_orders
  ADD COLUMN booking_method ENUM('CATALOG','MANUAL') NOT NULL DEFAULT 'CATALOG' AFTER catalog_type,
  ADD COLUMN payment_method_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER total_tax;

  DELIMITER $$

DROP PROCEDURE IF EXISTS sp_tenant_payment_method_fee_get $$

CREATE PROCEDURE sp_tenant_payment_method_fee_get(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_payment_method VARCHAR(30)
)
BEGIN
  SELECT
    id,
    tenant_id,
    payment_method,
    fee_type,
    fee_value,
    status
  FROM tenant_payment_method_fees
  WHERE tenant_id = p_tenant_id
    AND payment_method = p_payment_method
    AND status = 'ACTIVE'
  LIMIT 1;
END $$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_booking_method VARCHAR(20),
    IN p_catalog_type VARCHAR(30),
    IN p_payment_method VARCHAR(30),
    IN p_service_id BIGINT UNSIGNED,
    IN p_subservice_id BIGINT UNSIGNED,
    IN p_provider_id BIGINT UNSIGNED,
    IN p_variant_id BIGINT UNSIGNED,
    IN p_offer_id BIGINT UNSIGNED,
    IN p_referral_code_id BIGINT UNSIGNED,
    IN p_referral_code VARCHAR(100),
    IN p_referral_discount DECIMAL(12,2),
    IN p_influencer_id BIGINT UNSIGNED,
    IN p_influencer_name VARCHAR(255),
    IN p_client_user_id BIGINT UNSIGNED,
    IN p_client_name VARCHAR(255),
    IN p_client_mobile VARCHAR(30),
    IN p_client_email VARCHAR(255),
    IN p_scheduled_date DATE,
    IN p_scheduled_start TIME,
    IN p_scheduled_end TIME,
    IN p_quantity INT,
    IN p_unit_price DECIMAL(12,2),
    IN p_discount_amount DECIMAL(12,2),
    IN p_offer_discount DECIMAL(12,2),
    IN p_total_discount DECIMAL(12,2),
    IN p_total_tax DECIMAL(12,2),
    IN p_payment_method_fee DECIMAL(12,2),
    IN p_total_amount DECIMAL(12,2),
    IN p_amount_paid DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_notes TEXT,
    IN p_meta JSON,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_order_id BIGINT UNSIGNED;

    INSERT INTO catalog_orders (
        tenant_id,
        booking_method,
        catalog_type,
        payment_method,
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
        payment_method_fee,
        total_amount,
        amount_paid,
        currency_code,
        notes,
        meta,
        order_status,
        payment_status,
        created_by
    ) VALUES (
        p_tenant_id,
        p_booking_method,
        p_catalog_type,
        p_payment_method,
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
        p_payment_method_fee,
        p_total_amount,
        p_amount_paid,
        p_currency_code,
        p_notes,
        p_meta,
        'PENDING',
        CASE WHEN COALESCE(p_amount_paid, 0) > 0 THEN 'PARTIAL' ELSE 'PENDING' END,
        p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    SELECT *
    FROM catalog_orders
    WHERE id = v_order_id;
END$$

DELIMITER ;



ALTER TABLE catalog_orders
MODIFY COLUMN payment_method ENUM(
  'CREDIT_CARD',
  'DEBIT_CARD',
  'CASH',
  'QR',
  'PAYMENT_GATEWAY',
  'ONLINE'
) DEFAULT NULL;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_tenant_payment_method_fee_get_all $$
CREATE PROCEDURE sp_tenant_payment_method_fee_get_all(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        tenant_id,
        payment_method,
        fee_type,
        fee_value,
        status,
        created_by,
        created_at,
        updated_at
    FROM tenant_payment_method_fees
    WHERE tenant_id = p_tenant_id
    ORDER BY payment_method;
END $$

DROP PROCEDURE IF EXISTS sp_tenant_payment_method_fee_upsert $$
CREATE PROCEDURE sp_tenant_payment_method_fee_upsert(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_payment_method VARCHAR(30),
    IN p_fee_type VARCHAR(20),
    IN p_fee_value DECIMAL(12,2),
    IN p_status VARCHAR(20),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO tenant_payment_method_fees (
        tenant_id,
        payment_method,
        fee_type,
        fee_value,
        status,
        created_by
    )
    VALUES (
        p_tenant_id,
        p_payment_method,
        p_fee_type,
        p_fee_value,
        COALESCE(p_status, 'ACTIVE'),
        p_created_by
    )
    ON DUPLICATE KEY UPDATE
        fee_type = VALUES(fee_type),
        fee_value = VALUES(fee_value),
        status = VALUES(status),
        updated_at = CURRENT_TIMESTAMP;

    SELECT
        id,
        tenant_id,
        payment_method,
        fee_type,
        fee_value,
        status,
        created_by,
        created_at,
        updated_at
    FROM tenant_payment_method_fees
    WHERE tenant_id = p_tenant_id
      AND payment_method = p_payment_method
    LIMIT 1;
END $$

DROP PROCEDURE IF EXISTS sp_tenant_payment_method_fee_delete $$
CREATE PROCEDURE sp_tenant_payment_method_fee_delete(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_payment_method VARCHAR(30)
)
BEGIN
    DELETE FROM tenant_payment_method_fees
    WHERE tenant_id = p_tenant_id
      AND payment_method = p_payment_method;

    SELECT ROW_COUNT() AS affected_rows;
END $$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_details`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_details`(
    IN p_tenant_id BIGINT,
    IN p_order_id BIGINT
)
BEGIN
    SELECT
        id,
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
        referral_discount,
        influencer_id,
        influencer_name,
        total_discount,
        total_tax,
        total_amount,
        amount_paid,
        balance_amount,
        payment_stage,
        completed_payment_at,
        currency_code,
        payment_mode,
        advance_type,
        advance_value,
        advance_amount,
        is_advance_refundable,
        payment_status,
        payment_method,
        razorpay_order_id,
        razorpay_payment_id,
        order_status,
        notes,
        meta,
        webhook_sent,
        webhook_sent_at,
        created_by,
        created_at,
        updated_at
    FROM catalog_orders
    WHERE tenant_id = p_tenant_id
      AND id = p_order_id
    LIMIT 1;

    SELECT
        id,
        order_id,
        variant_id,
        variant_name,
        quantity,
        unit_price,
        discount_amount,
        discount_source,
        tax_percentage,
        tax_amount,
        line_total,
        meta,
        created_at
    FROM catalog_order_items
    WHERE order_id = p_order_id
    ORDER BY id ASC;
END$$

DELIMITER ;

ALTER TABLE catalog_orders
    ADD COLUMN has_extra_purchase TINYINT(1) NOT NULL DEFAULT 0 AFTER payment_method_fee,
    ADD COLUMN extra_purchase_notes TEXT NULL AFTER has_extra_purchase,
    ADD COLUMN extra_purchase_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER extra_purchase_notes;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_booking_method VARCHAR(20),
    IN p_catalog_type VARCHAR(30),
    IN p_payment_method VARCHAR(30),
    IN p_service_id BIGINT UNSIGNED,
    IN p_subservice_id BIGINT UNSIGNED,
    IN p_provider_id BIGINT UNSIGNED,
    IN p_variant_id BIGINT UNSIGNED,
    IN p_offer_id BIGINT UNSIGNED,
    IN p_referral_code_id BIGINT UNSIGNED,
    IN p_referral_code VARCHAR(100),
    IN p_referral_discount DECIMAL(12,2),
    IN p_influencer_id BIGINT UNSIGNED,
    IN p_influencer_name VARCHAR(255),
    IN p_client_user_id BIGINT UNSIGNED,
    IN p_client_name VARCHAR(255),
    IN p_client_mobile VARCHAR(30),
    IN p_client_email VARCHAR(255),
    IN p_scheduled_date DATE,
    IN p_scheduled_start TIME,
    IN p_scheduled_end TIME,
    IN p_quantity INT,
    IN p_unit_price DECIMAL(12,2),
    IN p_discount_amount DECIMAL(12,2),
    IN p_offer_discount DECIMAL(12,2),
    IN p_total_discount DECIMAL(12,2),
    IN p_total_tax DECIMAL(12,2),
    IN p_payment_method_fee DECIMAL(12,2),
    IN p_has_extra_purchase TINYINT(1),
    IN p_extra_purchase_notes TEXT,
    IN p_extra_purchase_amount DECIMAL(12,2),
    IN p_total_amount DECIMAL(12,2),
    IN p_amount_paid DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_notes TEXT,
    IN p_meta JSON,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_order_id BIGINT UNSIGNED;

    INSERT INTO catalog_orders (
        tenant_id,
        booking_method,
        catalog_type,
        payment_method,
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
        payment_method_fee,
        has_extra_purchase,
        extra_purchase_notes,
        extra_purchase_amount,
        total_amount,
        amount_paid,
        currency_code,
        notes,
        meta,
        order_status,
        payment_status,
        created_by
    ) VALUES (
        p_tenant_id,
        p_booking_method,
        p_catalog_type,
        p_payment_method,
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
        p_payment_method_fee,
        p_has_extra_purchase,
        p_extra_purchase_notes,
        p_extra_purchase_amount,
        p_total_amount,
        CASE
            WHEN UPPER(COALESCE(p_booking_method, '')) = 'MANUAL' THEN p_total_amount
            ELSE p_amount_paid
        END,
        p_currency_code,
        p_notes,
        p_meta,
        CASE
            WHEN UPPER(COALESCE(p_booking_method, '')) = 'MANUAL' THEN 'COMPLETED'
            ELSE 'PENDING'
        END,
        CASE
            WHEN UPPER(COALESCE(p_booking_method, '')) = 'MANUAL' THEN 'PAID'
            WHEN COALESCE(p_amount_paid, 0) > 0 THEN 'PARTIAL'
            ELSE 'PENDING'
        END,
        p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    SELECT *
    FROM catalog_orders
    WHERE id = v_order_id;
END$$

DELIMITER ;

ALTER TABLE catalog_orders
MODIFY COLUMN payment_method ENUM(
  'CASH',
  'CREDIT_CARD',
  'DEBIT_CARD',
  'QR',
  'PAYMENT_GATEWAY'
) NOT NULL DEFAULT 'CASH';

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_update_status`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_update_status`(
  IN p_id BIGINT UNSIGNED,
  IN p_order_status VARCHAR(30),
  IN p_payment_status VARCHAR(20),
  IN p_razorpay_order_id VARCHAR(255),
  IN p_razorpay_payment_id VARCHAR(255),
  IN p_amount_paid DECIMAL(28,6),
  IN p_payment_method VARCHAR(50),
  IN p_payment_method_fee DECIMAL(12,2),
  IN p_total_amount DECIMAL(12,2),
  IN p_balance_amount DECIMAL(12,2),
  IN p_payment_stage VARCHAR(30)
)
BEGIN
   DECLARE v_tenant_id BIGINT UNSIGNED;
   DECLARE v_service_id BIGINT UNSIGNED;
   DECLARE v_marketing_id VARCHAR(200);
   DECLARE v_service_name VARCHAR(200);

   SELECT tenant_id, service_id
   INTO v_tenant_id, v_service_id
   FROM catalog_orders
   WHERE id = p_id
   LIMIT 1;

   SELECT name
   INTO v_service_name
   FROM catalog_services
   WHERE id = v_service_id
   LIMIT 1;

   SELECT prmoto_id
   INTO v_marketing_id
   FROM tenants
   WHERE id = v_tenant_id
   LIMIT 1;

   UPDATE catalog_orders
   SET
     order_status = COALESCE(p_order_status, order_status),
     payment_status = COALESCE(p_payment_status, payment_status),
     razorpay_order_id = COALESCE(p_razorpay_order_id, razorpay_order_id),
     razorpay_payment_id = COALESCE(p_razorpay_payment_id, razorpay_payment_id),
     amount_paid = COALESCE(p_amount_paid, amount_paid),
     payment_method = COALESCE(p_payment_method, payment_method),
     payment_method_fee = COALESCE(p_payment_method_fee, payment_method_fee),
     total_amount = COALESCE(p_total_amount, total_amount),
     balance_amount = COALESCE(p_balance_amount, balance_amount),
     payment_stage = COALESCE(p_payment_stage, payment_stage),
     completed_payment_at = CASE
       WHEN COALESCE(p_payment_status, payment_status) = 'PAID' THEN NOW()
       ELSE completed_payment_at
     END
   WHERE id = p_id;

   SELECT *,
          v_service_name AS service_name,
          v_marketing_id AS prmoto_id,
          DATE_FORMAT(scheduled_date, '%Y-%m-%d') AS scheduled_date
   FROM catalog_orders
   WHERE id = p_id;
END$$

DELIMITER ;