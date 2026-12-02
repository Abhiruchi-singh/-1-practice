-- Database Schema and Stored Procedures for Design Studio

-- ── 1. Create Tables ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS `ds_business_profiles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `industry` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `brand_tone` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `brand_colors` json DEFAULT NULL,
  `logo_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `default_language` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'en',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ds_bp_tenant` (`tenant_id`),
  CONSTRAINT `fk_ds_bp_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_audience_segments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `business_profile_id` bigint(20) unsigned NOT NULL,
  `segment_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `demographics` json DEFAULT NULL,
  `psychographics` json DEFAULT NULL,
  `pain_points` json DEFAULT NULL,
  `preferred_channels` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ds_as_bp_id` (`business_profile_id`),
  CONSTRAINT `fk_ds_as_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_business_details` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `business_profile_id` bigint(20) unsigned NOT NULL,
  `product_catalog` json DEFAULT NULL,
  `usps` json DEFAULT NULL,
  `offers` json DEFAULT NULL,
  `website_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `social_handles` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ds_bd_bp_id` (`business_profile_id`),
  CONSTRAINT `fk_ds_bd_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_context_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `business_profile_id` bigint(20) unsigned NOT NULL,
  `past_campaigns` json DEFAULT NULL,
  `performance_metrics` json DEFAULT NULL,
  `content_calendar` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ds_ch_bp_id` (`business_profile_id`),
  CONSTRAINT `fk_ds_ch_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_user_preferences` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `business_profile_id` bigint(20) unsigned NOT NULL,
  `preferred_templates` json DEFAULT NULL,
  `excluded_terms` json DEFAULT NULL,
  `image_style` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `brand_guidelines_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ds_up_bp_id` (`business_profile_id`),
  CONSTRAINT `fk_ds_up_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_threads` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `business_profile_id` bigint(20) unsigned NOT NULL,
  `status` enum('pending','clarifying','generating','composing','review','publishing','published','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `scenario_type` enum('prompt','image_prompt','draft') COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_input` json DEFAULT NULL,
  `clarifying_questions` json DEFAULT NULL,
  `clarification_answers` json DEFAULT NULL,
  `retry_feedback` json DEFAULT NULL,
  `retry_count` int(11) DEFAULT 0,
  `composed_template` json DEFAULT NULL,
  `published_channels` json DEFAULT NULL,
  `error_message` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ds_threads_uuid` (`uuid`),
  KEY `idx_ds_threads_tenant` (`tenant_id`),
  KEY `idx_ds_threads_bp` (`business_profile_id`),
  CONSTRAINT `fk_ds_threads_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ds_threads_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_generated_assets` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `thread_id` bigint(20) unsigned NOT NULL,
  `asset_type` enum('text','image','composed') COLLATE utf8mb4_unicode_ci NOT NULL,
  `text_body` longtext COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `footer_hints` json DEFAULT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_prompt_text` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `optimized_text_prompt` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `optimized_image_prompt` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ds_ga_thread` (`thread_id`),
  CONSTRAINT `fk_ds_ga_thread` FOREIGN KEY (`thread_id`) REFERENCES `ds_threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_publish_records` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `thread_id` bigint(20) unsigned NOT NULL,
  `channel` enum('whatsapp','instagram','email','sms') COLLATE utf8mb4_unicode_ci NOT NULL,
  `platform_message_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `request_payload` json DEFAULT NULL,
  `response_payload` json DEFAULT NULL,
  `status` enum('pending','sent','delivered','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `published_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ds_pr_thread` (`thread_id`),
  CONSTRAINT `fk_ds_pr_thread` FOREIGN KEY (`thread_id`) REFERENCES `ds_threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ds_checkpoints` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `thread_id` bigint(20) unsigned NOT NULL,
  `checkpoint_ns` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `checkpoint_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `parent_checkpoint_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state_json` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thread_checkpoint` (`thread_id`,`checkpoint_ns`,`checkpoint_id`),
  CONSTRAINT `fk_ds_cp_thread` FOREIGN KEY (`thread_id`) REFERENCES `ds_threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. Create Stored Procedures ──────────────────────────────────────────────

DELIMITER $$

-- 1. sp_ds_create_thread
DROP PROCEDURE IF EXISTS `sp_ds_create_thread`$$
CREATE PROCEDURE `sp_ds_create_thread`(
    IN p_uuid CHAR(36),
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_business_profile_id BIGINT UNSIGNED,
    IN p_scenario_type VARCHAR(50),
    IN p_user_input JSON
)
BEGIN
    INSERT INTO ds_threads (
        uuid,
        tenant_id,
        business_profile_id,
        status,
        scenario_type,
        user_input,
        created_at,
        updated_at
    )
    VALUES (
        p_uuid,
        p_tenant_id,
        p_business_profile_id,
        'pending',
        p_scenario_type,
        p_user_input,
        NOW(),
        NOW()
    );

    SELECT * FROM ds_threads WHERE id = LAST_INSERT_ID();
END$$

-- 2. sp_ds_update_thread_status
DROP PROCEDURE IF EXISTS `sp_ds_update_thread_status`$$
CREATE PROCEDURE `sp_ds_update_thread_status`(
    IN p_thread_uuid CHAR(36),
    IN p_status VARCHAR(50),
    IN p_error_message TEXT
)
BEGIN
    UPDATE ds_threads
    SET status = p_status,
        error_message = p_error_message,
        updated_at = NOW()
    WHERE uuid = p_thread_uuid;

    SELECT * FROM ds_threads WHERE uuid = p_thread_uuid;
END$$

-- 3. sp_ds_save_clarification
DROP PROCEDURE IF EXISTS `sp_ds_save_clarification`$$
CREATE PROCEDURE `sp_ds_save_clarification`(
    IN p_thread_uuid CHAR(36),
    IN p_clarifying_questions JSON,
    IN p_clarification_answers JSON
)
BEGIN
    UPDATE ds_threads
    SET clarifying_questions = p_clarifying_questions,
        clarification_answers = p_clarification_answers,
        updated_at = NOW()
    WHERE uuid = p_thread_uuid;

    SELECT * FROM ds_threads WHERE uuid = p_thread_uuid;
END$$

-- 4. sp_ds_save_generated_asset
DROP PROCEDURE IF EXISTS `sp_ds_save_generated_asset`$$
CREATE PROCEDURE `sp_ds_save_generated_asset`(
    IN p_thread_uuid CHAR(36),
    IN p_asset_type VARCHAR(50),
    IN p_text_body LONGTEXT,
    IN p_footer_hints JSON,
    IN p_image_url VARCHAR(500),
    IN p_image_prompt_text TEXT,
    IN p_optimized_text_prompt TEXT,
    IN p_optimized_image_prompt TEXT,
    IN p_version INT
)
BEGIN
    DECLARE v_thread_id BIGINT UNSIGNED;
    
    SELECT id INTO v_thread_id FROM ds_threads WHERE uuid = p_thread_uuid LIMIT 1;
    
    IF v_thread_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thread not found.';
    END IF;
    
    INSERT INTO ds_generated_assets (
        thread_id,
        asset_type,
        text_body,
        footer_hints,
        image_url,
        image_prompt_text,
        optimized_text_prompt,
        optimized_image_prompt,
        version,
        created_at
    )
    VALUES (
        v_thread_id,
        p_asset_type,
        p_text_body,
        p_footer_hints,
        p_image_url,
        p_image_prompt_text,
        p_optimized_text_prompt,
        p_optimized_image_prompt,
        p_version,
        NOW()
    );
    
    SELECT * FROM ds_generated_assets WHERE id = LAST_INSERT_ID();
END$$

-- 5. sp_ds_save_checkpoint
DROP PROCEDURE IF EXISTS `sp_ds_save_checkpoint`$$
CREATE PROCEDURE `sp_ds_save_checkpoint`(
    IN p_thread_uuid CHAR(36),
    IN p_checkpoint_ns VARCHAR(255),
    IN p_checkpoint_id VARCHAR(255),
    IN p_parent_checkpoint_id VARCHAR(255),
    IN p_state_json LONGTEXT
)
BEGIN
    DECLARE v_thread_id BIGINT UNSIGNED;
    
    SELECT id INTO v_thread_id FROM ds_threads WHERE uuid = p_thread_uuid LIMIT 1;
    
    IF v_thread_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thread not found.';
    END IF;
    
    INSERT INTO ds_checkpoints (
        thread_id,
        checkpoint_ns,
        checkpoint_id,
        parent_checkpoint_id,
        state_json,
        created_at
    )
    VALUES (
        v_thread_id,
        p_checkpoint_ns,
        p_checkpoint_id,
        p_parent_checkpoint_id,
        p_state_json,
        NOW()
    )
    ON DUPLICATE KEY UPDATE
        parent_checkpoint_id = p_parent_checkpoint_id,
        state_json = p_state_json,
        created_at = NOW();
        
    SELECT * FROM ds_checkpoints 
    WHERE thread_id = v_thread_id 
      AND checkpoint_ns = p_checkpoint_ns 
      AND checkpoint_id = p_checkpoint_id;
END$$

-- 6. sp_ds_get_thread_by_uuid
DROP PROCEDURE IF EXISTS `sp_ds_get_thread_by_uuid`$$
CREATE PROCEDURE `sp_ds_get_thread_by_uuid`(
    IN p_thread_uuid CHAR(36)
)
BEGIN
    SELECT 
        t.*,
        bp.industry,
        bp.brand_tone,
        bp.brand_colors,
        bp.logo_url,
        bp.default_language
    FROM ds_threads t
    INNER JOIN ds_business_profiles bp ON bp.id = t.business_profile_id
    WHERE t.uuid = p_thread_uuid AND t.deleted_at IS NULL;
END$$

-- 7. sp_ds_get_pillars_by_business
DROP PROCEDURE IF EXISTS `sp_ds_get_pillars_by_business`$$
CREATE PROCEDURE `sp_ds_get_pillars_by_business`(
    IN p_business_profile_id BIGINT UNSIGNED
)
BEGIN
    SELECT 
        bp.id AS business_profile_id,
        bp.tenant_id,
        bp.industry,
        bp.brand_tone,
        bp.brand_colors,
        bp.logo_url,
        bp.default_language,
        asg.segment_name,
        asg.demographics,
        asg.psychographics,
        asg.pain_points,
        asg.preferred_channels,
        bd.product_catalog,
        bd.usps,
        bd.offers,
        bd.website_url,
        bd.social_handles,
        ch.past_campaigns,
        ch.performance_metrics,
        ch.content_calendar,
        up.preferred_templates,
        up.excluded_terms,
        up.image_style,
        up.brand_guidelines_url
    FROM ds_business_profiles bp
    LEFT JOIN ds_audience_segments asg ON asg.business_profile_id = bp.id AND asg.deleted_at IS NULL
    LEFT JOIN ds_business_details bd ON bd.business_profile_id = bp.id AND bd.deleted_at IS NULL
    LEFT JOIN ds_context_history ch ON ch.business_profile_id = bp.id AND ch.deleted_at IS NULL
    LEFT JOIN ds_user_preferences up ON up.business_profile_id = bp.id AND up.deleted_at IS NULL
    WHERE bp.id = p_business_profile_id AND bp.deleted_at IS NULL;
END$$

-- 8. sp_ds_upsert_business_profile
DROP PROCEDURE IF EXISTS `sp_ds_upsert_business_profile`$$
CREATE PROCEDURE `sp_ds_upsert_business_profile`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_industry VARCHAR(255),
    IN p_brand_tone VARCHAR(255),
    IN p_brand_colors JSON,
    IN p_logo_url VARCHAR(500),
    IN p_default_language VARCHAR(50),
    
    IN p_segment_name VARCHAR(255),
    IN p_demographics JSON,
    IN p_psychographics JSON,
    IN p_pain_points JSON,
    IN p_preferred_channels JSON,
    
    IN p_product_catalog JSON,
    IN p_usps JSON,
    IN p_offers JSON,
    IN p_website_url VARCHAR(500),
    IN p_social_handles JSON,
    
    IN p_past_campaigns JSON,
    IN p_performance_metrics JSON,
    IN p_content_calendar JSON,
    
    IN p_preferred_templates JSON,
    IN p_excluded_terms JSON,
    IN p_image_style VARCHAR(255),
    IN p_brand_guidelines_url VARCHAR(500)
)
BEGIN
    DECLARE v_bp_id BIGINT UNSIGNED;
    
    -- Get or Create business profile
    SELECT id INTO v_bp_id FROM ds_business_profiles WHERE tenant_id = p_tenant_id AND deleted_at IS NULL LIMIT 1;
    
    IF v_bp_id IS NULL THEN
        INSERT INTO ds_business_profiles (
            tenant_id,
            industry,
            brand_tone,
            brand_colors,
            logo_url,
            default_language,
            created_at,
            updated_at
        )
        VALUES (
            p_tenant_id,
            p_industry,
            p_brand_tone,
            p_brand_colors,
            p_logo_url,
            p_default_language,
            NOW(),
            NOW()
        );
        SET v_bp_id = LAST_INSERT_ID();
    ELSE
        UPDATE ds_business_profiles
        SET industry = p_industry,
            brand_tone = p_brand_tone,
            brand_colors = p_brand_colors,
            logo_url = p_logo_url,
            default_language = p_default_language,
            updated_at = NOW()
        WHERE id = v_bp_id;
    END IF;
    
    -- Upsert audience segment
    IF EXISTS (SELECT 1 FROM ds_audience_segments WHERE business_profile_id = v_bp_id AND deleted_at IS NULL LIMIT 1) THEN
        UPDATE ds_audience_segments
        SET segment_name = p_segment_name,
            demographics = p_demographics,
            psychographics = p_psychographics,
            pain_points = p_pain_points,
            preferred_channels = p_preferred_channels,
            updated_at = NOW()
        WHERE business_profile_id = v_bp_id AND deleted_at IS NULL;
    ELSE
        INSERT INTO ds_audience_segments (
            business_profile_id,
            segment_name,
            demographics,
            psychographics,
            pain_points,
            preferred_channels,
            created_at,
            updated_at
        )
        VALUES (
            v_bp_id,
            p_segment_name,
            p_demographics,
            p_psychographics,
            p_pain_points,
            p_preferred_channels,
            NOW(),
            NOW()
        );
    END IF;
    
    -- Upsert business details
    IF EXISTS (SELECT 1 FROM ds_business_details WHERE business_profile_id = v_bp_id AND deleted_at IS NULL LIMIT 1) THEN
        UPDATE ds_business_details
        SET product_catalog = p_product_catalog,
            usps = p_usps,
            offers = p_offers,
            website_url = p_website_url,
            social_handles = p_social_handles,
            updated_at = NOW()
        WHERE business_profile_id = v_bp_id AND deleted_at IS NULL;
    ELSE
        INSERT INTO ds_business_details (
            business_profile_id,
            product_catalog,
            usps,
            offers,
            website_url,
            social_handles,
            created_at,
            updated_at
        )
        VALUES (
            v_bp_id,
            p_product_catalog,
            p_usps,
            p_offers,
            p_website_url,
            p_social_handles,
            NOW(),
            NOW()
        );
    END IF;
    
    -- Upsert context history
    IF EXISTS (SELECT 1 FROM ds_context_history WHERE business_profile_id = v_bp_id AND deleted_at IS NULL LIMIT 1) THEN
        UPDATE ds_context_history
        SET past_campaigns = p_past_campaigns,
            performance_metrics = p_performance_metrics,
            content_calendar = p_content_calendar,
            updated_at = NOW()
        WHERE business_profile_id = v_bp_id AND deleted_at IS NULL;
    ELSE
        INSERT INTO ds_context_history (
            business_profile_id,
            past_campaigns,
            performance_metrics,
            content_calendar,
            created_at,
            updated_at
        )
        VALUES (
            v_bp_id,
            p_past_campaigns,
            p_performance_metrics,
            p_content_calendar,
            NOW(),
            NOW()
        );
    END IF;
    
    -- Upsert user preferences
    IF EXISTS (SELECT 1 FROM ds_user_preferences WHERE business_profile_id = v_bp_id AND deleted_at IS NULL LIMIT 1) THEN
        UPDATE ds_user_preferences
        SET preferred_templates = p_preferred_templates,
            excluded_terms = p_excluded_terms,
            image_style = p_image_style,
            brand_guidelines_url = p_brand_guidelines_url,
            updated_at = NOW()
        WHERE business_profile_id = v_bp_id AND deleted_at IS NULL;
    ELSE
        INSERT INTO ds_user_preferences (
            business_profile_id,
            preferred_templates,
            excluded_terms,
            image_style,
            brand_guidelines_url,
            created_at,
            updated_at
        )
        VALUES (
            v_bp_id,
            p_preferred_templates,
            p_excluded_terms,
            p_image_style,
            p_brand_guidelines_url,
            NOW(),
            NOW()
        );
    END IF;
    
    -- Return the fully joined pillars
    CALL sp_ds_get_pillars_by_business(v_bp_id);
END$$

-- 9. sp_ds_create_publish_record
DROP PROCEDURE IF EXISTS `sp_ds_create_publish_record`$$
CREATE PROCEDURE `sp_ds_create_publish_record`(
    IN p_thread_uuid CHAR(36),
    IN p_channel VARCHAR(50),
    IN p_request_payload JSON
)
BEGIN
    DECLARE v_thread_id BIGINT UNSIGNED;
    
    SELECT id INTO v_thread_id FROM ds_threads WHERE uuid = p_thread_uuid LIMIT 1;
    
    IF v_thread_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thread not found.';
    END IF;
    
    INSERT INTO ds_publish_records (
        thread_id,
        channel,
        request_payload,
        status,
        created_at
    )
    VALUES (
        v_thread_id,
        p_channel,
        p_request_payload,
        'pending',
        NOW()
    );
    
    SELECT * FROM ds_publish_records WHERE id = LAST_INSERT_ID();
END$$

-- 10. sp_ds_update_publish_record_status
DROP PROCEDURE IF EXISTS `sp_ds_update_publish_record_status`$$
CREATE PROCEDURE `sp_ds_update_publish_record_status`(
    IN p_publish_record_id BIGINT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_platform_message_id VARCHAR(255),
    IN p_response_payload JSON
)
BEGIN
    UPDATE ds_publish_records
    SET status = p_status,
        platform_message_id = p_platform_message_id,
        response_payload = p_response_payload,
        published_at = IF(p_status = 'sent' OR p_status = 'delivered', NOW(), published_at)
    WHERE id = p_publish_record_id;
    
    SELECT * FROM ds_publish_records WHERE id = p_publish_record_id;
END$$

-- 11. sp_ds_list_threads_by_tenant
DROP PROCEDURE IF EXISTS `sp_ds_list_threads_by_tenant`$$
CREATE PROCEDURE `sp_ds_list_threads_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    SELECT * FROM ds_threads
    WHERE tenant_id = p_tenant_id AND deleted_at IS NULL
    ORDER BY created_at DESC
    LIMIT p_limit OFFSET p_offset;
END$$

-- 12. sp_ds_increment_retry_count
DROP PROCEDURE IF EXISTS `sp_ds_increment_retry_count`$$
CREATE PROCEDURE `sp_ds_increment_retry_count`(
    IN p_thread_uuid CHAR(36)
)
BEGIN
    UPDATE ds_threads
    SET retry_count = retry_count + 1,
        updated_at = NOW()
    WHERE uuid = p_thread_uuid;
    
    SELECT retry_count FROM ds_threads WHERE uuid = p_thread_uuid;
END$$

DELIMITER ;
