-- Add is_addon to catalog_variants
ALTER TABLE `catalog_variants`
  ADD COLUMN `is_addon` TINYINT(1) NOT NULL DEFAULT 0
    COMMENT '1 = addon, can only be added alongside a non-addon variant'
  AFTER `sort_order`;

-- Add totals to catalog_orders
ALTER TABLE `catalog_orders`
  ADD COLUMN `total_discount` DECIMAL(10,2) NOT NULL DEFAULT '0.00'
    COMMENT 'Sum of all variant-level + offer discounts across items'
    AFTER `offer_discount`,
  ADD COLUMN `total_tax` DECIMAL(10,2) NOT NULL DEFAULT '0.00'
    COMMENT 'Reserved for future tax calculation'
    AFTER `total_discount`;

    DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id         BIGINT,
    IN p_catalog_type      VARCHAR(50),
    IN p_service_id        BIGINT,
    IN p_subservice_id     BIGINT,
    IN p_provider_id       BIGINT,
    IN p_variant_id        BIGINT,      -- primary variant (kept for backward compat)
    IN p_offer_id          BIGINT,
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
    IN p_total_discount    DECIMAL(10,2), -- NEW: sum of all discounts
    IN p_total_tax         DECIMAL(10,2), -- NEW: reserved
    IN p_total_amount      DECIMAL(10,2),
    IN p_amount_paid       DECIMAL(10,2),
    IN p_currency_code     VARCHAR(10),
    IN p_notes             TEXT,
    IN p_meta              JSON,
    IN p_created_by        BIGINT,
    IN p_items_json        JSON           -- NEW: array of order line items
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

    -- Items loop variables (MySQL 5.7 JSON index loop)
    DECLARE v_item_count    INT;
    DECLARE v_idx           INT DEFAULT 0;
    DECLARE v_variant_id    BIGINT;
    DECLARE v_variant_name  VARCHAR(200);
    DECLARE v_quantity      DECIMAL(10,2);
    DECLARE v_unit_price    DECIMAL(10,2);
    DECLARE v_discount      DECIMAL(10,2);
    DECLARE v_line_total    DECIMAL(10,2);
    DECLARE v_item_meta     JSON;

    /* ── Order Reference ─────────────────────────────── */
    SET v_order_ref = CONCAT(
        'ORD-',
        DATE_FORMAT(NOW(), '%Y%m%d'),
        '-',
        LPAD(FLOOR(RAND() * 999999), 6, '0')
    );

    /* ── Read Primary Variant Payment Config ─────────── */
    SELECT
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable
    INTO
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable
    FROM catalog_variants
    WHERE id = p_variant_id
    LIMIT 1;

    /* ── Payment Stage ───────────────────────────────── */
    SET p_amount_paid          = 0;
    SET v_payment_stage        = 'UNPAID';
    SET v_payment_status       = 'PENDING';
    SET v_completed_payment_at = NULL;

    SELECT `static_payment_qr_url`
    INTO   v_payment_static_qr_url
    FROM   `tenant_configurations`
    WHERE  `tenant_id` = p_tenant_id
    LIMIT  1;

    /* ── Insert catalog_orders ───────────────────────── */
    INSERT INTO catalog_orders (
        tenant_id, order_ref, catalog_type,
        service_id, subservice_id, provider_id, variant_id, offer_id,
        client_user_id, client_name, client_mobile, client_email,
        scheduled_date, scheduled_start, scheduled_end,
        quantity, unit_price, discount_amount, offer_discount,
        total_discount, total_tax,
        total_amount, amount_paid, balance_amount,
        payment_stage, completed_payment_at,
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable,
        payment_status, currency_code, notes, meta, created_by
    )
    VALUES (
        p_tenant_id, v_order_ref, p_catalog_type,
        p_service_id, p_subservice_id, p_provider_id, p_variant_id, p_offer_id,
        p_client_user_id, p_client_name, p_client_mobile, p_client_email,
        p_scheduled_date, p_scheduled_start, p_scheduled_end,
        p_quantity, p_unit_price, p_discount_amount, p_offer_discount,
        p_total_discount, p_total_tax,
        p_total_amount, p_amount_paid, p_total_amount,
        v_payment_stage, v_completed_payment_at,
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable,
        v_payment_status, p_currency_code, p_notes, p_meta, p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    /* ── Insert catalog_order_items (JSON loop) ──────── */
    IF p_items_json IS NOT NULL THEN
        SET v_item_count = JSON_LENGTH(p_items_json);
        SET v_idx = 0;

        WHILE v_idx < v_item_count DO
            SET v_variant_id   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantId')));
            SET v_variant_name = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantName')));
            SET v_quantity     = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].quantity')));
            SET v_unit_price   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].unitPrice')));
            SET v_discount     = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].discountAmount'))), 0);
            SET v_line_total   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].lineTotal')));
            SET v_item_meta    = JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].meta'));

            INSERT INTO catalog_order_items (
                order_id, variant_id, variant_name,
                quantity, unit_price, discount_amount, line_total, meta
            )
            VALUES (
                v_order_id, v_variant_id, v_variant_name,
                v_quantity, v_unit_price, v_discount, v_line_total, v_item_meta
            );

            SET v_idx = v_idx + 1;
        END WHILE;
    END IF;

    /* ── Offer Usage ──────────────────────────────────── */
    IF p_offer_id IS NOT NULL THEN
        UPDATE catalog_offers
        SET    usage_count = usage_count + 1
        WHERE  id = p_offer_id;

        INSERT INTO catalog_offer_usage (
            offer_id, order_id, tenant_id, client_mobile, discount_given
        )
        VALUES (
            p_offer_id, v_order_id, p_tenant_id,
            p_client_mobile, p_offer_discount
        );
    END IF;

    /* ── Return ────────────────────────────────────────── */
    SELECT *, v_payment_static_qr_url AS payment_static_qr_url
    FROM   catalog_orders
    WHERE  id = v_order_id;

