DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_all_offer_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_all_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT * FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND (p_status IS NULL OR STATUS = p_status)
  ORDER BY created_at DESC;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_offer_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT * FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND (p_status IS NULL OR STATUS = p_status)
    AND (valid_from IS NULL OR valid_from<=CURDATE())
    AND (valid_until IS NULL OR valid_until>=CURDATE())
  ORDER BY created_at DESC;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_all_offer_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_all_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT
        id,
        tenant_id,
        service_id,
        offer_type,
        `name`,
        description,
        buy_quantity,
        get_quantity,
        loyalty_threshold,
        first_n_count,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_cap,
        applies_to,
        variant_id,
        usage_limit,
        usage_count,
        per_client_limit,
        valid_from,
        valid_until,

        CASE
            WHEN STATUS = 'INACTIVE' THEN 'INACTIVE'
            WHEN valid_from IS NOT NULL
                 AND CURDATE() < valid_from THEN 'EXPIRED'
            WHEN valid_until IS NOT NULL
                 AND CURDATE() > valid_until THEN 'EXPIRED'
            ELSE 'ACTIVE'
        END AS STATUS,

        created_by,
        created_at,
        updated_at

    FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND (p_status IS NULL OR STATUS = p_status)
  ORDER BY created_at DESC;
END$$

DELIMITER ;

ALTER TABLE catalog_offers
ADD COLUMN updated_by BIGINT UNSIGNED NULL AFTER created_by;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_offer_update_status`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_offer_update_status`(
    IN p_id BIGINT,
    IN p_tenant_id BIGINT,
    IN p_valid_from DATE,
    IN p_valid_until DATE,
    IN p_status ENUM('ACTIVE','INACTIVE'),
    IN p_updated_by BIGINT
)
BEGIN

    UPDATE catalog_offers
    SET
        valid_from = p_valid_from,
        valid_until = p_valid_until,
        status = p_status,
        updated_at = CURRENT_TIMESTAMP,
        created_by = p_updated_by
        -- Replace with updated_by = p_updated_by if you add an updated_by column
    WHERE
        id = p_id
        AND tenant_id = p_tenant_id;

    SELECT
        ROW_COUNT() AS rows_updated;

END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_all_offer_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_all_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT
        id,
        tenant_id,
        service_id,
        offer_type,
        `name`,
        description,
        buy_quantity,
        get_quantity,
        loyalty_threshold,
        first_n_count,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_cap,
        applies_to,
        variant_id,
        usage_limit,
        usage_count,
        per_client_limit,
        valid_from,
        valid_until,

        CASE
            WHEN STATUS = 'INACTIVE' THEN 'INACTIVE'
            -- WHEN valid_from IS NOT NULL
            --     AND CURDATE() < valid_from THEN 'EXPIRED'
            WHEN valid_until IS NOT NULL
                 AND CURDATE() > valid_until THEN 'EXPIRED'
            ELSE 'ACTIVE'
        END AS STATUS,

        created_by,
        created_at,
        updated_at

    FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND (p_status IS NULL OR STATUS = p_status)
  ORDER BY created_at DESC;
END$$

DELIMITER ;

DELIMITER $$

USE `jyotiq_b2b`$$

DROP PROCEDURE IF EXISTS `sp_catalog_all_offer_list`$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_all_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT
        id,
        tenant_id,
        service_id,
        offer_type,
        `name`,
        description,
        buy_quantity,
        get_quantity,
        loyalty_threshold,
        first_n_count,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_cap,
        applies_to,
        variant_id,
        usage_limit,
        usage_count,
        per_client_limit,
        valid_from,
        valid_until,

        CASE
            WHEN STATUS = 'INACTIVE' THEN 'INACTIVE'
            -- WHEN valid_from IS NOT NULL
            --     AND CURDATE() < valid_from THEN 'EXPIRED'
            WHEN valid_until IS NOT NULL
                 AND CURDATE() > valid_until THEN 'EXPIRED'
            ELSE 'ACTIVE'
        END AS STATUS,

        created_by,
        created_at,
        updated_at

    FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    -- AND (p_status IS NULL OR STATUS = p_status)
  ORDER BY created_at DESC;
END$$

DELIMITER ;