END$$

DELIMITER ;

ALTER TABLE `catalog_order_items`
  ADD COLUMN `tax_percentage` DECIMAL(5,2) NOT NULL DEFAULT '0.00' AFTER `discount_amount`,
  ADD COLUMN `tax_amount` DECIMAL(10,2) NOT NULL DEFAULT '0.00' AFTER `tax_percentage`;

ALTER TABLE `catalog_order_items`
  ADD COLUMN `discount_source` ENUM('NONE','SERVICE','VARIANT','OFFER') NOT NULL DEFAULT 'NONE' AFTER `discount_amount`;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_catalog_service_get_by_id`$$
CREATE PROCEDURE `sp_catalog_service_get_by_id`(
    IN p_service_id BIGINT
)
BEGIN
    SELECT
        id,
        tenant_id,
        parent_id,
        name,
        discount_type,
        discount_value,
        discount_label,
        status
    FROM catalog_services
    WHERE id = p_service_id
    LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_country_tax_config_by_currency`$$
CREATE PROCEDURE `sp_country_tax_config_by_currency`(
    IN p_currency_code VARCHAR(10)
)
BEGIN
    SELECT
        id,
        country_code,
        country_name,
        tax_name,
        tax_code,
        tax_percentage,
        currency_code,
        is_active
    FROM country_tax_config
    WHERE currency_code = p_currency_code
      AND is_active = 1
    LIMIT 1;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id         BIGINT,
    IN p_catalog_type      VARCHAR(50),
    IN p_service_id        BIGINT,
    IN p_subservice_id     BIGINT,
    IN p_provider_id       BIGINT,
    IN p_variant_id        BIGINT,      -- primary variant (kept for backward compat)
    IN p_offer_id          BIGINT,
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
    IN p_total_discount    DECIMAL(10,2), -- NEW: sum of all discounts
    IN p_total_tax         DECIMAL(10,2), -- NEW: reserved
    IN p_total_amount      DECIMAL(10,2),
    IN p_amount_paid       DECIMAL(10,2),
    IN p_currency_code     VARCHAR(10),
    IN p_notes             TEXT,
    IN p_meta              JSON,
    IN p_created_by        BIGINT,
    IN p_items_json        JSON           -- NEW: array of order line items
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
    DECLARE v_tax_percentage DECIMAL(5,2);
    DECLARE v_tax_amount DECIMAL(10,2);

    -- Items loop variables (MySQL 5.7 JSON index loop)
    DECLARE v_item_count    INT;
    DECLARE v_idx           INT DEFAULT 0;
    DECLARE v_variant_id    BIGINT;
    DECLARE v_variant_name  VARCHAR(200);
    DECLARE v_quantity      DECIMAL(10,2);
    DECLARE v_unit_price    DECIMAL(10,2);
    DECLARE v_discount      DECIMAL(10,2);
    DECLARE v_line_total    DECIMAL(10,2);
    DECLARE v_item_meta     JSON;

    /* ── Order Reference ─────────────────────────────── */
    SET v_order_ref = CONCAT(
        'ORD-',
        DATE_FORMAT(NOW(), '%Y%m%d'),
        '-',
        LPAD(FLOOR(RAND() * 999999), 6, '0')
    );

    /* ── Read Primary Variant Payment Config ─────────── */
    SELECT
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable
    INTO
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable
    FROM catalog_variants
    WHERE id = p_variant_id
    LIMIT 1;

    /* ── Payment Stage ───────────────────────────────── */
    SET p_amount_paid          = 0;
    SET v_payment_stage        = 'UNPAID';
    SET v_payment_status       = 'PENDING';
    SET v_completed_payment_at = NULL;

    SELECT `static_payment_qr_url`
    INTO   v_payment_static_qr_url
    FROM   `tenant_configurations`
    WHERE  `tenant_id` = p_tenant_id
    LIMIT  1;

    /* ── Insert catalog_orders ───────────────────────── */
    INSERT INTO catalog_orders (
        tenant_id, order_ref, catalog_type,
        service_id, subservice_id, provider_id, variant_id, offer_id,
        client_user_id, client_name, client_mobile, client_email,
        scheduled_date, scheduled_start, scheduled_end,
        quantity, unit_price, discount_amount, offer_discount,
        total_discount, total_tax,
        total_amount, amount_paid, balance_amount,
        payment_stage, completed_payment_at,
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable,
        payment_status, currency_code, notes, meta, created_by
    )
    VALUES (
        p_tenant_id, v_order_ref, p_catalog_type,
        p_service_id, p_subservice_id, p_provider_id, p_variant_id, p_offer_id,
        p_client_user_id, p_client_name, p_client_mobile, p_client_email,
        p_scheduled_date, p_scheduled_start, p_scheduled_end,
        p_quantity, p_unit_price, p_discount_amount, p_offer_discount,
        p_total_discount, p_total_tax,
        p_total_amount, p_amount_paid, p_total_amount,
        v_payment_stage, v_completed_payment_at,
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable,
        v_payment_status, p_currency_code, p_notes, p_meta, p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    /* ── Insert catalog_order_items (JSON loop) ──────── */
    IF p_items_json IS NOT NULL THEN
        SET v_item_count = JSON_LENGTH(p_items_json);
        SET v_idx = 0;

        WHILE v_idx < v_item_count DO
            SET v_variant_id   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantId')));
            SET v_variant_name = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantName')));
            SET v_quantity     = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].quantity')));
            SET v_unit_price   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].unitPrice')));
            SET v_discount     = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].discountAmount'))), 0);
            SET v_line_total   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].lineTotal')));
            SET v_item_meta    = JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].meta'));
            SET v_tax_percentage = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].taxPercentage'))), 0);
	    SET v_tax_amount     = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].taxAmount'))), 0);

            INSERT INTO catalog_order_items (
		    order_id, variant_id, variant_name,
		    quantity, unit_price, discount_amount, tax_percentage, tax_amount, line_total, meta)
		VALUES (
		    v_order_id, v_variant_id, v_variant_name,
		    v_quantity, v_unit_price, v_discount, v_tax_percentage, v_tax_amount, v_line_total, v_item_meta);

            SET v_idx = v_idx + 1;
        END WHILE;
    END IF;

    /* ── Offer Usage ──────────────────────────────────── */
    IF p_offer_id IS NOT NULL THEN
        UPDATE catalog_offers
        SET    usage_count = usage_count + 1
        WHERE  id = p_offer_id;

        INSERT INTO catalog_offer_usage (
            offer_id, order_id, tenant_id, client_mobile, discount_given
        )
        VALUES (
            p_offer_id, v_order_id, p_tenant_id,
            p_client_mobile, p_offer_discount
        );
    END IF;

    /* ── Return ────────────────────────────────────────── */
    SELECT *, v_payment_static_qr_url AS payment_static_qr_url
    FROM   catalog_orders
    WHERE  id = v_order_id;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_order_create`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
    IN p_tenant_id         BIGINT,
    IN p_catalog_type      VARCHAR(50),
    IN p_service_id        BIGINT,
    IN p_subservice_id     BIGINT,
    IN p_provider_id       BIGINT,
    IN p_variant_id        BIGINT,      -- primary variant (kept for backward compat)
    IN p_offer_id          BIGINT,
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
    IN p_total_discount    DECIMAL(10,2), -- NEW: sum of all discounts
    IN p_total_tax         DECIMAL(10,2), -- NEW: reserved
    IN p_total_amount      DECIMAL(10,2),
    IN p_amount_paid       DECIMAL(10,2),
    IN p_currency_code     VARCHAR(10),
    IN p_notes             TEXT,
    IN p_meta              JSON,
    IN p_created_by        BIGINT,
    IN p_items_json        JSON           -- NEW: array of order line items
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
    DECLARE v_tax_percentage DECIMAL(5,2);
    DECLARE v_tax_amount DECIMAL(10,2);

    -- Items loop variables (MySQL 5.7 JSON index loop)
    DECLARE v_item_count    INT;
    DECLARE v_idx           INT DEFAULT 0;
    DECLARE v_variant_id    BIGINT;
    DECLARE v_variant_name  VARCHAR(200);
    DECLARE v_quantity      DECIMAL(10,2);
    DECLARE v_unit_price    DECIMAL(10,2);
    DECLARE v_discount      DECIMAL(10,2);
    DECLARE v_line_total    DECIMAL(10,2);
    DECLARE v_item_meta     JSON;

    /* ── Order Reference ─────────────────────────────── */
    SET v_order_ref = CONCAT(
        'ORD-',
        DATE_FORMAT(NOW(), '%Y%m%d'),
        '-',
        LPAD(FLOOR(RAND() * 999999), 6, '0')
    );

    /* ── Read Primary Variant Payment Config ─────────── */
    SELECT
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable
    INTO
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable
    FROM catalog_variants
    WHERE id = p_variant_id
    LIMIT 1;

    /* ── Payment Stage ───────────────────────────────── */
    SET p_amount_paid          = 0;
    SET v_payment_stage        = 'UNPAID';
    SET v_payment_status       = 'PENDING';
    SET v_completed_payment_at = NULL;

    SELECT `static_payment_qr_url`
    INTO   v_payment_static_qr_url
    FROM   `tenant_configurations`
    WHERE  `tenant_id` = p_tenant_id
    LIMIT  1;

    /* ── Insert catalog_orders ───────────────────────── */
    INSERT INTO catalog_orders (
        tenant_id, order_ref, catalog_type,
        service_id, subservice_id, provider_id, variant_id, offer_id,
        client_user_id, client_name, client_mobile, client_email,
        scheduled_date, scheduled_start, scheduled_end,
        quantity, unit_price, discount_amount, offer_discount,
        total_discount, total_tax,
        total_amount, amount_paid, balance_amount,
        payment_stage, completed_payment_at,
        payment_mode, advance_type, advance_value,
        advance_amount, is_advance_refundable,
        payment_status, currency_code, notes, meta, created_by
    )
    VALUES (
        p_tenant_id, v_order_ref, p_catalog_type,
        p_service_id, p_subservice_id, p_provider_id, p_variant_id, p_offer_id,
        p_client_user_id, p_client_name, p_client_mobile, p_client_email,
        p_scheduled_date, p_scheduled_start, p_scheduled_end,
        p_quantity, p_unit_price, p_discount_amount, p_offer_discount,
        p_total_discount, p_total_tax,
        p_total_amount, p_amount_paid, p_total_amount,
        v_payment_stage, v_completed_payment_at,
        v_payment_mode, v_advance_type, v_advance_value,
        v_advance_amount, v_is_advance_refundable,
        v_payment_status, p_currency_code, p_notes, p_meta, p_created_by
    );

    SET v_order_id = LAST_INSERT_ID();

    /* ── Insert catalog_order_items (JSON loop) ──────── */
    IF p_items_json IS NOT NULL THEN
        SET v_item_count = JSON_LENGTH(p_items_json);
        SET v_idx = 0;

        WHILE v_idx < v_item_count DO
            SET v_variant_id   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantId')));
            SET v_variant_name = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].variantName')));
            SET v_quantity     = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].quantity')));
            SET v_unit_price   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].unitPrice')));
            SET v_discount     = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].discountAmount'))), 0);
            SET v_line_total   = JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].lineTotal')));
            SET v_item_meta    = JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].meta'));
            SET v_tax_percentage = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].taxPercentage'))), 0);
	    SET v_tax_amount     = IFNULL(JSON_UNQUOTE(JSON_EXTRACT(p_items_json, CONCAT('$[', v_idx, '].taxAmount'))), 0);

            INSERT INTO catalog_order_items (
		    order_id, variant_id, variant_name,
		    quantity, unit_price, discount_amount, tax_percentage, tax_amount, line_total, meta)
		VALUES (
		    v_order_id, v_variant_id, v_variant_name,
		    v_quantity, v_unit_price, v_discount, v_tax_percentage, v_tax_amount, v_line_total, v_item_meta);

            SET v_idx = v_idx + 1;
        END WHILE;
    END IF;

    /* ── Offer Usage ──────────────────────────────────── */
    IF p_offer_id IS NOT NULL THEN
        UPDATE catalog_offers
        SET    usage_count = usage_count + 1
        WHERE  id = p_offer_id;

        INSERT INTO catalog_offer_usage (
            offer_id, order_id, tenant_id, client_mobile, discount_given
        )
        VALUES (
            p_offer_id, v_order_id, p_tenant_id,
            p_client_mobile, p_offer_discount
        );
    END IF;

    /* ── Return ────────────────────────────────────────── */
    SELECT *, v_payment_static_qr_url AS payment_static_qr_url
    FROM   catalog_orders
    WHERE  id = v_order_id;

END$$

DELIMITER ;

DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_catalog_order_item_create`$$
CREATE PROCEDURE `sp_catalog_order_item_create`(
    IN p_order_id BIGINT,
    IN p_variant_id BIGINT,
    IN p_variant_name VARCHAR(200),
    IN p_quantity DECIMAL(10,2),
    IN p_unit_price DECIMAL(10,2),
    IN p_discount_amount DECIMAL(10,2),
    IN p_tax_percentage DECIMAL(5,2),
    IN p_tax_amount DECIMAL(10,2),
    IN p_line_total DECIMAL(10,2),
    IN p_meta JSON
)
BEGIN
    INSERT INTO catalog_order_items
    (
        order_id,
        variant_id,
        variant_name,
        quantity,
        unit_price,
        discount_amount,
        tax_percentage,
        tax_amount,
        line_total,
        meta
    )
    VALUES
    (
        p_order_id,
        p_variant_id,
        p_variant_name,
        p_quantity,
        p_unit_price,
        p_discount_amount,
        p_tax_percentage,
        p_tax_amount,
        p_line_total,
        p_meta
    );

    SELECT * FROM catalog_order_items WHERE id = LAST_INSERT_ID();
END$$

DELIMITER ;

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

