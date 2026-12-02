/*
SQLyog Community v13.1.9 (64 bit)
MySQL - 5.7.44-log : Database - jyotiq_b2b
*********************************************************************
*/

/*!40101 SET NAMES utf8 */;

/*!40101 SET SQL_MODE=''*/;

/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
CREATE DATABASE /*!32312 IF NOT EXISTS*/`jyotiq_b2b` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `jyotiq_b2b`;

/*Table structure for table `admin_action_logs` */

DROP TABLE IF EXISTS `admin_action_logs`;

CREATE TABLE `admin_action_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint(20) unsigned NOT NULL,
  `action_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned DEFAULT NULL,
  `before_json` json DEFAULT NULL,
  `after_json` json DEFAULT NULL,
  `remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_admin_action_logs_admin_user_id` (`admin_user_id`),
  KEY `idx_admin_action_logs_tenant` (`tenant_id`,`created_at`),
  KEY `idx_admin_action_logs_entity` (`entity_type`,`entity_id`),
  CONSTRAINT `fk_admin_action_logs_admin_user_id` FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `admin_role_permissions` */

DROP TABLE IF EXISTS `admin_role_permissions`;

CREATE TABLE `admin_role_permissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` bigint(20) unsigned NOT NULL,
  `permission_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_role_permission` (`role_id`,`permission_code`),
  CONSTRAINT `fk_admin_role_permissions_role_id` FOREIGN KEY (`role_id`) REFERENCES `admin_roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `admin_roles` */

DROP TABLE IF EXISTS `admin_roles`;

CREATE TABLE `admin_roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `role_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `role_code` (`role_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `admin_users` */

DROP TABLE IF EXISTS `admin_users`;

CREATE TABLE `admin_users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `admin_role_id` bigint(20) unsigned NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_user` (`user_id`),
  KEY `fk_admin_users_admin_role_id` (`admin_role_id`),
  CONSTRAINT `fk_admin_users_admin_role_id` FOREIGN KEY (`admin_role_id`) REFERENCES `admin_roles` (`id`),
  CONSTRAINT `fk_admin_users_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `agent_conversation_events` */

DROP TABLE IF EXISTS `agent_conversation_events`;

CREATE TABLE `agent_conversation_events` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conversation_id` bigint(20) unsigned NOT NULL,
  `agent_id` bigint(20) unsigned DEFAULT NULL,
  `event_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `metadata` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_events_conversation_id` (`conversation_id`),
  CONSTRAINT `fk_events_conversation_id` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `aks_logs` */

DROP TABLE IF EXISTS `aks_logs`;

CREATE TABLE `aks_logs` (
  `pk_log_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `created_on` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`pk_log_id`)
) ENGINE=InnoDB AUTO_INCREMENT=65 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrologer_profiles` */

DROP TABLE IF EXISTS `astrologer_profiles`;

CREATE TABLE `astrologer_profiles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'FK to users.id',
  `tenant_id` bigint(20) unsigned NOT NULL,
  `display_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bio` text COLLATE utf8mb4_unicode_ci,
  `experience_years` int(11) DEFAULT '0',
  `profile_image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `languages` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Comma separated: Hindi,English',
  `specializations` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Comma separated: Vedic,Tarot,Numerology',
  `avg_rating` decimal(3,2) DEFAULT '0.00',
  `total_reviews` int(11) DEFAULT '0',
  `total_sessions` int(11) DEFAULT '0',
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_astrologer_user_id` (`user_id`),
  KEY `idx_astrologer_tenant_id` (`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_bookings` */

DROP TABLE IF EXISTS `astrology_bookings`;

CREATE TABLE `astrology_bookings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL,
  `duration_id` bigint(20) unsigned NOT NULL,
  `pricing_id` bigint(20) unsigned NOT NULL,
  `astrologer_user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = solo mode',
  `client_user_id` bigint(20) unsigned DEFAULT NULL,
  `client_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `booking_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `booking_status` enum('PENDING','CONFIRMED','CANCELLED','COMPLETED','NO_SHOW') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_astrology_bookings_tenant_id` (`tenant_id`),
  KEY `idx_astrology_bookings_service_id` (`service_id`),
  KEY `idx_astrology_bookings_astrologer` (`astrologer_user_id`),
  KEY `idx_astrology_bookings_date` (`booking_date`),
  KEY `fk_ab_duration_id` (`duration_id`),
  KEY `fk_ab_pricing_id` (`pricing_id`),
  CONSTRAINT `fk_ab_duration_id` FOREIGN KEY (`duration_id`) REFERENCES `astrology_durations` (`id`),
  CONSTRAINT `fk_ab_pricing_id` FOREIGN KEY (`pricing_id`) REFERENCES `astrology_pricing` (`id`),
  CONSTRAINT `fk_ab_service_id` FOREIGN KEY (`service_id`) REFERENCES `astrology_services` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_durations` */

DROP TABLE IF EXISTS `astrology_durations`;

CREATE TABLE `astrology_durations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `service_id` bigint(20) unsigned NOT NULL,
  `duration_minutes` int(11) NOT NULL COMMENT '30, 60, 120 etc',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_duration` (`service_id`,`duration_minutes`),
  CONSTRAINT `fk_ad_service_id` FOREIGN KEY (`service_id`) REFERENCES `astrology_services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_pricing` */

DROP TABLE IF EXISTS `astrology_pricing`;

CREATE TABLE `astrology_pricing` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `service_id` bigint(20) unsigned NOT NULL,
  `duration_id` bigint(20) unsigned NOT NULL,
  `astrologer_user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = solo mode (tenant is astrologer)',
  `price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pricing` (`service_id`,`duration_id`,`astrologer_user_id`),
  KEY `fk_ap_duration_id` (`duration_id`),
  CONSTRAINT `fk_ap_duration_id` FOREIGN KEY (`duration_id`) REFERENCES `astrology_durations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ap_service_id` FOREIGN KEY (`service_id`) REFERENCES `astrology_services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_service_astrologers` */

DROP TABLE IF EXISTS `astrology_service_astrologers`;

CREATE TABLE `astrology_service_astrologers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `service_id` bigint(20) unsigned NOT NULL,
  `astrologer_user_id` bigint(20) unsigned NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_astrologer` (`service_id`,`astrologer_user_id`),
  CONSTRAINT `fk_asa_service_id` FOREIGN KEY (`service_id`) REFERENCES `astrology_services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_services` */

DROP TABLE IF EXISTS `astrology_services`;

CREATE TABLE `astrology_services` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_astrology_services_tenant_id` (`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `astrology_slots` */

DROP TABLE IF EXISTS `astrology_slots`;

CREATE TABLE `astrology_slots` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `astrologer_user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = solo mode',
  `day_of_week` tinyint(1) NOT NULL COMMENT '0=Sunday, 1=Monday ... 6=Saturday',
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_astrology_slots_tenant_id` (`tenant_id`),
  KEY `idx_astrology_slots_astrologer` (`astrologer_user_id`),
  KEY `idx_astrology_slots_day` (`day_of_week`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `audit_logs` */

DROP TABLE IF EXISTS `audit_logs`;

CREATE TABLE `audit_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned DEFAULT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `event_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload_json` json DEFAULT NULL,
  `ip_address` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=1890 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `auth_forgot_password_otps` */

DROP TABLE IF EXISTS `auth_forgot_password_otps`;

CREATE TABLE `auth_forgot_password_otps` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `otp_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `is_used` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_auth_forgot_password_otps_user_id` (`user_id`),
  KEY `idx_auth_forgot_password_otps_email` (`email`),
  KEY `idx_auth_forgot_password_otps_expires_at` (`expires_at`),
  CONSTRAINT `fk_auth_forgot_password_otps_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `blog_categories` */

DROP TABLE IF EXISTS `blog_categories`;

CREATE TABLE `blog_categories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','DELETED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned NOT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_categories_tenant_slug` (`tenant_id`,`slug`),
  KEY `fk_blog_categories_created_by` (`created_by`),
  KEY `fk_blog_categories_updated_by` (`updated_by`),
  KEY `idx_blog_categories_tenant_status` (`tenant_id`,`status`),
  KEY `idx_blog_categories_tenant_title` (`tenant_id`,`title`),
  CONSTRAINT `fk_blog_categories_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_blog_categories_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`),
  CONSTRAINT `fk_blog_categories_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `blog_post_audit_logs` */

DROP TABLE IF EXISTS `blog_post_audit_logs`;

CREATE TABLE `blog_post_audit_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `post_id` bigint(20) unsigned NOT NULL,
  `action_type` enum('CREATE','UPDATE','PUBLISH','UNPUBLISH','DELETE','RESTORE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `before_json` json DEFAULT NULL,
  `after_json` json DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_blog_post_audit_logs_tenant_id` (`tenant_id`),
  KEY `fk_blog_post_audit_logs_created_by` (`created_by`),
  KEY `idx_blog_post_audit_logs_post` (`post_id`,`created_at`),
  CONSTRAINT `fk_blog_post_audit_logs_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_blog_post_audit_logs_post_id` FOREIGN KEY (`post_id`) REFERENCES `blog_posts` (`id`),
  CONSTRAINT `fk_blog_post_audit_logs_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `blog_post_tags` */

DROP TABLE IF EXISTS `blog_post_tags`;

CREATE TABLE `blog_post_tags` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `post_id` bigint(20) unsigned NOT NULL,
  `tag_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_post_tags` (`tenant_id`,`post_id`,`tag_name`),
  KEY `fk_blog_post_tags_post_id` (`post_id`),
  KEY `idx_blog_post_tags_tenant` (`tenant_id`,`tag_name`),
  CONSTRAINT `fk_blog_post_tags_post_id` FOREIGN KEY (`post_id`) REFERENCES `blog_posts` (`id`),
  CONSTRAINT `fk_blog_post_tags_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `blog_posts` */

DROP TABLE IF EXISTS `blog_posts`;

CREATE TABLE `blog_posts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `category_id` bigint(20) unsigned DEFAULT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `excerpt` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `content_html` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `featured_image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('DRAFT','SCHEDULED','PUBLISHED','ARCHIVED','DELETED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `published_at` datetime DEFAULT NULL,
  `scheduled_at` datetime DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `published_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_posts_tenant_slug` (`tenant_id`,`slug`),
  KEY `fk_blog_posts_created_by` (`created_by`),
  KEY `fk_blog_posts_updated_by` (`updated_by`),
  KEY `fk_blog_posts_published_by` (`published_by`),
  KEY `idx_blog_posts_tenant_status` (`tenant_id`,`status`),
  KEY `idx_blog_posts_tenant_published` (`tenant_id`,`published_at`),
  KEY `idx_blog_posts_category` (`category_id`),
  CONSTRAINT `fk_blog_posts_category_id` FOREIGN KEY (`category_id`) REFERENCES `blog_categories` (`id`),
  CONSTRAINT `fk_blog_posts_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_blog_posts_published_by` FOREIGN KEY (`published_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_blog_posts_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`),
  CONSTRAINT `fk_blog_posts_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `booking_communication_config` */

DROP TABLE IF EXISTS `booking_communication_config`;

CREATE TABLE `booking_communication_config` (
  `pk_config_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) DEFAULT NULL,
  `purpose` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `channel` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `template_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `template_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`pk_config_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_client_loyalty` */

DROP TABLE IF EXISTS `catalog_client_loyalty`;

CREATE TABLE `catalog_client_loyalty` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL,
  `provider_id` bigint(20) unsigned DEFAULT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_user_id` bigint(20) unsigned DEFAULT NULL,
  `completed_count` int(11) NOT NULL DEFAULT '0',
  `free_earned` int(11) NOT NULL DEFAULT '0',
  `free_used` int(11) NOT NULL DEFAULT '0',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_loyalty` (`tenant_id`,`service_id`,`provider_id`,`client_mobile`),
  KEY `idx_ccl_tenant_service` (`tenant_id`,`service_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_customizer_configs` */

DROP TABLE IF EXISTS `catalog_customizer_configs`;

CREATE TABLE `catalog_customizer_configs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `tenant_id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `catalog_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `topbar_bg_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFFFFF',
  `topbar_text_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#000000',
  `topbar_show_logo` tinyint(1) NOT NULL DEFAULT '1',
  `topbar_show_name` tinyint(1) NOT NULL DEFAULT '1',
  `topbar_logo_url` text COLLATE utf8mb4_unicode_ci,
  `topbar_brand_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `topbar_font_family` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Inter',
  `topbar_font_size` varchar(11) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '16px',
  `primary_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#6C3FC5',
  `secondary_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#4CAF50',
  `background_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#F3F2F8',
  `card_bg_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFFFFF',
  `body_font_family` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Inter',
  `border_radius` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '12px',
  `button_border_radius` varchar(11) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '50px',
  `stepper_style` enum('numbered','dotted','progress-bar') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'numbered',
  `stepper_active_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#6C3FC5',
  `stepper_done_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#4CAF50',
  `stepper_inactive_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#CCCCCC',
  `show_stepper` tinyint(1) NOT NULL DEFAULT '1',
  `pay_button_text` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pay Securely',
  `pay_button_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#4CAF50',
  `show_order_summary` tinyint(1) NOT NULL DEFAULT '1',
  `payment_note` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_client_catalog` (`tenant_id`,`catalog_id`),
  KEY `idx_cc_configs_client` (`tenant_id`),
  KEY `idx_cc_configs_catalog` (`catalog_id`),
  KEY `idx_tenant_catalog` (`tenant_id`,`catalog_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_customizer_flows` */

DROP TABLE IF EXISTS `catalog_customizer_flows`;

CREATE TABLE `catalog_customizer_flows` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `config_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `total_steps` int(11) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_customizer_form_fields` */

DROP TABLE IF EXISTS `catalog_customizer_form_fields`;

CREATE TABLE `catalog_customizer_form_fields` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `step_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_label` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_type` enum('text','email','tel','number','date','time','datetime','textarea','select','radio','checkbox','file','location') COLLATE utf8mb4_unicode_ci NOT NULL,
  `placeholder` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_required` tinyint(1) NOT NULL DEFAULT '1',
  `is_visible` tinyint(1) NOT NULL DEFAULT '1',
  `field_order` int(11) NOT NULL,
  `default_value` text COLLATE utf8mb4_unicode_ci,
  `validation_rules` json DEFAULT NULL,
  `options` json DEFAULT NULL,
  `section_label` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `section_icon` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `grid_cols` tinyint(4) NOT NULL DEFAULT '1' COMMENT '1=full width, 2=half width',
  `carry_in_url_param` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_step_field_key` (`step_id`,`field_key`),
  KEY `idx_cc_form_fields_step` (`step_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_customizer_steps` */

DROP TABLE IF EXISTS `catalog_customizer_steps`;

CREATE TABLE `catalog_customizer_steps` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `flow_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `step_order` int(11) NOT NULL,
  `step_type` enum('service_selection','sub_service_selection','provider_selection','package_selection','schedule','personal_details','coupon','payment') COLLATE utf8mb4_unicode_ci NOT NULL,
  `step_label` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_optional` tinyint(1) NOT NULL DEFAULT '0',
  `display_config` json DEFAULT NULL,
  `capture_fields` json DEFAULT NULL,
  `url_params_to_next` json DEFAULT NULL,
  `show_summary_card` tinyint(1) NOT NULL DEFAULT '0',
  `summary_fields` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_flow_step_order` (`flow_id`,`step_order`),
  KEY `idx_cc_steps_flow` (`flow_id`),
  KEY `idx_cc_steps_type` (`step_type`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_customizer_url_params` */

DROP TABLE IF EXISTS `catalog_customizer_url_params`;

CREATE TABLE `catalog_customizer_url_params` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `config_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `param_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_step_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_config_param_key` (`config_id`,`param_key`),
  KEY `idx_cc_url_params_config` (`config_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_offer_usage` */

DROP TABLE IF EXISTS `catalog_offer_usage`;

CREATE TABLE `catalog_offer_usage` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `offer_id` bigint(20) unsigned NOT NULL,
  `order_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_given` decimal(10,2) NOT NULL DEFAULT '0.00',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cou_offer_id` (`offer_id`),
  KEY `idx_cou_order_id` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=84 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_offers` */

DROP TABLE IF EXISTS `catalog_offers`;

CREATE TABLE `catalog_offers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned DEFAULT NULL COMMENT 'Scope: specific service (NULL = tenant-wide)',
  `offer_type` enum('BUY_N_GET_1_FREE','LOYALTY_FREE','FLAT_DISCOUNT','PERCENTAGE_DISCOUNT','FIRST_N_FREE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'e.g. "Buy 3 Get 1 Free"',
  `description` text COLLATE utf8mb4_unicode_ci,
  `buy_quantity` int(11) DEFAULT NULL COMMENT 'For BUY_N_GET_1_FREE: N value',
  `get_quantity` int(11) DEFAULT '1' COMMENT 'For BUY_N_GET_1_FREE: free count',
  `loyalty_threshold` int(11) DEFAULT NULL COMMENT 'For LOYALTY_FREE: after N completions',
  `first_n_count` int(11) DEFAULT NULL COMMENT 'For FIRST_N_FREE: first N orders free',
  `discount_type` enum('PERCENTAGE','FLAT','FIXED') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_value` decimal(10,2) DEFAULT '0.00',
  `min_order_amount` decimal(10,2) DEFAULT '0.00',
  `max_discount_cap` decimal(10,2) DEFAULT NULL COMMENT 'Max discount ceiling',
  `applies_to` enum('ALL_VARIANTS','SPECIFIC_VARIANT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ALL_VARIANTS',
  `variant_id` bigint(20) unsigned DEFAULT NULL COMMENT 'Set when applies_to = SPECIFIC_VARIANT',
  `usage_limit` int(11) DEFAULT NULL COMMENT 'NULL = unlimited',
  `usage_count` int(11) NOT NULL DEFAULT '0',
  `per_client_limit` int(11) DEFAULT NULL COMMENT 'Max uses per client',
  `valid_from` date DEFAULT NULL,
  `valid_until` date DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','EXPIRED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_co_tenant_id` (`tenant_id`),
  KEY `idx_co_service_id` (`service_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_order_items` */

DROP TABLE IF EXISTS `catalog_order_items`;

CREATE TABLE `catalog_order_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `variant_id` bigint(20) unsigned NOT NULL,
  `variant_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Snapshot at time of order',
  `quantity` decimal(10,2) NOT NULL DEFAULT '1.00',
  `unit_price` decimal(10,2) NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `discount_source` enum('NONE','SERVICE','VARIANT','OFFER') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(10,2) NOT NULL,
  `meta` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_coi_order_id` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=161 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_orders` */

DROP TABLE IF EXISTS `catalog_orders`;

CREATE TABLE `catalog_orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `order_ref` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Human-readable ref: ORD-2026-0001',
  `catalog_type` enum('BOOKING','ORDER','PURCHASE','VISIT_SCHEDULE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `booking_method` enum('CATALOG','MANUAL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CATALOG',
  `service_id` bigint(20) unsigned NOT NULL,
  `subservice_id` bigint(20) unsigned DEFAULT NULL,
  `provider_id` bigint(20) unsigned DEFAULT NULL,
  `variant_id` bigint(20) unsigned NOT NULL,
  `offer_id` bigint(20) unsigned DEFAULT NULL,
  `referral_code_id` bigint(20) unsigned DEFAULT NULL,
  `referral_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `client_user_id` bigint(20) unsigned DEFAULT NULL,
  `client_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `scheduled_date` date DEFAULT NULL COMMENT 'For BOOKING / VISIT_SCHEDULE',
  `scheduled_start` time DEFAULT NULL,
  `scheduled_end` time DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL DEFAULT '1.00',
  `unit_price` decimal(10,2) NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `offer_discount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `referral_discount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `influencer_id` bigint(20) unsigned DEFAULT NULL,
  `influencer_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_discount` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Sum of all variant-level + offer discounts across items',
  `total_tax` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Reserved for future tax calculation',
  `payment_method_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
  `has_extra_purchase` tinyint(1) NOT NULL DEFAULT '0',
  `extra_purchase_notes` text COLLATE utf8mb4_unicode_ci,
  `extra_purchase_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(10,2) NOT NULL,
  `amount_paid` decimal(10,2) NOT NULL DEFAULT '0.00',
  `balance_amount` decimal(10,2) DEFAULT '0.00',
  `payment_stage` enum('UNPAID','ADVANCE_PAID','FULLY_PAID','PARTIALLY_REFUNDED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNPAID',
  `completed_payment_at` datetime DEFAULT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `payment_mode` enum('FULL_PAYMENT','ADVANCE_ONLY','ADVANCE_OR_FULL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FULL_PAYMENT',
  `advance_type` enum('FIXED','PERCENTAGE') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `advance_value` decimal(10,2) DEFAULT NULL,
  `advance_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `is_advance_refundable` tinyint(1) NOT NULL DEFAULT '0',
  `payment_status` enum('PENDING','PARTIAL','PAID','FAILED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `payment_method` enum('CASH','CREDIT_CARD','DEBIT_CARD','QR','PAYMENT_GATEWAY','ONLINE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CASH',
  `razorpay_order_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `razorpay_payment_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `order_status` enum('PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `meta` json DEFAULT NULL COMMENT 'Extra fields per catalog type',
  `webhook_sent` tinyint(1) NOT NULL DEFAULT '0',
  `webhook_sent_at` datetime DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_order_ref` (`tenant_id`,`order_ref`),
  KEY `idx_co_tenant_id` (`tenant_id`),
  KEY `idx_co_service_id` (`service_id`),
  KEY `idx_co_provider_id` (`provider_id`),
  KEY `idx_co_client` (`client_mobile`),
  KEY `idx_co_scheduled` (`scheduled_date`)
) ENGINE=InnoDB AUTO_INCREMENT=233 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_providers` */

DROP TABLE IF EXISTS `catalog_providers`;

CREATE TABLE `catalog_providers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'FK to users.id if provider has a login',
  `external_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client CRM reference ID',
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `profile_image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta` json DEFAULT NULL COMMENT 'Extra fields: specializations, languages, rating etc.',
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cp_tenant_id` (`tenant_id`),
  KEY `idx_cp_external_id` (`external_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_service_providers` */

DROP TABLE IF EXISTS `catalog_service_providers`;

CREATE TABLE `catalog_service_providers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `service_id` bigint(20) unsigned NOT NULL COMMENT 'FK to catalog_services (service or subservice)',
  `subservice_id` bigint(20) unsigned DEFAULT NULL,
  `provider_id` bigint(20) unsigned NOT NULL,
  `sort_order` int(11) NOT NULL DEFAULT '0',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_csp_service_provider` (`service_id`,`provider_id`),
  KEY `idx_csp_provider_id` (`provider_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_services` */

DROP TABLE IF EXISTS `catalog_services`;

CREATE TABLE `catalog_services` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `parent_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = top-level service, set = subservice',
  `external_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client CRM reference ID',
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `catalog_type` enum('BOOKING','ORDER','PURCHASE','VISIT_SCHEDULE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'BOOKING',
  `mode` enum('SOLO','ORG') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SOLO',
  `sort_order` int(11) NOT NULL DEFAULT '0',
  `discount_type` enum('PERCENTAGE','FLAT') COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Service-level discount applies to all variants',
  `discount_value` decimal(10,2) DEFAULT '0.00',
  `discount_label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. "20% OFF"',
  `status` enum('ACTIVE','INACTIVE','DRAFT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cs_tenant_id` (`tenant_id`),
  KEY `idx_cs_parent_id` (`parent_id`),
  KEY `idx_cs_external_id` (`external_id`),
  CONSTRAINT `fk_cs_parent` FOREIGN KEY (`parent_id`) REFERENCES `catalog_services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_variants` */

DROP TABLE IF EXISTS `catalog_variants`;

CREATE TABLE `catalog_variants` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL COMMENT 'FK to catalog_services',
  `subservice_id` bigint(20) unsigned DEFAULT NULL,
  `provider_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = solo mode, set = org mode',
  `external_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client CRM reference ID',
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'e.g. 30 min consultation, Full Size',
  `description` text COLLATE utf8mb4_unicode_ci,
  `duration_minutes` int(11) DEFAULT NULL COMMENT 'For time-based services',
  `quantity` decimal(10,2) DEFAULT NULL COMMENT 'For quantity-based (e.g. 1 pizza)',
  `unit` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'min, kg, piece, sqft etc.',
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `payment_mode` enum('FULL_PAYMENT','ADVANCE_ONLY','ADVANCE_OR_FULL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FULL_PAYMENT',
  `advance_type` enum('FIXED','PERCENTAGE') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `advance_value` decimal(10,2) DEFAULT NULL,
  `advance_amount` decimal(10,2) DEFAULT NULL,
  `is_advance_refundable` tinyint(1) NOT NULL DEFAULT '0',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `discount_type` enum('PERCENTAGE','FLAT') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_value` decimal(10,2) DEFAULT '0.00',
  `discount_label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. "10% OFF"',
  `sort_order` int(11) NOT NULL DEFAULT '0',
  `is_addon` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = addon, can only be added alongside a non-addon variant',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cv_tenant_id` (`tenant_id`),
  KEY `idx_cv_service_id` (`service_id`),
  KEY `idx_cv_provider_id` (`provider_id`),
  KEY `idx_cv_external_id` (`external_id`),
  KEY `idx_cv_subservice` (`subservice_id`)
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_webhook_logs` */

DROP TABLE IF EXISTS `catalog_webhook_logs`;

CREATE TABLE `catalog_webhook_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `webhook_id` bigint(20) unsigned NOT NULL,
  `order_id` bigint(20) unsigned NOT NULL,
  `event_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` json DEFAULT NULL,
  `status` enum('SUCCESS','FAILED','PENDING') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `response_code` int(11) DEFAULT NULL,
  `response_body` text COLLATE utf8mb4_unicode_ci,
  `attempt_count` int(11) NOT NULL DEFAULT '0',
  `last_attempt` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cwl_order_id` (`order_id`),
  KEY `idx_cwl_webhook_id` (`webhook_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `catalog_webhooks` */

DROP TABLE IF EXISTS `catalog_webhooks`;

CREATE TABLE `catalog_webhooks` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned DEFAULT NULL,
  `provider_id` bigint(20) unsigned DEFAULT NULL,
  `event_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'e.g. order.created, payment.success, order.completed',
  `url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `secret` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'HMAC signing secret',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cw_tenant_id` (`tenant_id`),
  KEY `idx_cw_service_id` (`service_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `conversations` */

DROP TABLE IF EXISTS `conversations`;

CREATE TABLE `conversations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` bigint(20) unsigned NOT NULL,
  `visitor_id` bigint(20) unsigned NOT NULL,
  `assigned_agent` bigint(20) unsigned DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'open',
  `handled_by` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'bot',
  `page_url` text COLLATE utf8mb4_unicode_ci,
  `referrer` text COLLATE utf8mb4_unicode_ci,
  `started_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  `last_message_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_conversations_widget_id` (`widget_id`),
  KEY `fk_conversations_visitor_id` (`visitor_id`),
  KEY `fk_conversations_assigned_agent` (`assigned_agent`),
  KEY `idx_conv_status` (`status`),
  KEY `idx_conv_last_msg` (`last_message_at`),
  CONSTRAINT `fk_conversations_assigned_agent` FOREIGN KEY (`assigned_agent`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_conversations_visitor_id` FOREIGN KEY (`visitor_id`) REFERENCES `visitors` (`id`),
  CONSTRAINT `fk_conversations_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `country_master` */

DROP TABLE IF EXISTS `country_master`;

CREATE TABLE `country_master` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `country_name` varchar(100) NOT NULL,
  `iso_code` char(2) NOT NULL,
  `iso_code_3` char(3) DEFAULT NULL,
  `phone_code` varchar(10) NOT NULL,
  `currency_code` char(3) NOT NULL,
  `currency_symbol_b64` varchar(200) DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_iso_code` (`iso_code`),
  KEY `idx_currency` (`currency_code`),
  KEY `uk_phone_code` (`phone_code`)
) ENGINE=InnoDB AUTO_INCREMENT=589 DEFAULT CHARSET=utf8mb4;

/*Table structure for table `country_tax_config` */

DROP TABLE IF EXISTS `country_tax_config`;

CREATE TABLE `country_tax_config` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tax_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tax_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tax_percentage` decimal(5,2) NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_country_tax` (`country_code`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_audience_segments` */

DROP TABLE IF EXISTS `ds_audience_segments`;

CREATE TABLE `ds_audience_segments` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_business_details` */

DROP TABLE IF EXISTS `ds_business_details`;

CREATE TABLE `ds_business_details` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_business_profiles` */

DROP TABLE IF EXISTS `ds_business_profiles`;

CREATE TABLE `ds_business_profiles` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_checkpoints` */

DROP TABLE IF EXISTS `ds_checkpoints`;

CREATE TABLE `ds_checkpoints` (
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
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_context_history` */

DROP TABLE IF EXISTS `ds_context_history`;

CREATE TABLE `ds_context_history` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_generated_assets` */

DROP TABLE IF EXISTS `ds_generated_assets`;

CREATE TABLE `ds_generated_assets` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `thread_id` bigint(20) unsigned NOT NULL,
  `asset_type` enum('text','image','composed') COLLATE utf8mb4_unicode_ci NOT NULL,
  `text_body` longtext COLLATE utf8mb4_unicode_ci,
  `footer_hints` json DEFAULT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_prompt_text` text COLLATE utf8mb4_unicode_ci,
  `optimized_text_prompt` text COLLATE utf8mb4_unicode_ci,
  `optimized_image_prompt` text COLLATE utf8mb4_unicode_ci,
  `version` int(11) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ds_ga_thread` (`thread_id`),
  CONSTRAINT `fk_ds_ga_thread` FOREIGN KEY (`thread_id`) REFERENCES `ds_threads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_publish_records` */

DROP TABLE IF EXISTS `ds_publish_records`;

CREATE TABLE `ds_publish_records` (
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

/*Table structure for table `ds_threads` */

DROP TABLE IF EXISTS `ds_threads`;

CREATE TABLE `ds_threads` (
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
  `retry_count` int(11) DEFAULT '0',
  `composed_template` json DEFAULT NULL,
  `published_channels` json DEFAULT NULL,
  `error_message` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ds_threads_uuid` (`uuid`),
  KEY `idx_ds_threads_tenant` (`tenant_id`),
  KEY `idx_ds_threads_bp` (`business_profile_id`),
  CONSTRAINT `fk_ds_threads_bp` FOREIGN KEY (`business_profile_id`) REFERENCES `ds_business_profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ds_threads_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `ds_user_preferences` */

DROP TABLE IF EXISTS `ds_user_preferences`;

CREATE TABLE `ds_user_preferences` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `entitlement_cache` */

DROP TABLE IF EXISTS `entitlement_cache`;

CREATE TABLE `entitlement_cache` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `access_type` enum('PRODUCT','MODULE','FEATURE','ENTITY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `access_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `effective_included_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `effective_addon_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `effective_override_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `effective_total_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `overage_allowed` tinyint(1) NOT NULL DEFAULT '0',
  `hard_limit_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `computed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_entitlement_cache` (`tenant_id`,`access_type`,`access_code`),
  KEY `idx_entitlement_cache_subscription` (`subscription_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `entitlement_overrides` */

DROP TABLE IF EXISTS `entitlement_overrides`;

CREATE TABLE `entitlement_overrides` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `access_type` enum('PRODUCT','MODULE','FEATURE','ENTITY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `access_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `included_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `overage_allowed` tinyint(1) NOT NULL DEFAULT '0',
  `hard_limit_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `starts_at` datetime NOT NULL,
  `ends_at` datetime DEFAULT NULL,
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_entitlement_overrides_subscription_id` (`subscription_id`),
  KEY `fk_entitlement_overrides_created_by` (`created_by`),
  KEY `idx_entitlement_overrides_lookup` (`tenant_id`,`access_type`,`access_code`,`status`),
  CONSTRAINT `fk_entitlement_overrides_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_entitlement_overrides_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `fk_entitlement_overrides_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `entity_pricing` */

DROP TABLE IF EXISTS `entity_pricing`;

CREATE TABLE `entity_pricing` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_per_unit` decimal(12,2) NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_entity_country` (`product_entity_id`,`country_code`),
  CONSTRAINT `fk_entity_pricing_entity` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `faqs` */

DROP TABLE IF EXISTS `faqs`;

CREATE TABLE `faqs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` bigint(20) unsigned NOT NULL,
  `question` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `answer` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `keywords` json NOT NULL,
  `source` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'manual',
  `is_active` tinyint(1) DEFAULT '1',
  `sort_order` int(11) DEFAULT '0',
  `hit_count` int(11) DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_faqs_widget_id` (`widget_id`),
  CONSTRAINT `fk_faqs_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `feature_pricing` */

DROP TABLE IF EXISTS `feature_pricing`;

CREATE TABLE `feature_pricing` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `feature_id` bigint(20) unsigned NOT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_price` decimal(12,2) NOT NULL,
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `final_price` decimal(12,2) NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_feature_country` (`feature_id`,`country_code`),
  CONSTRAINT `fk_feature_pricing_feature` FOREIGN KEY (`feature_id`) REFERENCES `features` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `features` */

DROP TABLE IF EXISTS `features`;

CREATE TABLE `features` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `module_id` bigint(20) unsigned NOT NULL,
  `feature_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `feature_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `addon_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_feature_code` (`product_id`,`feature_code`),
  UNIQUE KEY `uq_module_feature_code` (`module_id`,`feature_code`),
  CONSTRAINT `fk_features_module_id` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`),
  CONSTRAINT `fk_features_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `influencer_tenants` */

DROP TABLE IF EXISTS `influencer_tenants`;

CREATE TABLE `influencer_tenants` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `influencer_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `commission_type` enum('PERCENTAGE','FLAT','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PERCENTAGE',
  `commission_value` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_influencer_tenant` (`influencer_id`,`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `influencers` */

DROP TABLE IF EXISTS `influencers`;

CREATE TABLE `influencers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL COMMENT 'FK to users.id, role must be influencer',
  `bio` text COLLATE utf8mb4_unicode_ci,
  `social_handle` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','BLOCKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_influencer_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `invoice_items` */

DROP TABLE IF EXISTS `invoice_items`;

CREATE TABLE `invoice_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `invoice_id` bigint(20) unsigned NOT NULL,
  `line_type` enum('BASE_PLAN','ADDON','OVERAGE','ADJUSTMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_entity_id` bigint(20) unsigned DEFAULT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` decimal(12,2) NOT NULL DEFAULT '1.00',
  `unit_price` decimal(12,4) NOT NULL DEFAULT '0.0000',
  `line_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `metadata_json` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_invoice_items_product_entity_id` (`product_entity_id`),
  KEY `idx_invoice_items_invoice_id` (`invoice_id`),
  CONSTRAINT `fk_invoice_items_invoice_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`),
  CONSTRAINT `fk_invoice_items_product_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `invoices` */

DROP TABLE IF EXISTS `invoices`;

CREATE TABLE `invoices` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `source_type` enum('SUBSCRIPTION','CATALOG_ORDER','ADDON_PURCHASE','CHARGE','BILL_PAYMENT','OVERAGE_BILL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBSCRIPTION',
  `source_id` bigint(20) unsigned NOT NULL DEFAULT '0',
  `source_ref` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Human-readable ref e.g. ORD-20260101-001',
  `client_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `client_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `client_gstin` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `client_address` text COLLATE utf8mb4_unicode_ci,
  `biller_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `biller_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `biller_phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `biller_address` text COLLATE utf8mb4_unicode_ci,
  `biller_gstin` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `line_items` json DEFAULT NULL COMMENT 'Denormalized snapshot of items at invoice time',
  `payment_method` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_ref` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'razorpay_payment_id / txn id',
  `paid_by_user_id` bigint(20) unsigned DEFAULT NULL,
  `grovit_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `grovit_file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sent_to_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `resent_count` int(11) NOT NULL DEFAULT '0',
  `last_resent_at` datetime DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `meta` json DEFAULT NULL,
  `billing_period_start` date NOT NULL,
  `billing_period_end` date NOT NULL,
  `status` enum('DRAFT','FINALIZED','PAID','VOID') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `subtotal_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `due_date` date DEFAULT NULL,
  `finalized_at` datetime DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `invoice_number` (`invoice_number`),
  UNIQUE KEY `uq_source` (`source_type`,`source_id`),
  KEY `fk_invoices_created_by` (`created_by`),
  KEY `idx_invoices_tenant_period` (`tenant_id`,`billing_period_start`,`billing_period_end`),
  KEY `idx_invoices_subscription_status` (`subscription_id`,`status`),
  KEY `idx_inv_client_email` (`client_email`),
  KEY `idx_inv_source_type` (`source_type`),
  KEY `idx_inv_status` (`status`),
  CONSTRAINT `fk_invoices_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_invoices_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `fk_invoices_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=95 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `media_uploads` */

DROP TABLE IF EXISTS `media_uploads`;

CREATE TABLE `media_uploads` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_name` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `url` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_type` enum('image','pdf','excel','video') COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size_bytes` bigint(20) unsigned NOT NULL DEFAULT '0',
  `uploaded_by` bigint(20) unsigned DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tenant_id` (`tenant_id`),
  KEY `idx_uploaded_by` (`uploaded_by`),
  KEY `idx_file_type` (`file_type`),
  KEY `idx_tenant_file_type` (`tenant_id`,`file_type`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_media_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `messages` */

DROP TABLE IF EXISTS `messages`;

CREATE TABLE `messages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conversation_id` bigint(20) unsigned NOT NULL,
  `sender_type` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sender_id` bigint(20) unsigned DEFAULT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'text',
  `attachment_url` text COLLATE utf8mb4_unicode_ci,
  `match_type` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `faq_id` bigint(20) unsigned DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `sent_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_messages_conversation_id` (`conversation_id`),
  KEY `fk_messages_faq_id` (`faq_id`),
  KEY `idx_messages_conv_sent` (`conversation_id`,`sent_at`),
  CONSTRAINT `fk_messages_conversation_id` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_faq_id` FOREIGN KEY (`faq_id`) REFERENCES `faqs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `meta_onboarding` */

DROP TABLE IF EXISTS `meta_onboarding`;

CREATE TABLE `meta_onboarding` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` int(10) unsigned NOT NULL,
  `has_facebook_page` tinyint(1) NOT NULL DEFAULT '0',
  `facebook_page_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `facebook_page_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `facebook_page_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `has_facebook_account` tinyint(1) NOT NULL DEFAULT '0',
  `facebook_email` varchar(320) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `facebook_password_hint` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `has_website` tinyint(1) NOT NULL DEFAULT '0',
  `website_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `whatsapp_phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `whatsapp_phone_verified` tinyint(1) NOT NULL DEFAULT '0',
  `whatsapp_business_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta_business_manager_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `onboarding_status` enum('PENDING','IN_REVIEW','APPROVED','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `submitted_at` datetime DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `reviewed_by` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tenant_meta_onboarding` (`tenant_id`),
  KEY `idx_meta_onboarding_status` (`onboarding_status`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `module_pricing` */

DROP TABLE IF EXISTS `module_pricing`;

CREATE TABLE `module_pricing` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `module_id` bigint(20) unsigned NOT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_price` decimal(12,2) NOT NULL,
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `final_price` decimal(12,2) DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_module_country` (`module_id`,`country_code`),
  CONSTRAINT `fk_module_pricing_module` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `modules` */

DROP TABLE IF EXISTS `modules`;

CREATE TABLE `modules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `module_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `addon_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_module_code` (`product_id`,`module_code`),
  CONSTRAINT `fk_modules_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `notification_reads` */

DROP TABLE IF EXISTS `notification_reads`;

CREATE TABLE `notification_reads` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `notification_id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `seen_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notification_read` (`notification_id`,`user_id`),
  KEY `idx_notification_reads_user_id` (`user_id`),
  CONSTRAINT `fk_nr_notification_id` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `notifications` */

DROP TABLE IF EXISTS `notifications`;

CREATE TABLE `notifications` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'icon key e.g. SESSION, ASSIGNMENT, SYSTEM',
  `action_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'optional frontend route to redirect on click',
  `metadata` json DEFAULT NULL COMMENT 'extra context e.g. bookingId, sessionName, time',
  `audience` enum('USER','GLOBAL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USER',
  `target_user_id` bigint(20) unsigned DEFAULT NULL COMMENT 'null for GLOBAL notifications',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_target_user_id` (`target_user_id`),
  KEY `idx_notifications_audience` (`audience`),
  KEY `idx_notifications_created_at` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `outbox_events` */

DROP TABLE IF EXISTS `outbox_events`;

CREATE TABLE `outbox_events` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `event_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_version` int(11) NOT NULL DEFAULT '1',
  `aggregate_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned DEFAULT NULL,
  `payload_json` json NOT NULL,
  `headers_json` json DEFAULT NULL,
  `status` enum('PENDING','PROCESSING','PROCESSED','FAILED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `retry_count` int(11) NOT NULL DEFAULT '0',
  `available_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `processed_at` datetime DEFAULT NULL,
  `error_message` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `event_id` (`event_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1184 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `overage_bill_items` */

DROP TABLE IF EXISTS `overage_bill_items`;

CREATE TABLE `overage_bill_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `overage_bill_id` bigint(20) unsigned NOT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `tier_label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_overage_bill_items_bill` (`overage_bill_id`),
  CONSTRAINT `fk_overage_bill_items_bill` FOREIGN KEY (`overage_bill_id`) REFERENCES `overage_bills` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `overage_bills` */

DROP TABLE IF EXISTS `overage_bills`;

CREATE TABLE `overage_bills` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `bill_number` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_cycle_start` datetime NOT NULL,
  `billing_cycle_end` datetime NOT NULL,
  `subtotal_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','PAYMENT_PENDING','PAID','WAIVED','CANCELLED') COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING',
  `invoice_id` bigint(20) unsigned DEFAULT NULL,
  `due_date` datetime DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bill_number` (`bill_number`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `payments` */

DROP TABLE IF EXISTS `payments`;

CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `invoice_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `payment_reference` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `payment_method` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_status` enum('PENDING','SUCCESS','FAILED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUCCESS',
  `paid_at` datetime NOT NULL,
  `metadata_json` json DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payment_reference` (`payment_reference`),
  KEY `fk_payments_created_by` (`created_by`),
  KEY `idx_payments_tenant_id` (`tenant_id`),
  KEY `idx_payments_invoice_id` (`invoice_id`),
  CONSTRAINT `fk_payments_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_payments_invoice_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`),
  CONSTRAINT `fk_payments_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `pending_payments` */

DROP TABLE IF EXISTS `pending_payments`;

CREATE TABLE `pending_payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned DEFAULT NULL,
  `addon_id` bigint(20) unsigned DEFAULT NULL,
  `razorpay_order_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'NA',
  `razorpay_payment_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source_type` enum('PLAN_PURCHASE','ADDON_MODULE','ADDON_FEATURE','ASTRO_BOOKING','ADDON_FLAMES','CATALOG_BOOKING','BILL_PAYMENT','ADDON_QUOTA_PACKAGE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','PAID','FAILED','CANCELED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `metadata` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_razorpay_order_id` (`razorpay_order_id`),
  KEY `idx_lookup_by_order_id_status` (`razorpay_order_id`,`status`),
  KEY `fk_pending_payments_tenant_id` (`tenant_id`),
  CONSTRAINT `fk_pending_payments_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=475 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `permissions` */

DROP TABLE IF EXISTS `permissions`;

CREATE TABLE `permissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `permission_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `permission_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permission_code` (`permission_code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plan_entitlements` */

DROP TABLE IF EXISTS `plan_entitlements`;

CREATE TABLE `plan_entitlements` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `included_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `overage_allowed` tinyint(1) NOT NULL DEFAULT '0',
  `hard_limit_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_entity` (`plan_id`,`product_entity_id`),
  KEY `fk_plan_entitlements_entity_id` (`product_entity_id`),
  CONSTRAINT `fk_plan_entitlements_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`),
  CONSTRAINT `fk_plan_entitlements_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plan_features` */

DROP TABLE IF EXISTS `plan_features`;

CREATE TABLE `plan_features` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `feature_id` bigint(20) unsigned NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_feature` (`plan_id`,`feature_id`),
  KEY `fk_plan_features_feature_id` (`feature_id`),
  CONSTRAINT `fk_plan_features_feature_id` FOREIGN KEY (`feature_id`) REFERENCES `features` (`id`),
  CONSTRAINT `fk_plan_features_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plan_modules` */

DROP TABLE IF EXISTS `plan_modules`;

CREATE TABLE `plan_modules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `module_id` bigint(20) unsigned NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_module` (`plan_id`,`module_id`),
  KEY `fk_plan_modules_module_id` (`module_id`),
  CONSTRAINT `fk_plan_modules_module_id` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`),
  CONSTRAINT `fk_plan_modules_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plan_pricing_slabs` */

DROP TABLE IF EXISTS `plan_pricing_slabs`;

CREATE TABLE `plan_pricing_slabs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `slab_from` int(11) NOT NULL,
  `slab_to` int(11) NOT NULL,
  `unit_price` decimal(12,4) NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_plan_pricing_slabs_plan_id` (`plan_id`),
  KEY `fk_plan_pricing_slabs_entity_id` (`product_entity_id`),
  CONSTRAINT `fk_plan_pricing_slabs_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`),
  CONSTRAINT `fk_plan_pricing_slabs_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plan_products` */

DROP TABLE IF EXISTS `plan_products`;

CREATE TABLE `plan_products` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_product` (`plan_id`,`product_id`),
  KEY `fk_plan_products_product_id` (`product_id`),
  CONSTRAINT `fk_plan_products_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`),
  CONSTRAINT `fk_plan_products_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `plans` */

DROP TABLE IF EXISTS `plans`;

CREATE TABLE `plans` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_cycle` enum('MONTHLY','QUARTERLY','YEARLY') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MONTHLY',
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN',
  `base_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `original_price` decimal(12,2) DEFAULT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('DRAFT','ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `plan_code` (`plan_code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `pricing_overage_tiers` */

DROP TABLE IF EXISTS `pricing_overage_tiers`;

CREATE TABLE `pricing_overage_tiers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tier_from` int(11) NOT NULL,
  `tier_to` int(11) DEFAULT NULL,
  `price_per_unit` decimal(10,2) NOT NULL,
  `currency` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_overage_plan_service` (`plan_id`,`service_code`),
  CONSTRAINT `fk_pot_plan` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=136 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `pricing_plan_limits` */

DROP TABLE IF EXISTS `pricing_plan_limits`;

CREATE TABLE `pricing_plan_limits` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_id` bigint(20) unsigned NOT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quota_limit` int(11) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_service` (`plan_id`,`service_code`),
  CONSTRAINT `fk_ppl_plan` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `pricing_plans` */

DROP TABLE IF EXISTS `pricing_plans`;

CREATE TABLE `pricing_plans` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `plan_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `base_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_code` (`plan_code`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `product_entities` */

DROP TABLE IF EXISTS `product_entities`;

CREATE TABLE `product_entities` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `entity_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_type` enum('QUOTA','METERED','FEATURE_GATE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'QUOTA',
  `reset_period` enum('MONTHLY','YEARLY','NONE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MONTHLY',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_entity_code` (`product_id`,`entity_code`),
  CONSTRAINT `fk_product_entities_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `products` */

DROP TABLE IF EXISTS `products`;

CREATE TABLE `products` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `product_code` (`product_code`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `qr_codes` */

DROP TABLE IF EXISTS `qr_codes`;

CREATE TABLE `qr_codes` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) NOT NULL,
  `qr_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `qr_token` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `qr_type` enum('CATALOG','WHATSAPP','PAYMENT','CUSTOM') COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_value` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_value` text COLLATE utf8mb4_unicode_ci,
  `qr_link` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_datetime` datetime DEFAULT NULL,
  `end_datetime` datetime DEFAULT NULL,
  `last_extended_on` datetime DEFAULT NULL,
  `extended_by` bigint(20) DEFAULT NULL,
  `scan_count` int(11) NOT NULL DEFAULT '0',
  `last_scanned_on` datetime DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  `created_by` bigint(20) DEFAULT NULL,
  `created_on` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_on` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_qr_code` (`qr_code`),
  UNIQUE KEY `uk_qr_token` (`qr_token`),
  KEY `idx_tenant_id` (`tenant_id`),
  KEY `idx_qr_type` (`qr_type`),
  KEY `idx_status` (`status`),
  KEY `idx_created_on` (`created_on`),
  KEY `idx_qr_token` (`qr_token`),
  KEY `idx_validity_window` (`start_datetime`,`end_datetime`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `quota_addon_pricing` */

DROP TABLE IF EXISTS `quota_addon_pricing`;

CREATE TABLE `quota_addon_pricing` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `addon_id` bigint(20) unsigned NOT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL,
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_price` decimal(12,2) NOT NULL,
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quota_addon_country` (`addon_id`,`country_code`),
  CONSTRAINT `fk_quota_addon_pricing_addon` FOREIGN KEY (`addon_id`) REFERENCES `quota_addons` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `quota_addons` */

DROP TABLE IF EXISTS `quota_addons`;

CREATE TABLE `quota_addons` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `addon_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `addon_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quota_amount` int(11) NOT NULL,
  `validity_type` enum('ONETIME','MONTHLY','QUARTERLY','YEARLY') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ONETIME',
  `validity_days` int(11) DEFAULT NULL,
  `is_stackable` tinyint(1) NOT NULL DEFAULT '1',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quota_addon_code` (`addon_code`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `referral_codes` */

DROP TABLE IF EXISTS `referral_codes`;

CREATE TABLE `referral_codes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `influencer_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_type` enum('PERCENTAGE','FLAT','FIXED') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_value` decimal(10,2) DEFAULT '0.00',
  `max_discount_cap` decimal(10,2) DEFAULT NULL COMMENT 'Only for PERCENTAGE type',
  `usage_limit` int(11) DEFAULT NULL COMMENT 'NULL = unlimited global uses',
  `usage_count` int(11) DEFAULT '0',
  `per_customer_limit` int(11) DEFAULT '1' COMMENT 'Max uses per unique customer mobile',
  `valid_from` date DEFAULT NULL,
  `valid_until` date DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','EXPIRED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by_role` enum('INFLUENCER','TENANT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INFLUENCER',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_referral_code_tenant` (`code`,`tenant_id`),
  KEY `idx_rc_influencer` (`influencer_id`),
  KEY `idx_rc_tenant` (`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `referral_links` */

DROP TABLE IF EXISTS `referral_links`;

CREATE TABLE `referral_links` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `referral_code_id` bigint(20) unsigned NOT NULL,
  `token` varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Long random URL-safe token',
  `expires_at` datetime DEFAULT NULL,
  `status` enum('ACTIVE','EXPIRED','REVOKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `link_url` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `qr_url` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_referral_token` (`token`),
  KEY `idx_rl_referral_code` (`referral_code_id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `referral_usage` */

DROP TABLE IF EXISTS `referral_usage`;

CREATE TABLE `referral_usage` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `referral_code_id` bigint(20) unsigned NOT NULL,
  `order_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `client_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_given` decimal(10,2) NOT NULL DEFAULT '0.00',
  `commission_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `commission_status` enum('PENDING','APPROVED','PAID','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ru_referral_code` (`referral_code_id`),
  KEY `idx_ru_order` (`order_id`),
  KEY `idx_ru_tenant` (`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `request_review_config` */

DROP TABLE IF EXISTS `request_review_config`;

CREATE TABLE `request_review_config` (
  `pk_config_id` bigint(20) NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) DEFAULT NULL,
  `channel` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `template_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `template_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`pk_config_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `reviews` */

DROP TABLE IF EXISTS `reviews`;

CREATE TABLE `reviews` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `module_id` bigint(20) unsigned DEFAULT NULL,
  `feature_id` bigint(20) unsigned DEFAULT NULL,
  `reviewer_user_id` bigint(20) unsigned NOT NULL,
  `rating` tinyint(3) unsigned NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `review_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `reviewer_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reviewer_profile_image` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `review_status` enum('PENDING','APPROVED','REJECTED','HIDDEN') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `admin_response` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `moderated_by` bigint(20) unsigned DEFAULT NULL,
  `moderated_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_tenant_id` (`tenant_id`),
  KEY `idx_reviews_product_id` (`product_id`),
  KEY `idx_reviews_module_id` (`module_id`),
  KEY `idx_reviews_feature_id` (`feature_id`),
  KEY `idx_reviews_status` (`review_status`),
  KEY `idx_reviews_reviewer_user_id` (`reviewer_user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `role_permissions` */

DROP TABLE IF EXISTS `role_permissions`;

CREATE TABLE `role_permissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` bigint(20) unsigned NOT NULL,
  `permission_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_role_permission` (`role_id`,`permission_id`),
  KEY `fk_role_permissions_permission_id` (`permission_id`),
  CONSTRAINT `fk_role_permissions_permission_id` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`),
  CONSTRAINT `fk_role_permissions_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `roles` */

DROP TABLE IF EXISTS `roles`;

CREATE TABLE `roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `role_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_system_role` tinyint(1) NOT NULL DEFAULT '1',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `role_code` (`role_code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `scrape_jobs` */

DROP TABLE IF EXISTS `scrape_jobs`;

CREATE TABLE `scrape_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `url` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `result` json DEFAULT NULL,
  `error` text COLLATE utf8mb4_unicode_ci,
  `started_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_scrape_jobs_tenant_id` (`tenant_id`),
  CONSTRAINT `fk_scrape_jobs_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `session_notes` */

DROP TABLE IF EXISTS `session_notes`;

CREATE TABLE `session_notes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` bigint(20) unsigned NOT NULL,
  `note_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_session_notes_booking_id` (`booking_id`),
  KEY `idx_session_notes_created_by` (`created_by`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `slot_bookings` */

DROP TABLE IF EXISTS `slot_bookings`;

CREATE TABLE `slot_bookings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned DEFAULT NULL,
  `order_id` bigint(20) unsigned DEFAULT NULL,
  `resource_id` bigint(20) unsigned DEFAULT NULL,
  `service_id` bigint(20) unsigned DEFAULT NULL,
  `variant_id` bigint(20) unsigned DEFAULT NULL,
  `booking_date` date DEFAULT NULL,
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `duration_minutes` int(11) DEFAULT NULL,
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'UTC' COMMENT 'Timezone of the resource at booking time',
  `status` enum('CONFIRMED','CANCELLED','COMPLETED','NO_SHOW') COLLATE utf8mb4_unicode_ci DEFAULT 'CONFIRMED',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `slot_overrides` */

DROP TABLE IF EXISTS `slot_overrides`;

CREATE TABLE `slot_overrides` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `resource_id` bigint(20) unsigned NOT NULL,
  `override_date` date NOT NULL,
  `override_type` enum('ABSENT','BUSY') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ABSENT',
  `start_time` time DEFAULT NULL COMMENT 'NULL = full day override',
  `end_time` time DEFAULT NULL COMMENT 'NULL = full day override',
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC' COMMENT 'Timezone of the resource at override creation',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_so_tenant_id` (`tenant_id`),
  KEY `idx_so_resource_id` (`resource_id`),
  KEY `idx_so_date` (`override_date`),
  CONSTRAINT `fk_so_resource` FOREIGN KEY (`resource_id`) REFERENCES `slot_resources` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=60 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `slot_resource_services` */

DROP TABLE IF EXISTS `slot_resource_services`;

CREATE TABLE `slot_resource_services` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `resource_id` bigint(20) unsigned NOT NULL,
  `service_id` bigint(20) unsigned NOT NULL,
  `variant_id` bigint(20) unsigned DEFAULT NULL COMMENT 'NULL = all variants of service',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_resource_service_variant` (`resource_id`,`service_id`,`variant_id`),
  KEY `idx_srs_tenant_id` (`tenant_id`),
  KEY `idx_srs_resource_id` (`resource_id`),
  KEY `idx_srs_service_id` (`service_id`),
  KEY `fk_srs_variant` (`variant_id`),
  CONSTRAINT `fk_srs_resource` FOREIGN KEY (`resource_id`) REFERENCES `slot_resources` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_srs_service` FOREIGN KEY (`service_id`) REFERENCES `catalog_services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_srs_variant` FOREIGN KEY (`variant_id`) REFERENCES `catalog_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `slot_resources` */

DROP TABLE IF EXISTS `slot_resources`;

CREATE TABLE `slot_resources` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_type` enum('WORKER','MACHINE','CHAIR','TECHNICIAN','ASTROLOGER','ASSISTANT','OTHER') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'WORKER',
  `description` text COLLATE utf8mb4_unicode_ci,
  `color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Hex color for calendar view',
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC' COMMENT 'IANA timezone: Asia/Kolkata, America/Sao_Paulo, etc.',
  `use_tenant_schedule_as_default` tinyint(1) NOT NULL DEFAULT '1',
  `is_owner` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = org owner acting as solo resource',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sr_tenant_id` (`tenant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `slot_schedules` */

DROP TABLE IF EXISTS `slot_schedules`;

CREATE TABLE `slot_schedules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `resource_id` bigint(20) unsigned NOT NULL,
  `schedule_type` enum('ALL_DAYS','DAY_OF_WEEK','SPECIFIC_DATE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ALL_DAYS',
  `day_of_week` tinyint(1) DEFAULT NULL COMMENT '0=Sunday,1=Monday,...,6=Saturday — used when schedule_type=DAY_OF_WEEK',
  `specific_date` date DEFAULT NULL COMMENT 'Used when schedule_type=SPECIFIC_DATE',
  `session` enum('MORNING','AFTERNOON','EVENING','NIGHT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC' COMMENT 'Copied from slot_resources.timezone at time of save',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ss_tenant_id` (`tenant_id`),
  KEY `idx_ss_resource_id` (`resource_id`),
  KEY `idx_ss_date` (`specific_date`),
  KEY `idx_ss_dow` (`day_of_week`),
  CONSTRAINT `fk_ss_resource` FOREIGN KEY (`resource_id`) REFERENCES `slot_resources` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=164 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `subscription_addons` */

DROP TABLE IF EXISTS `subscription_addons`;

CREATE TABLE `subscription_addons` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `addon_type` enum('MODULE','FEATURE','ENTITY_QUOTA') COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `module_id` bigint(20) unsigned DEFAULT NULL,
  `feature_id` bigint(20) unsigned DEFAULT NULL,
  `product_entity_id` bigint(20) unsigned DEFAULT NULL,
  `addon_package_id` bigint(20) unsigned DEFAULT NULL,
  `addon_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `extra_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `original_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `starts_at` datetime NOT NULL,
  `ends_at` datetime DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `access_code` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_subscription_addons_subscription_id` (`subscription_id`),
  KEY `fk_subscription_addons_product_id` (`product_id`),
  KEY `fk_subscription_addons_module_id` (`module_id`),
  KEY `fk_subscription_addons_feature_id` (`feature_id`),
  KEY `fk_subscription_addons_entity_id` (`product_entity_id`),
  KEY `fk_subscription_addons_created_by` (`created_by`),
  CONSTRAINT `fk_subscription_addons_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_subscription_addons_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`),
  CONSTRAINT `fk_subscription_addons_feature_id` FOREIGN KEY (`feature_id`) REFERENCES `features` (`id`),
  CONSTRAINT `fk_subscription_addons_module_id` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`),
  CONSTRAINT `fk_subscription_addons_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `fk_subscription_addons_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `subscription_entitlement_snapshots` */

DROP TABLE IF EXISTS `subscription_entitlement_snapshots`;

CREATE TABLE `subscription_entitlement_snapshots` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `plan_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `module_id` bigint(20) unsigned DEFAULT NULL,
  `feature_id` bigint(20) unsigned DEFAULT NULL,
  `product_entity_id` bigint(20) unsigned DEFAULT NULL,
  `access_type` enum('PRODUCT','MODULE','FEATURE','ENTITY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `access_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `included_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `overage_allowed` tinyint(1) NOT NULL DEFAULT '0',
  `hard_limit_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `source_type` enum('PLAN','ADDON','MANUAL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PLAN',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_subscription_snapshots_tenant_id` (`tenant_id`),
  KEY `fk_subscription_snapshots_plan_id` (`plan_id`),
  KEY `idx_subscription_snapshots_lookup` (`subscription_id`,`access_type`,`access_code`),
  CONSTRAINT `fk_subscription_snapshots_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`),
  CONSTRAINT `fk_subscription_snapshots_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `fk_subscription_snapshots_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=360 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `subscription_status_history` */

DROP TABLE IF EXISTS `subscription_status_history`;

CREATE TABLE `subscription_status_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `old_status` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_subscription_status_history_subscription_id` (`subscription_id`),
  KEY `fk_subscription_status_history_changed_by` (`changed_by`),
  CONSTRAINT `fk_subscription_status_history_changed_by` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_subscription_status_history_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `subscriptions` */

DROP TABLE IF EXISTS `subscriptions`;

CREATE TABLE `subscriptions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `plan_id` bigint(20) unsigned NOT NULL,
  `subscription_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('DRAFT','ACTIVE','CANCELED','EXPIRED','PAUSED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `billing_cycle` enum('MONTHLY','QUARTERLY','YEARLY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `original_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_type` enum('NONE','PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `discount_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `country_code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN',
  `starts_at` datetime NOT NULL,
  `ends_at` datetime DEFAULT NULL,
  `renews_at` datetime DEFAULT NULL,
  `canceled_at` datetime DEFAULT NULL,
  `cancel_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `addons` text COLLATE utf8mb4_unicode_ci,
  `addon_amount` decimal(12,2) DEFAULT '0.00',
  PRIMARY KEY (`id`),
  UNIQUE KEY `subscription_code` (`subscription_code`),
  KEY `fk_subscriptions_plan_id` (`plan_id`),
  KEY `fk_subscriptions_created_by` (`created_by`),
  KEY `idx_subscriptions_tenant_status` (`tenant_id`,`status`),
  CONSTRAINT `fk_subscriptions_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_subscriptions_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`),
  CONSTRAINT `fk_subscriptions_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_billing_profiles` */

DROP TABLE IF EXISTS `tenant_billing_profiles`;

CREATE TABLE `tenant_billing_profiles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `legal_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tax_number` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `billing_email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address_line_1` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address_line_2` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `postal_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_code` char(2) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tenant_billing_profile` (`tenant_id`),
  CONSTRAINT `fk_billing_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_configurations` */

DROP TABLE IF EXISTS `tenant_configurations`;

CREATE TABLE `tenant_configurations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `default_currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `default_country_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '91' COMMENT 'Phone country dialing code like 91, 1, 55',
  `default_timezone` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Asia/Kolkata' COMMENT 'IANA timezone like Asia/Kolkata',
  `default_language_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en',
  `default_locale` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'en-IN' COMMENT 'Locale like en-IN, pt-BR',
  `date_format` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT 'YYYY-MM-DD',
  `time_format` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT '24_HOUR' COMMENT '12_HOUR / 24_HOUR',
  `week_start_day` tinyint(1) NOT NULL DEFAULT '1' COMMENT '0=Sunday, 1=Monday',
  `default_mobile_country_iso2` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT 'IN' COMMENT 'IN, US, BR',
  `default_whatsapp_country_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `default_tax_country_code` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `default_tax_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'GST, VAT, Sales Tax',
  `default_tax_percentage` decimal(10,2) DEFAULT NULL,
  `default_decimal_places` tinyint(2) NOT NULL DEFAULT '2',
  `default_thousand_separator` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT ',',
  `default_decimal_separator` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT '.',
  `booking_slot_interval_minutes` int(11) NOT NULL DEFAULT '15',
  `booking_buffer_before_minutes` int(11) NOT NULL DEFAULT '0',
  `booking_buffer_after_minutes` int(11) NOT NULL DEFAULT '0',
  `allow_guest_booking` tinyint(1) NOT NULL DEFAULT '1',
  `allow_online_payment` tinyint(1) NOT NULL DEFAULT '1',
  `default_payment_mode` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT 'FULL_PAYMENT',
  `default_currency_symbol` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `static_payment_qr_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `created_on` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_on` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tenant_configurations_tenant_id` (`tenant_id`),
  KEY `idx_tenant_configurations_status` (`status`),
  CONSTRAINT `fk_tenant_configurations_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_overage_log` */

DROP TABLE IF EXISTS `tenant_overage_log`;

CREATE TABLE `tenant_overage_log` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` int(10) unsigned NOT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `total_cost` decimal(10,2) NOT NULL,
  `tier_label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action` enum('INCREMENT','DECREMENT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INCREMENT',
  `billing_cycle_start` datetime DEFAULT NULL,
  `billing_cycle_end` datetime DEFAULT NULL,
  `billing_status` enum('PENDING','INVOICED','PAID','WAIVED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `invoice_id` bigint(20) unsigned DEFAULT NULL,
  `settled_at` datetime DEFAULT NULL,
  `remarks` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `overage_bill_id` bigint(20) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ovlog_tenant` (`tenant_id`),
  KEY `idx_ovlog_service` (`service_code`),
  KEY `idx_overage_bill_id` (`overage_bill_id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_payment_method_fees` */

DROP TABLE IF EXISTS `tenant_payment_method_fees`;

CREATE TABLE `tenant_payment_method_fees` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `payment_method` enum('CREDIT_CARD','DEBIT_CARD','CASH','QR','PAYMENT_GATEWAY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `fee_type` enum('PERCENTAGE','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `fee_value` decimal(12,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tenant_payment_method` (`tenant_id`,`payment_method`),
  KEY `idx_tenant_payment_method_status` (`tenant_id`,`payment_method`,`status`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_quota` */

DROP TABLE IF EXISTS `tenant_quota`;

CREATE TABLE `tenant_quota` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `plan_id` bigint(20) unsigned NOT NULL,
  `service_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_limit` int(11) NOT NULL DEFAULT '0',
  `addon_limit` int(11) NOT NULL DEFAULT '0',
  `current_usage` int(11) NOT NULL DEFAULT '0',
  `billing_cycle_start` datetime NOT NULL,
  `billing_cycle_end` datetime NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tenant_service_cycle` (`tenant_id`,`service_code`,`billing_cycle_start`),
  KEY `idx_tq_tenant` (`tenant_id`),
  KEY `fk_tq_plan` (`plan_id`),
  CONSTRAINT `fk_tq_plan` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=114 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_schedule_overrides` */

DROP TABLE IF EXISTS `tenant_schedule_overrides`;

CREATE TABLE `tenant_schedule_overrides` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `override_date` date NOT NULL,
  `override_type` enum('FULL_DAY_CLOSED','HALF_DAY_CLOSED','CUSTOM_HOURS') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FULL_DAY_CLOSED' COMMENT 'FULL_DAY_CLOSED = entire day shut, HALF_DAY_CLOSED = start_time to end_time blocked, CUSTOM_HOURS = override working window for that day',
  `start_time` time DEFAULT NULL COMMENT 'NULL = full day. For HALF_DAY_CLOSED: blocked FROM this time. For CUSTOM_HOURS: open FROM this time.',
  `end_time` time DEFAULT NULL COMMENT 'NULL = full day. For HALF_DAY_CLOSED: blocked UNTIL this time. For CUSTOM_HOURS: open UNTIL this time.',
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `label` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. "Diwali Holiday", "Staff Training", "Emergency Closure"',
  `timezone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tenant_override_date` (`tenant_id`,`override_date`,`override_type`,`start_time`,`end_time`),
  KEY `idx_tso_tenant_id` (`tenant_id`),
  KEY `idx_tso_override_date` (`override_date`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_schedules` */

DROP TABLE IF EXISTS `tenant_schedules`;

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
) ENGINE=InnoDB AUTO_INCREMENT=86 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_user_roles` */

DROP TABLE IF EXISTS `tenant_user_roles`;

CREATE TABLE `tenant_user_roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `tenant_user_id` bigint(20) unsigned NOT NULL,
  `role_id` bigint(20) unsigned NOT NULL,
  `assigned_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tenant_user_role` (`tenant_id`,`tenant_user_id`,`role_id`),
  KEY `fk_tenant_user_roles_tenant_user_id` (`tenant_user_id`),
  KEY `fk_tenant_user_roles_role_id` (`role_id`),
  KEY `fk_tenant_user_roles_assigned_by` (`assigned_by`),
  CONSTRAINT `fk_tenant_user_roles_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_tenant_user_roles_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `fk_tenant_user_roles_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`),
  CONSTRAINT `fk_tenant_user_roles_tenant_user_id` FOREIGN KEY (`tenant_user_id`) REFERENCES `tenant_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenant_users` */

DROP TABLE IF EXISTS `tenant_users`;

CREATE TABLE `tenant_users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `member_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `membership_status` enum('ACTIVE','INVITED','INACTIVE','REMOVED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `is_owner` tinyint(1) NOT NULL DEFAULT '0',
  `joined_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tenant_user` (`tenant_id`,`user_id`),
  KEY `fk_tenant_users_user_id` (`user_id`),
  CONSTRAINT `fk_tenant_users_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`),
  CONSTRAINT `fk_tenant_users_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=76 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `tenants` */

DROP TABLE IF EXISTS `tenants`;

CREATE TABLE `tenants` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `legal_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobile` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `prmoto_id` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta_onboarding` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING',
  `business_type` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT 'SOLO',
  `business_domain` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT 'astrology',
  `country_code` char(2) COLLATE utf8mb4_unicode_ci DEFAULT 'IN',
  `timezone` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'Asia/Kolkata',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'INR',
  `language_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'en',
  `website_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `logo_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_code` (`tenant_code`),
  KEY `fk_tenants_created_by` (`created_by`),
  CONSTRAINT `fk_tenants_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `usage_counters` */

DROP TABLE IF EXISTS `usage_counters`;

CREATE TABLE `usage_counters` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned NOT NULL,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `period_start` date NOT NULL,
  `period_end` date NOT NULL,
  `consumed_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `reversed_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `net_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usage_counters_period` (`tenant_id`,`subscription_id`,`product_entity_id`,`period_start`,`period_end`),
  KEY `fk_usage_counters_subscription_id` (`subscription_id`),
  KEY `fk_usage_counters_product_id` (`product_id`),
  KEY `fk_usage_counters_entity_id` (`product_entity_id`),
  KEY `idx_usage_counters_lookup` (`tenant_id`,`product_entity_id`,`period_start`,`period_end`),
  CONSTRAINT `fk_usage_counters_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`),
  CONSTRAINT `fk_usage_counters_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `fk_usage_counters_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `fk_usage_counters_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `usage_events` */

DROP TABLE IF EXISTS `usage_events`;

CREATE TABLE `usage_events` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `event_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned NOT NULL,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `reference_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `usage_qty` decimal(12,2) NOT NULL DEFAULT '1.00',
  `event_type` enum('CONSUME','REVERSE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CONSUME',
  `usage_at` datetime NOT NULL,
  `period_start` date NOT NULL,
  `period_end` date NOT NULL,
  `metadata_json` json DEFAULT NULL,
  `billing_status` enum('PENDING','BILLED','IGNORED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usage_events_event_id` (`event_id`),
  KEY `fk_usage_events_product_id` (`product_id`),
  KEY `fk_usage_events_entity_id` (`product_entity_id`),
  KEY `fk_usage_events_created_by` (`created_by`),
  KEY `idx_usage_events_tenant_period` (`tenant_id`,`product_entity_id`,`period_start`,`period_end`),
  KEY `idx_usage_events_subscription_period` (`subscription_id`,`product_entity_id`,`period_start`,`period_end`),
  CONSTRAINT `fk_usage_events_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_usage_events_entity_id` FOREIGN KEY (`product_entity_id`) REFERENCES `product_entities` (`id`),
  CONSTRAINT `fk_usage_events_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `fk_usage_events_subscription_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `fk_usage_events_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `usage_threshold_alerts` */

DROP TABLE IF EXISTS `usage_threshold_alerts`;

CREATE TABLE `usage_threshold_alerts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `product_entity_id` bigint(20) unsigned NOT NULL,
  `threshold_percent` decimal(5,2) NOT NULL,
  `last_triggered_at` datetime DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `user_client_mappings` */

DROP TABLE IF EXISTS `user_client_mappings`;

CREATE TABLE `user_client_mappings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `client_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_client_number` (`user_id`,`client_number`),
  KEY `idx_user_client_mappings_user_id` (`user_id`),
  CONSTRAINT `fk_ucm_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `user_sessions` */

DROP TABLE IF EXISTS `user_sessions`;

CREATE TABLE `user_sessions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `session_uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `access_token_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `login_ip` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `expires_at` datetime NOT NULL,
  `last_activity_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_revoked` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_uuid` (`session_uuid`),
  KEY `fk_user_sessions_user_id` (`user_id`),
  CONSTRAINT `fk_user_sessions_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=995 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `users` */

DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT '91',
  `mobile` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','INACTIVE','BLOCKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `email_verified` tinyint(1) NOT NULL DEFAULT '0',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `prmoto_id` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `karmeq_id` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT '70007',
  `prmoto_access_username` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prmoto_access_password` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `karmeq_access_username` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `karmeq_access_password` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `language` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'English',
  `role` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'admin',
  `is_chat_agent` tinyint(1) NOT NULL DEFAULT '0',
  `chat_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'offline',
  `chat_last_seen_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=92 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `visitors` */

DROP TABLE IF EXISTS `visitors`;

CREATE TABLE `visitors` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `widget_id` bigint(20) unsigned NOT NULL,
  `fingerprint` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `page_url` text COLLATE utf8mb4_unicode_ci,
  `first_seen` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_visitors_widget_id` (`widget_id`),
  KEY `idx_visitors_fingerprint` (`fingerprint`),
  CONSTRAINT `fk_visitors_widget_id` FOREIGN KEY (`widget_id`) REFERENCES `widgets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Table structure for table `widgets` */

DROP TABLE IF EXISTS `widgets`;

CREATE TABLE `widgets` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `brand_color` varchar(7) COLLATE utf8mb4_unicode_ci DEFAULT '#6366f1',
  `greeting_msg` text COLLATE utf8mb4_unicode_ci,
  `fallback_msg` text COLLATE utf8mb4_unicode_ci,
  `contact_phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `allowed_domains` json DEFAULT NULL,
  `auto_open_delay` int(11) DEFAULT '0',
  `bot_timeout_secs` int(11) DEFAULT '30',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `fk_widgets_tenant_id` (`tenant_id`),
  CONSTRAINT `fk_widgets_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/* Procedure structure for procedure `clone_catalog_flow` */

/*!50003 DROP PROCEDURE IF EXISTS  `clone_catalog_flow` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `clone_catalog_flow`(
  IN  p_source_flow_id  CHAR(36),
  IN  p_new_name        VARCHAR(255),
  OUT p_out_flow_id     CHAR(36)
)
BEGIN
  DECLARE v_new_flow_id   CHAR(36);
  DECLARE v_new_step_id   CHAR(36);
  DECLARE v_done          INT DEFAULT 0;
  DECLARE v_step_id       CHAR(36);
  DECLARE v_step_order    INT;
  DECLARE v_step_type     VARCHAR(50);
  DECLARE v_step_label    VARCHAR(100);
  DECLARE v_is_optional   TINYINT(1);
  DECLARE v_display_cfg   JSON;
  DECLARE v_capture       JSON;
  DECLARE v_url_params    JSON;
  DECLARE v_show_summary  TINYINT(1);
  DECLARE v_summary_flds  JSON;
  DECLARE v_step_count    INT;

  -- Cursor over steps of source flow
  DECLARE cur_steps CURSOR FOR
    SELECT id, step_order, step_type, step_label, is_optional,
           display_config, capture_fields, url_params_to_next,
           show_summary_card, summary_fields
    FROM catalog_customizer_steps
    WHERE flow_id = p_source_flow_id
    ORDER BY step_order;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  -- ── Clone flow header ──────────────────────────────────────
  SET v_new_flow_id = UUID();

  INSERT INTO catalog_customizer_flows
    (id, config_id, `name`, description, is_default)
  SELECT v_new_flow_id, config_id, p_new_name, description, 0
  FROM catalog_customizer_flows
  WHERE id = p_source_flow_id;

  -- ── Clone each step ───────────────────────────────────────
  OPEN cur_steps;

  step_loop: LOOP
    FETCH cur_steps INTO
      v_step_id, v_step_order, v_step_type, v_step_label, v_is_optional,
      v_display_cfg, v_capture, v_url_params, v_show_summary, v_summary_flds;

    IF v_done = 1 THEN
      LEAVE step_loop;
    END IF;

    SET v_new_step_id = UUID();

    INSERT INTO catalog_customizer_steps (
      id, flow_id, step_order, step_type, step_label, is_optional,
      display_config, capture_fields, url_params_to_next,
      show_summary_card, summary_fields
    ) VALUES (
      v_new_step_id, v_new_flow_id, v_step_order, v_step_type,
      v_step_label, v_is_optional, v_display_cfg, v_capture,
      v_url_params, v_show_summary, v_summary_flds
    );

    -- Clone form fields for this step
    INSERT INTO catalog_customizer_form_fields (
      id, step_id, field_key, field_label, field_type, placeholder,
      is_required, is_visible, field_order, default_value,
      validation_rules, `options`, section_label, section_icon,
      grid_cols, carry_in_url_param
    )
    SELECT
      UUID(), v_new_step_id, field_key, field_label, field_type, placeholder,
      is_required, is_visible, field_order, default_value,
      validation_rules, `options`, section_label, section_icon,
      grid_cols, carry_in_url_param
    FROM catalog_customizer_form_fields
    WHERE step_id = v_step_id;

  END LOOP;

  CLOSE cur_steps;

  -- ── Update total_steps count ───────────────────────────────
  SELECT COUNT(*) INTO v_step_count
  FROM catalog_customizer_steps WHERE flow_id = v_new_flow_id;

  UPDATE catalog_customizer_flows
  SET total_steps = v_step_count
  WHERE id = v_new_flow_id;

  SET p_out_flow_id = v_new_flow_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `create_catalog_customizer_config` */

/*!50003 DROP PROCEDURE IF EXISTS  `create_catalog_customizer_config` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `create_catalog_customizer_config`(
    IN  p_tenant_id             VARCHAR(36),
    IN  p_catalog_id            VARCHAR(36),
    IN  p_name                  VARCHAR(255),
    IN  p_topbar_bg_color       VARCHAR(20),
    IN  p_topbar_text_color     VARCHAR(20),
    IN  p_topbar_show_logo      TINYINT(1),
    IN  p_topbar_show_name      TINYINT(1),
    IN  p_topbar_logo_url       TEXT,
    IN  p_topbar_brand_name     VARCHAR(255),
    IN  p_topbar_font_family    VARCHAR(100),
    IN  p_topbar_font_size      VARCHAR(20),
    IN  p_primary_color         VARCHAR(20),
    IN  p_secondary_color       VARCHAR(20),
    IN  p_background_color      VARCHAR(20),
    IN  p_card_bg_color         VARCHAR(20),
    IN  p_body_font_family      VARCHAR(100),
    IN  p_border_radius         VARCHAR(20),
    IN  p_button_border_radius  VARCHAR(20),
    IN  p_stepper_style         VARCHAR(50),
    IN  p_stepper_active_color  VARCHAR(20),
    IN  p_stepper_done_color    VARCHAR(20),
    IN  p_stepper_inactive_color VARCHAR(20),
    IN  p_show_stepper          TINYINT(1),
    IN  p_pay_button_text       VARCHAR(100),
    IN  p_pay_button_color      VARCHAR(20),
    IN  p_show_order_summary    TINYINT(1),
    IN  p_payment_note          TEXT
)
BEGIN
    INSERT INTO catalog_customizer_configs (
        tenant_id,              catalog_id,             `name`,
        topbar_bg_color,        topbar_text_color,      topbar_show_logo,
        topbar_show_name,       topbar_logo_url,        topbar_brand_name,
        topbar_font_family,     topbar_font_size,
        primary_color,          secondary_color,        background_color,
        card_bg_color,          body_font_family,       border_radius,
        button_border_radius,   stepper_style,
        stepper_active_color,   stepper_done_color,     stepper_inactive_color,
        show_stepper,           pay_button_text,        pay_button_color,
        show_order_summary,     payment_note
    ) VALUES (
        p_tenant_id,            p_catalog_id,           p_name,
        p_topbar_bg_color,      p_topbar_text_color,    p_topbar_show_logo,
        p_topbar_show_name,     p_topbar_logo_url,      p_topbar_brand_name,
        p_topbar_font_family,   p_topbar_font_size,
        p_primary_color,        p_secondary_color,      p_background_color,
        p_card_bg_color,        p_body_font_family,     p_border_radius,
        p_button_border_radius, p_stepper_style,
        p_stepper_active_color, p_stepper_done_color,   p_stepper_inactive_color,
        p_show_stepper,         p_pay_button_text,      p_pay_button_color,
        p_show_order_summary,   p_payment_note
    );

    -- Return the newly inserted row
    SELECT * FROM catalog_customizer_configs
    WHERE id = LAST_INSERT_ID()
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `get_all_country_master` */

/*!50003 DROP PROCEDURE IF EXISTS  `get_all_country_master` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `get_all_country_master`()
BEGIN
	    SELECT 
        id,
        country_name,
        iso_code,
        iso_code_3,
        phone_code,
        currency_code,
        currency_symbol_b64,
        created_at,
        updated_at
    FROM country_master;
END */$$
DELIMITER ;

/* Procedure structure for procedure `get_catalog_analytics_v1` */

/*!50003 DROP PROCEDURE IF EXISTS  `get_catalog_analytics_v1` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `get_catalog_analytics_v1`(
    IN p_tenant_id      BIGINT UNSIGNED,
    IN p_from_date      DATETIME,
    IN p_to_date        DATETIME,
    IN p_catalog_type   VARCHAR(50),
    IN p_service_id     BIGINT UNSIGNED,
    IN p_currency_code  VARCHAR(10),
    IN p_report_type    VARCHAR(50)
)
proc_main: BEGIN

    IF p_tenant_id IS NULL OR p_tenant_id = 0 THEN
        SELECT 'ERROR' AS status,
               'p_tenant_id is mandatory and cannot be NULL or 0' AS message;
        LEAVE proc_main;
    END IF;

    IF p_from_date IS NULL THEN
        SET p_from_date = '1970-01-01 00:00:00';
    END IF;

    IF p_to_date IS NULL THEN
        SET p_to_date = NOW();
    END IF;

    IF p_report_type = 'SUMMARY' THEN

        SELECT
            o.currency_code,
            COUNT(o.id) AS total_orders,
            SUM(o.order_status = 'PENDING') AS orders_pending,
            SUM(o.order_status = 'CONFIRMED') AS orders_confirmed,
            SUM(o.order_status = 'IN_PROGRESS') AS orders_in_progress,
            SUM(o.order_status = 'COMPLETED') AS orders_completed,
            SUM(o.order_status = 'CANCELLED') AS orders_cancelled,
            SUM(o.order_status = 'NO_SHOW') AS orders_no_show,
            SUM(o.payment_status = 'PAID') AS orders_paid,
            SUM(o.payment_status = 'PENDING') AS orders_payment_pending,
            SUM(o.payment_status = 'PARTIAL') AS orders_partially_paid,
            SUM(o.payment_status = 'REFUNDED') AS orders_refunded,
            SUM(o.payment_status = 'FAILED') AS orders_payment_failed,
            ROUND(SUM(o.total_amount), 2) AS gross_revenue,
            ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
            ROUND(SUM(o.total_amount - o.discount_amount - o.offer_discount), 2) AS net_revenue,
            ROUND(SUM(o.amount_paid), 2) AS total_collected,
            ROUND(SUM(o.balance_amount), 2) AS total_outstanding,
            ROUND(SUM(o.advance_amount), 2) AS total_advance_collected,
            ROUND(AVG(o.total_amount), 2) AS avg_order_value,
            ROUND(MAX(o.total_amount), 2) AS max_order_value,
            ROUND(MIN(o.total_amount), 2) AS min_order_value,
            ROUND(CASE WHEN SUM(o.total_amount) > 0 THEN SUM(o.amount_paid) / SUM(o.total_amount) * 100 ELSE 0 END, 2) AS collection_rate_pct,
            ROUND(CASE WHEN COUNT(o.id) > 0 THEN SUM(o.order_status = 'CANCELLED') / COUNT(o.id) * 100 ELSE 0 END, 2) AS cancellation_rate_pct,
            ROUND(CASE WHEN COUNT(o.id) > 0 THEN SUM(o.order_status = 'COMPLETED') / COUNT(o.id) * 100 ELSE 0 END, 2) AS completion_rate_pct,
            COUNT(DISTINCT o.client_mobile) AS unique_clients,
            SUM(o.catalog_type = 'BOOKING') AS bookings_count,
            SUM(o.catalog_type = 'ORDER') AS orders_count,
            SUM(o.catalog_type = 'PURCHASE') AS purchases_count,
            SUM(o.catalog_type = 'VISIT_SCHEDULE') AS visits_count,
            MIN(o.created_at) AS earliest_order,
            MAX(o.created_at) AS latest_order
        FROM catalog_orders o
        WHERE o.tenant_id = p_tenant_id
          AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
          AND (p_service_id IS NULL OR o.service_id = p_service_id)
          AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
          AND o.created_at BETWEEN p_from_date AND p_to_date
        GROUP BY o.currency_code;

    ELSEIF p_report_type = 'DAILY_REVENUE' THEN

        SELECT
            DATE(o.created_at) AS order_date,
            o.currency_code,
            COUNT(o.id) AS total_orders,
            SUM(o.order_status = 'COMPLETED') AS completed_orders,
            SUM(o.order_status = 'CANCELLED') AS cancelled_orders,
            ROUND(SUM(o.total_amount), 2) AS gross_revenue,
            ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
            ROUND(SUM(o.total_amount - o.discount_amount - o.offer_discount), 2) AS net_revenue,
            ROUND(SUM(o.amount_paid), 2) AS collected,
            ROUND(SUM(o.balance_amount), 2) AS outstanding,
            ROUND(AVG(o.total_amount), 2) AS avg_order_value,
            COUNT(DISTINCT o.client_mobile) AS unique_clients,
            ROUND(CASE WHEN SUM(o.total_amount) > 0 THEN SUM(o.amount_paid) / SUM(o.total_amount) * 100 ELSE 0 END, 2) AS collection_rate_pct
        FROM catalog_orders o
        WHERE o.tenant_id = p_tenant_id
          AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
          AND (p_service_id IS NULL OR o.service_id = p_service_id)
          AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
          AND o.created_at BETWEEN p_from_date AND p_to_date
        GROUP BY DATE(o.created_at), o.currency_code
        ORDER BY order_date ASC;

    ELSEIF p_report_type = 'SERVICE_REVENUE' THEN

        SELECT
            x.service_id,
            x.service_name,
            x.service_catalog_type,
            x.currency_code,
            x.total_orders,
            x.completed_orders,
            x.cancelled_orders,
            x.unique_clients,
            x.gross_revenue,
            x.total_discounts,
            x.net_revenue,
            x.collected,
            x.outstanding,
            x.avg_order_value,
            ROUND(x.gross_revenue / NULLIF(t.currency_total_revenue, 0) * 100, 2) AS revenue_share_pct,
            ROUND(CASE WHEN x.gross_revenue > 0 THEN x.collected / x.gross_revenue * 100 ELSE 0 END, 2) AS collection_rate_pct,
            ROUND(CASE WHEN x.total_orders > 0 THEN x.cancelled_orders / x.total_orders * 100 ELSE 0 END, 2) AS cancellation_rate_pct
        FROM (
            SELECT
                o.service_id,
                s.name AS service_name,
                s.catalog_type AS service_catalog_type,
                o.currency_code,
                COUNT(o.id) AS total_orders,
                SUM(o.order_status = 'COMPLETED') AS completed_orders,
                SUM(o.order_status = 'CANCELLED') AS cancelled_orders,
                COUNT(DISTINCT o.client_mobile) AS unique_clients,
                ROUND(SUM(o.total_amount), 2) AS gross_revenue,
                ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
                ROUND(SUM(o.total_amount - o.discount_amount - o.offer_discount), 2) AS net_revenue,
                ROUND(SUM(o.amount_paid), 2) AS collected,
                ROUND(SUM(o.balance_amount), 2) AS outstanding,
                ROUND(AVG(o.total_amount), 2) AS avg_order_value
            FROM catalog_orders o
            LEFT JOIN catalog_services s
              ON s.id = o.service_id AND s.tenant_id = o.tenant_id
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.service_id, s.name, s.catalog_type, o.currency_code
        ) x
        JOIN (
            SELECT
                o.currency_code,
                SUM(o.total_amount) AS currency_total_revenue
            FROM catalog_orders o
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.currency_code
        ) t ON t.currency_code = x.currency_code
        ORDER BY x.gross_revenue DESC;

    ELSEIF p_report_type = 'VARIANT_REVENUE' THEN

        SELECT
            x.variant_id,
            x.variant_name,
            x.duration_minutes,
            x.unit,
            x.service_id,
            x.service_name,
            x.currency_code,
            x.total_orders,
            x.completed_orders,
            x.cancelled_orders,
            x.unique_clients,
            x.gross_revenue,
            x.total_discounts,
            x.net_revenue,
            x.collected,
            x.outstanding,
            x.avg_order_value,
            ROUND(CASE WHEN x.gross_revenue > 0 THEN x.collected / x.gross_revenue * 100 ELSE 0 END, 2) AS collection_rate_pct,
            ROUND(CASE WHEN x.total_orders > 0 THEN x.cancelled_orders / x.total_orders * 100 ELSE 0 END, 2) AS cancellation_rate_pct
        FROM (
            SELECT
                o.variant_id,
                v.name AS variant_name,
                v.duration_minutes,
                v.unit,
                o.service_id,
                s.name AS service_name,
                o.currency_code,
                COUNT(o.id) AS total_orders,
                SUM(o.order_status = 'COMPLETED') AS completed_orders,
                SUM(o.order_status = 'CANCELLED') AS cancelled_orders,
                COUNT(DISTINCT o.client_mobile) AS unique_clients,
                ROUND(SUM(o.total_amount), 2) AS gross_revenue,
                ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
                ROUND(SUM(o.total_amount - o.discount_amount - o.offer_discount), 2) AS net_revenue,
                ROUND(SUM(o.amount_paid), 2) AS collected,
                ROUND(SUM(o.balance_amount), 2) AS outstanding,
                ROUND(AVG(o.total_amount), 2) AS avg_order_value
            FROM catalog_orders o
            LEFT JOIN catalog_variants v
              ON v.id = o.variant_id AND v.tenant_id = o.tenant_id
            LEFT JOIN catalog_services s
              ON s.id = o.service_id AND s.tenant_id = o.tenant_id
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.variant_id, v.name, v.duration_minutes, v.unit, o.service_id, s.name, o.currency_code
        ) x
        ORDER BY x.gross_revenue DESC;

    ELSEIF p_report_type = 'ORDER_STATUS' THEN

        SELECT
            x.order_status,
            x.currency_code,
            x.total_orders,
            x.unique_clients,
            x.gross_revenue,
            x.total_discounts,
            x.net_revenue,
            x.collected,
            x.outstanding,
            x.avg_order_value,
            ROUND(x.total_orders / NULLIF(t.currency_total_orders, 0) * 100, 2) AS order_share_pct,
            ROUND(x.gross_revenue / NULLIF(t.currency_total_revenue, 0) * 100, 2) AS revenue_share_pct
        FROM (
            SELECT
                o.order_status,
                o.currency_code,
                COUNT(o.id) AS total_orders,
                COUNT(DISTINCT o.client_mobile) AS unique_clients,
                ROUND(SUM(o.total_amount), 2) AS gross_revenue,
                ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
                ROUND(SUM(o.total_amount - o.discount_amount - o.offer_discount), 2) AS net_revenue,
                ROUND(SUM(o.amount_paid), 2) AS collected,
                ROUND(SUM(o.balance_amount), 2) AS outstanding,
                ROUND(AVG(o.total_amount), 2) AS avg_order_value
            FROM catalog_orders o
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.order_status, o.currency_code
        ) x
        JOIN (
            SELECT
                o.currency_code,
                COUNT(o.id) AS currency_total_orders,
                SUM(o.total_amount) AS currency_total_revenue
            FROM catalog_orders o
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.currency_code
        ) t ON t.currency_code = x.currency_code
        ORDER BY x.gross_revenue DESC;

    ELSEIF p_report_type = 'PAYMENT_STATUS' THEN

        SELECT
            x.payment_status,
            x.payment_stage,
            x.payment_mode,
            x.currency_code,
            x.total_orders,
            x.gross_revenue,
            x.collected,
            x.outstanding,
            x.advance_collected,
            x.total_discounts,
            x.avg_order_value,
            x.unique_clients,
            ROUND(x.outstanding / NULLIF(x.gross_revenue, 0) * 100, 2) AS outstanding_pct,
            ROUND(x.total_orders / NULLIF(t.currency_total_orders, 0) * 100, 2) AS order_share_pct
        FROM (
            SELECT
                o.payment_status,
                o.payment_stage,
                o.payment_mode,
                o.currency_code,
                COUNT(o.id) AS total_orders,
                ROUND(SUM(o.total_amount), 2) AS gross_revenue,
                ROUND(SUM(o.amount_paid), 2) AS collected,
                ROUND(SUM(o.balance_amount), 2) AS outstanding,
                ROUND(SUM(o.advance_amount), 2) AS advance_collected,
                ROUND(SUM(o.discount_amount + o.offer_discount), 2) AS total_discounts,
                ROUND(AVG(o.total_amount), 2) AS avg_order_value,
                COUNT(DISTINCT o.client_mobile) AS unique_clients
            FROM catalog_orders o
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.payment_status, o.payment_stage, o.payment_mode, o.currency_code
        ) x
        JOIN (
            SELECT
                o.currency_code,
                COUNT(o.id) AS currency_total_orders
            FROM catalog_orders o
            WHERE o.tenant_id = p_tenant_id
              AND (p_catalog_type IS NULL OR o.catalog_type = p_catalog_type)
              AND (p_service_id IS NULL OR o.service_id = p_service_id)
              AND (p_currency_code IS NULL OR o.currency_code = p_currency_code)
              AND o.created_at BETWEEN p_from_date AND p_to_date
            GROUP BY o.currency_code
        ) t ON t.currency_code = x.currency_code
        ORDER BY x.outstanding DESC;

    ELSE
        SELECT 'ERROR' AS status,
               CONCAT('Unknown p_report_type: ', IFNULL(p_report_type, 'NULL'),
               '. Valid: SUMMARY | DAILY_REVENUE | SERVICE_REVENUE | VARIANT_REVENUE | ORDER_STATUS | PAYMENT_STATUS') AS message;
    END IF;

END */$$
DELIMITER ;

/* Procedure structure for procedure `get_catalog_customizer_full` */

/*!50003 DROP PROCEDURE IF EXISTS  `get_catalog_customizer_full` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `get_catalog_customizer_full`(
  IN p_catalog_id CHAR(36),
  IN p_client_id  CHAR(36)
)
BEGIN
  -- MySQL 5.7: build JSON manually using subqueries
  -- Returns a single JSON column `result`

  SELECT JSON_OBJECT(
    'config', (
      SELECT JSON_OBJECT(
        'id',                    c.id,
        'tenant_id',             c.tenant_id,
        'catalog_id',            c.catalog_id,
        'name',                  c.`name`,
        'is_active',             c.is_active,
        'topbar_bg_color',       c.topbar_bg_color,
        'topbar_text_color',     c.topbar_text_color,
        'topbar_show_logo',      c.topbar_show_logo,
        'topbar_show_name',      c.topbar_show_name,
        'topbar_logo_url',       c.topbar_logo_url,
        'topbar_brand_name',     c.topbar_brand_name,
        'topbar_font_family',    c.topbar_font_family,
        'topbar_font_size',      c.topbar_font_size,
        'primary_color',         c.primary_color,
        'secondary_color',       c.secondary_color,
        'background_color',      c.background_color,
        'card_bg_color',         c.card_bg_color,
        'body_font_family',      c.body_font_family,
        'border_radius',         c.border_radius,
        'button_border_radius',  c.button_border_radius,
        'stepper_style',         c.stepper_style,
        'stepper_active_color',  c.stepper_active_color,
        'stepper_done_color',    c.stepper_done_color,
        'stepper_inactive_color',c.stepper_inactive_color,
        'show_stepper',          c.show_stepper,
        'pay_button_text',       c.pay_button_text,
        'pay_button_color',      c.pay_button_color,
        'show_order_summary',    c.show_order_summary,
        'payment_note',          c.payment_note,
        'created_at',            c.created_at,
        'updated_at',            c.updated_at
      )
      FROM catalog_customizer_configs c
      WHERE c.catalog_id = p_catalog_id
        AND c.`tenant_id`  = p_client_id
        AND c.is_active  = 1
      LIMIT 1
    ),
    'flows', (
      SELECT IFNULL(
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id',          f.id,
            'name',        f.`name`,
            'description', f.description,
            'is_default',  f.is_default,
            'total_steps', f.total_steps,
            'steps', (
              SELECT IFNULL(
                JSON_ARRAYAGG(
                  JSON_OBJECT(
                    'id',                 s.id,
                    'step_order',         s.step_order,
                    'step_type',          s.step_type,
                    'step_label',         s.step_label,
                    'is_optional',        s.is_optional,
                    'display_config',     s.display_config,
                    'capture_fields',     s.capture_fields,
                    'url_params_to_next', s.url_params_to_next,
                    'show_summary_card',  s.show_summary_card,
                    'summary_fields',     s.summary_fields,
                    'form_fields', (
                      SELECT IFNULL(
                        JSON_ARRAYAGG(
                          JSON_OBJECT(
                            'id',                 ff.id,
                            'field_key',          ff.field_key,
                            'field_label',        ff.field_label,
                            'field_type',         ff.field_type,
                            'placeholder',        ff.placeholder,
                            'is_required',        ff.is_required,
                            'is_visible',         ff.is_visible,
                            'field_order',        ff.field_order,
                            'default_value',      ff.default_value,
                            'validation_rules',   ff.validation_rules,
                            'options',            ff.`options`,
                            'section_label',      ff.section_label,
                            'section_icon',       ff.section_icon,
                            'grid_cols',          ff.grid_cols,
                            'carry_in_url_param', ff.carry_in_url_param
                          )
                          -- NOTE: MySQL 5.7 JSON_ARRAYAGG does NOT support ORDER BY
                          -- Order by field_order must be handled in application layer
                          -- OR upgrade to MySQL 8.0 which supports ORDER BY in JSON_ARRAYAGG
                        ),
                        JSON_ARRAY()
                      )
                      FROM catalog_customizer_form_fields ff
                      WHERE ff.step_id   = s.id
                        AND ff.is_visible = 1
                    )
                  )
                ),
                JSON_ARRAY()
              )
              FROM catalog_customizer_steps s
              WHERE s.flow_id = f.id
            )
          )
        ),
        JSON_ARRAY()
      )
      FROM catalog_customizer_flows f
      JOIN catalog_customizer_configs c2
        ON f.config_id = c2.id
      WHERE c2.catalog_id = p_catalog_id
        AND c2.`tenant_id`  = p_client_id
        AND c2.is_active  = 1
      ORDER BY f.is_default DESC, f.created_at ASC
    )
  ) AS result;
END */$$
DELIMITER ;

/* Procedure structure for procedure `get_catalog_step_render` */

/*!50003 DROP PROCEDURE IF EXISTS  `get_catalog_step_render` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `get_catalog_step_render`(
  IN p_flow_id    CHAR(36),
  IN p_step_order INT
)
BEGIN
  DECLARE v_step_id         CHAR(36);
  DECLARE v_total_steps     INT;
  DECLARE v_next_step_order INT;
  DECLARE v_prev_step_order INT;

  -- Resolve step id
  SELECT id INTO v_step_id
  FROM catalog_customizer_steps
  WHERE flow_id = p_flow_id AND step_order = p_step_order
  LIMIT 1;

  -- Navigation counts
  SELECT COUNT(*) INTO v_total_steps
  FROM catalog_customizer_steps WHERE flow_id = p_flow_id;

  SELECT MIN(step_order) INTO v_next_step_order
  FROM catalog_customizer_steps
  WHERE flow_id = p_flow_id AND step_order > p_step_order;

  SELECT MAX(step_order) INTO v_prev_step_order
  FROM catalog_customizer_steps
  WHERE flow_id = p_flow_id AND step_order < p_step_order;

  SELECT JSON_OBJECT(
    'step', JSON_OBJECT(
      'id',                 s.id,
      'step_order',         s.step_order,
      'step_type',          s.step_type,
      'step_label',         s.step_label,
      'is_optional',        s.is_optional,
      'display_config',     s.display_config,
      'capture_fields',     s.capture_fields,
      'url_params_to_next', s.url_params_to_next,
      'show_summary_card',  s.show_summary_card,
      'summary_fields',     s.summary_fields
    ),
    'total_steps',     v_total_steps,
    'next_step_order', v_next_step_order,
    'prev_step_order', v_prev_step_order,
    'form_fields', (
      SELECT IFNULL(
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id',                 ff.id,
            'field_key',          ff.field_key,
            'field_label',        ff.field_label,
            'field_type',         ff.field_type,
            'placeholder',        ff.placeholder,
            'is_required',        ff.is_required,
            'field_order',        ff.field_order,
            'default_value',      ff.default_value,
            'validation_rules',   ff.validation_rules,
            'options',            ff.`options`,
            'section_label',      ff.section_label,
            'section_icon',       ff.section_icon,
            'grid_cols',          ff.grid_cols,
            'carry_in_url_param', ff.carry_in_url_param
          )
        ),
        JSON_ARRAY()
      )
      FROM catalog_customizer_form_fields ff
      WHERE ff.step_id   = v_step_id
        AND ff.is_visible = 1
    )
  ) AS result
  FROM catalog_customizer_steps s
  WHERE s.id = v_step_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `reorder_catalog_steps` */

/*!50003 DROP PROCEDURE IF EXISTS  `reorder_catalog_steps` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `reorder_catalog_steps`(
  IN p_flow_id  CHAR(36),
  IN p_step_ids TEXT        -- comma-separated ordered UUIDs
)
BEGIN
  DECLARE v_pos       INT DEFAULT 1;
  DECLARE v_step_id   CHAR(36);
  DECLARE v_remainder TEXT;
  DECLARE v_comma_pos INT;

  SET v_remainder = TRIM(p_step_ids);

  -- Walk the comma-separated list, assign step_order = position
  WHILE CHAR_LENGTH(v_remainder) > 0 DO
    SET v_comma_pos = LOCATE(',', v_remainder);

    IF v_comma_pos = 0 THEN
      SET v_step_id   = TRIM(v_remainder);
      SET v_remainder = '';
    ELSE
      SET v_step_id   = TRIM(SUBSTRING(v_remainder, 1, v_comma_pos - 1));
      SET v_remainder = TRIM(SUBSTRING(v_remainder, v_comma_pos + 1));
    END IF;

    IF CHAR_LENGTH(v_step_id) > 0 THEN
      UPDATE catalog_customizer_steps
      SET step_order = v_pos, updated_at = CURRENT_TIMESTAMP
      WHERE id = v_step_id AND flow_id = p_flow_id;

      SET v_pos = v_pos + 1;
    END IF;
  END WHILE;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addons_add_quota_limit_by_package_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addons_add_quota_limit_by_package_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addons_add_quota_limit_by_package_id`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_package_id INT
)
BEGIN

   declare v_limitGet bigint default 0;
   
   DECLARE v_service_code varchar(200) DEFAULT '';
   
   select `quota_amount` , `service_code` into v_limitGet ,v_service_code  from `quota_addons` 
   where `id` = (select `addon_id` from `quota_addon_pricing` where `id` = p_package_id limit 1) ;

  UPDATE tenant_quota
  SET addon_limit = addon_limit + v_limitGet,
      updated_at = NOW()
  WHERE tenant_id = p_tenant_id
    AND service_code = v_service_code
    AND NOW() BETWEEN billing_cycle_start AND billing_cycle_end;

  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addons_quota_addons_by_service_code` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addons_quota_addons_by_service_code` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addons_quota_addons_by_service_code`(
    IN p_subscription_id BIGINT UNSIGNED,
    in p_service_code varchar(200)
)
BEGIN

    DECLARE v_country_code CHAR(2);

    SELECT country_code
      INTO v_country_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    SELECT
        qa.id AS addon_id,
        qa.addon_code,
        qa.addon_name,
        qa.description,

        qa.service_code,
        qa.quota_amount,

        qa.validity_type,
        qa.validity_days,

        qa.is_stackable,

        qap.id AS pricing_id,

        qap.country_code,
        qap.currency_code,

        qap.original_price,

        qap.discount_type,
        qap.discount_value,
        qap.discount_amount,

        qap.taxable_amount,

        qap.tax_percentage,
        qap.tax_amount,

        qap.total_amount,

        qa.status,
        qa.created_at,
        qa.updated_at

    FROM quota_addons qa

    INNER JOIN quota_addon_pricing qap
        ON qap.addon_id = qa.id
       AND qap.country_code = v_country_code
       AND qap.status = 'ACTIVE'

    WHERE qa.status = 'ACTIVE' and qa.`service_code` = p_service_code

    ORDER BY
        qa.quota_amount;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addons_quota_addons_get_all` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addons_quota_addons_get_all` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addons_quota_addons_get_all`(
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN

    DECLARE v_country_code CHAR(2);

    SELECT country_code
      INTO v_country_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    SELECT
        qa.id AS addon_id,
        qa.addon_code,
        qa.addon_name,
        qa.description,

        qa.service_code,
        qa.quota_amount,

        qa.validity_type,
        qa.validity_days,

        qa.is_stackable,

        qap.id AS pricing_id,

        qap.country_code,
        qap.currency_code,

        qap.original_price,

        qap.discount_type,
        qap.discount_value,
        qap.discount_amount,

        qap.taxable_amount,

        qap.tax_percentage,
        qap.tax_amount,

        qap.total_amount,

        qa.status,
        qa.created_at,
        qa.updated_at

    FROM quota_addons qa

    INNER JOIN quota_addon_pricing qap
        ON qap.addon_id = qa.id
       AND qap.country_code = v_country_code
       AND qap.status = 'ACTIVE'

    WHERE qa.status = 'ACTIVE'

    ORDER BY
        qa.service_code,
        qa.quota_amount;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addons_quota_addon_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addons_quota_addon_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addons_quota_addon_get_by_id`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_pricing_id BIGINT UNSIGNED
)
BEGIN

    DECLARE v_country_code CHAR(2);

    SELECT country_code
      INTO v_country_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    SELECT
        qa.id AS addon_id,
        qa.addon_code,
        qa.addon_name,
        qa.description,

        qa.service_code,
        qa.quota_amount,

        qa.validity_type,
        qa.validity_days,

        qa.is_stackable,

        qap.id AS pricing_id,

        qap.country_code,
        qap.currency_code,

        qap.original_price,

        qap.discount_type,
        qap.discount_value,
        qap.discount_amount,

        qap.taxable_amount,

        qap.tax_percentage,
        qap.tax_amount,

        qap.total_amount,

        qa.status,
        qa.created_at,
        qa.updated_at

    FROM quota_addon_pricing qap

    INNER JOIN quota_addons qa
        ON qa.id = qap.addon_id

    WHERE qap.id = p_pricing_id
      AND qap.country_code = v_country_code
      AND qap.status = 'ACTIVE'
      AND qa.status = 'ACTIVE'

    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addon_get_modules_with_features` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addon_get_modules_with_features` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addon_get_modules_with_features`(
    IN p_country_code CHAR(2)
)
BEGIN

    SELECT
        /* MODULE */

        m.id AS module_id,
        m.product_id,
        m.module_code,
        m.module_name,
        m.description AS module_description,

        mp.country_code,
        mp.currency_code,

        mp.original_price,

        mp.discount_type,
        mp.discount_value,
        mp.discount_amount,

        mp.taxable_amount,

        mp.tax_percentage,
        mp.tax_amount,

        mp.total_amount,

        c.tax_name,

        m.status AS module_status,
        m.created_at AS module_created_at,
        m.updated_at AS module_updated_at,

        /* FEATURE (INFO ONLY) */

        f.id AS feature_id,
        f.feature_code,
        f.feature_name,
        f.description AS feature_description,

        f.status AS feature_status,
        f.created_at AS feature_created_at,
        f.updated_at AS feature_updated_at

    FROM modules m

    INNER JOIN module_pricing mp
        ON mp.module_id = m.id
       AND mp.country_code = p_country_code
       AND mp.status = 'ACTIVE'

    LEFT JOIN features f
        ON f.module_id = m.id

    LEFT JOIN country_tax_config c
        ON c.country_code = p_country_code
       AND c.is_active = 1
    ORDER BY
        m.module_name,
        f.feature_name;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_addon_subscription_get_modules` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_addon_subscription_get_modules` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_addon_subscription_get_modules`(
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN

    DECLARE v_country_code CHAR(2);

    /* Get country code from subscription */
    SELECT country_code
      INTO v_country_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    SELECT
        /* MODULE */
        m.id AS module_id,
        m.product_id,
        m.module_code,
        m.module_name,
        m.description AS module_description,

        mp.country_code,
        mp.currency_code,

        mp.original_price,

        mp.discount_type,
        mp.discount_value,
        mp.discount_amount,

        mp.taxable_amount,

        mp.tax_percentage,
        mp.tax_amount,

        mp.total_amount,

        c.tax_name,

        m.status AS module_status,
        m.created_at AS module_created_at,
        m.updated_at AS module_updated_at,

        /* FEATURE (INFO ONLY) */
        f.id AS feature_id,
        f.feature_code,
        f.feature_name,
        f.description AS feature_description,

        f.status AS feature_status,
        f.created_at AS feature_created_at,
        f.updated_at AS feature_updated_at

    FROM modules m

    INNER JOIN module_pricing mp
        ON mp.module_id = m.id
       AND mp.country_code = v_country_code
       AND mp.status = 'ACTIVE'

    LEFT JOIN features f
        ON f.module_id = m.id

    LEFT JOIN country_tax_config c
        ON c.country_code = v_country_code
       AND c.is_active = 1

    WHERE NOT EXISTS (
        SELECT 1
        FROM subscription_entitlement_snapshots ses
        WHERE ses.subscription_id = p_subscription_id
          AND ses.access_type = 'MODULE'
          AND ses.module_id = m.id
          AND ses.is_enabled = 1
    )

    ORDER BY
        m.module_name,
        f.feature_name;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_admin_assign_role_to_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_admin_assign_role_to_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_admin_assign_role_to_user`(
    IN p_user_id BIGINT UNSIGNED,
    IN p_admin_role_id BIGINT UNSIGNED
)
BEGIN
    INSERT INTO admin_users (
        user_id,
        admin_role_id,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_user_id,
        p_admin_role_id,
        'ACTIVE',
        NOW(),
        NOW()
    )
    ON DUPLICATE KEY UPDATE
        admin_role_id = VALUES(admin_role_id),
        status = 'ACTIVE',
        updated_at = NOW();

    SELECT * FROM admin_users WHERE user_id = p_user_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_admin_create_role` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_admin_create_role` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_admin_create_role`(
    IN p_role_code VARCHAR(50),
    IN p_role_name VARCHAR(100),
    IN p_description VARCHAR(255)
)
BEGIN
    INSERT INTO admin_roles (
        role_code,
        role_name,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_role_code,
        p_role_name,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT * FROM admin_roles WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_admin_write_action_log` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_admin_write_action_log` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_admin_write_action_log`(
    IN p_admin_user_id BIGINT UNSIGNED,
    IN p_action_code VARCHAR(100),
    IN p_entity_type VARCHAR(50),
    IN p_entity_id VARCHAR(100),
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_before_json JSON,
    IN p_after_json JSON,
    IN p_remarks VARCHAR(255)
)
BEGIN
    INSERT INTO admin_action_logs (
        admin_user_id,
        action_code,
        entity_type,
        entity_id,
        tenant_id,
        before_json,
        after_json,
        remarks,
        created_at
    )
    VALUES (
        p_admin_user_id,
        p_action_code,
        p_entity_type,
        p_entity_id,
        p_tenant_id,
        p_before_json,
        p_after_json,
        p_remarks,
        NOW()
    );

    SELECT * FROM admin_action_logs WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_create`(
  IN p_tenant_id BIGINT,
  IN p_full_name VARCHAR(150),
  IN p_email VARCHAR(255),
  IN p_mobile VARCHAR(20),
  IN p_password_hash VARCHAR(255),
  IN p_display_name VARCHAR(150),
  IN p_bio TEXT,
  IN p_experience_years INT,
  IN p_profile_image VARCHAR(255),
  IN p_languages VARCHAR(255),
  IN p_specializations VARCHAR(500),
  IN p_created_by BIGINT
)
BEGIN
  DECLARE v_user_id BIGINT;

  -- Create user with ASTROLOGER role
  INSERT INTO users (tenant_id, full_name, email, mobile, password, role, status, created_by)
  VALUES (p_tenant_id, p_full_name, p_email, p_mobile, p_password_hash, 'ASTROLOGER', 'ACTIVE', p_created_by);

  SET v_user_id = LAST_INSERT_ID();

  -- Create astrologer profile
  INSERT INTO astrologer_profiles (
    user_id, tenant_id, display_name, bio, experience_years,
    profile_image, languages, specializations, created_by
  )
  VALUES (
    v_user_id, p_tenant_id, p_display_name, p_bio, p_experience_years,
    p_profile_image, p_languages, p_specializations, p_created_by
  );

  -- Return full astrologer details
  SELECT
    u.id AS user_id, u.full_name, u.email, u.mobile, u.role, u.status AS user_status,
    ap.id AS profile_id, ap.display_name, ap.bio, ap.experience_years,
    ap.profile_image, ap.languages, ap.specializations,
    ap.avg_rating, ap.total_reviews, ap.total_sessions, ap.status AS profile_status
  FROM users u
  JOIN astrologer_profiles ap ON ap.user_id = u.id
  WHERE u.id = v_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_delete`(IN p_user_id BIGINT)
BEGIN
  -- Soft delete: deactivate profile + user
  UPDATE astrologer_profiles SET status = 'INACTIVE' WHERE user_id = p_user_id;
  UPDATE users SET status = 'INACTIVE' WHERE id = p_user_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_get_by_id`(IN p_user_id BIGINT)
BEGIN
  SELECT
    u.id AS user_id, u.full_name, u.email, u.mobile, u.role,
    ap.id AS profile_id, ap.display_name, ap.bio, ap.experience_years,
    ap.profile_image, ap.languages, ap.specializations,
    ap.avg_rating, ap.total_reviews, ap.total_sessions, ap.status
  FROM astrologer_profiles ap
  JOIN users u ON u.id = ap.user_id
  WHERE ap.user_id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_get_services` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_get_services` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_get_services`(IN p_user_id BIGINT)
BEGIN
  SELECT
    s.id AS service_id, s.service_name, s.description, s.icon,
    sa.status AS assignment_status
  FROM astrology_service_astrologers sa
  JOIN astrology_services s ON s.id = sa.service_id
  WHERE sa.astrologer_user_id = p_user_id
    AND sa.status = 'ACTIVE';
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_list`(
  IN p_tenant_id BIGINT,
  IN p_status VARCHAR(20)
)
BEGIN
  SELECT
    u.id AS user_id, u.full_name, u.email, u.mobile, -- u.role,
    '' as 'role',
    ap.id AS profile_id, ap.display_name, ap.bio, ap.experience_years,
    ap.profile_image, ap.languages, ap.specializations,
    ap.avg_rating, ap.total_reviews, ap.total_sessions, ap.status
  FROM astrologer_profiles ap
  JOIN users u ON u.id = ap.user_id
  WHERE ap.tenant_id = p_tenant_id
    AND (p_status IS NULL OR ap.status = p_status)
  ORDER BY ap.avg_rating DESC, ap.created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_update`(
  IN p_user_id BIGINT,
  IN p_full_name VARCHAR(150),
  IN p_mobile VARCHAR(20),
  IN p_display_name VARCHAR(150),
  IN p_bio TEXT,
  IN p_experience_years INT,
  IN p_profile_image VARCHAR(255),
  IN p_languages VARCHAR(255),
  IN p_specializations VARCHAR(500),
  IN p_status VARCHAR(20)
)
BEGIN
  UPDATE users
  SET full_name = p_full_name, mobile = p_mobile
  WHERE id = p_user_id;

  UPDATE astrologer_profiles
  SET
    display_name = p_display_name,
    bio = p_bio,
    experience_years = p_experience_years,
    profile_image = p_profile_image,
    languages = p_languages,
    specializations = p_specializations,
    status = p_status
  WHERE user_id = p_user_id;

  -- Return updated
  SELECT
    u.id AS user_id, u.full_name, u.email, u.mobile,
    ap.display_name, ap.bio, ap.experience_years,
    ap.profile_image, ap.languages, ap.specializations, ap.status
  FROM users u
  JOIN astrologer_profiles ap ON ap.user_id = u.id
  WHERE u.id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astrologer_update_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astrologer_update_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astrologer_update_status`(
  IN p_user_id BIGINT,
  IN p_status VARCHAR(20)
)
BEGIN
  UPDATE astrologer_profiles SET status = p_status WHERE user_id = p_user_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_booking_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_booking_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_booking_create`(
  IN p_tenant_id BIGINT,
  IN p_service_id BIGINT,
  IN p_duration_id BIGINT,
  IN p_pricing_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_client_user_id BIGINT,
  IN p_client_name VARCHAR(150),
  IN p_client_mobile VARCHAR(20),
  IN p_client_email VARCHAR(255),
  IN p_booking_date DATE,
  IN p_start_time TIME,
  IN p_end_time TIME,
  IN p_amount_paid DECIMAL(12,2),
  IN p_currency_code VARCHAR(10),
  IN p_notes TEXT,
  IN p_created_by BIGINT
)
BEGIN
	DECLARE _prmotoId VARCHAR(200);
  INSERT INTO astrology_bookings (
    tenant_id, service_id, duration_id, pricing_id,
    astrologer_user_id, client_user_id, client_name, client_mobile,
    client_email, booking_date, start_time, end_time,
    amount_paid, currency_code, notes, created_by
  )
  VALUES (
    p_tenant_id, p_service_id, p_duration_id, p_pricing_id,
    p_astrologer_user_id, p_client_user_id, p_client_name, p_client_mobile,
    p_client_email, p_booking_date, p_start_time, p_end_time,
    p_amount_paid, p_currency_code, p_notes, p_created_by
  );
  SELECT prmoto_id INTO _prmotoId  FROM `tenants` WHERE `id` = p_tenant_id LIMIT 1;
  SELECT * , _prmotoId AS 'prmoto_id' FROM astrology_bookings WHERE id = LAST_INSERT_ID() LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_booking_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_booking_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_booking_list`(
  IN p_tenant_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_booking_status VARCHAR(20),
  IN p_booking_date DATE
)
BEGIN
  SELECT
    b.*,
    s.service_name,
    ad.duration_minutes,
    u.full_name AS astrologer_name
  FROM astrology_bookings b
  JOIN astrology_services s ON s.id = b.service_id
  JOIN astrology_durations ad ON ad.id = b.duration_id
  LEFT JOIN users u ON u.id = b.astrologer_user_id
  WHERE b.tenant_id = p_tenant_id
    AND (p_astrologer_user_id IS NULL OR b.astrologer_user_id = p_astrologer_user_id)
    AND (p_booking_status IS NULL OR b.booking_status = p_booking_status)
    AND (p_booking_date IS NULL OR b.booking_date = p_booking_date)
  ORDER BY b.booking_date DESC, b.start_time ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_booking_update_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_booking_update_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_booking_update_status`(
  IN p_id BIGINT,
  IN p_booking_status VARCHAR(20)
)
BEGIN
  UPDATE astrology_bookings SET booking_status = p_booking_status WHERE id = p_id;
  SELECT * FROM astrology_bookings WHERE id = p_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_catalog_get` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_catalog_get` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_catalog_get`(
  IN p_tenant_id BIGINT,
  IN p_astrologer_user_id BIGINT
)
BEGIN
  SELECT
    s.id AS service_id,
    s.service_name,
    s.description,
    s.icon,
    ad.id AS duration_id,
    ad.duration_minutes,
    ap.id AS pricing_id,
    ap.price,
    ap.currency_code,
    ap.astrologer_user_id,
    u.full_name AS astrologer_name
  FROM astrology_services s
  JOIN astrology_durations ad ON ad.service_id = s.id AND ad.status = 'ACTIVE'
  JOIN astrology_pricing ap ON ap.service_id = s.id AND ap.duration_id = ad.id AND ap.status = 'ACTIVE'
  LEFT JOIN users u ON u.id = ap.astrologer_user_id
  WHERE s.tenant_id = p_tenant_id
    AND s.status = 'ACTIVE'
    AND (
      p_astrologer_user_id IS NULL
      OR ap.astrologer_user_id = p_astrologer_user_id
      OR ap.astrologer_user_id IS NULL
    )
  ORDER BY s.id ASC, ad.duration_minutes ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_duration_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_duration_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_duration_create`(
  IN p_service_id BIGINT,
  IN p_duration_minutes INT
)
BEGIN
  INSERT INTO astrology_durations (service_id, duration_minutes)
  VALUES (p_service_id, p_duration_minutes);
  SELECT * FROM astrology_durations WHERE id = LAST_INSERT_ID() LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_duration_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_duration_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_duration_delete`(IN p_id BIGINT)
BEGIN
  DELETE FROM astrology_durations WHERE id = p_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_duration_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_duration_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_duration_list`(IN p_service_id BIGINT)
BEGIN
  SELECT * FROM astrology_durations
  WHERE service_id = p_service_id AND status = 'ACTIVE'
  ORDER BY duration_minutes ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_pricing_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_pricing_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_pricing_list`(
  IN p_service_id BIGINT,
  IN p_astrologer_user_id BIGINT
)
BEGIN
  SELECT ap.*, ad.duration_minutes
  FROM astrology_pricing ap
  JOIN astrology_durations ad ON ad.id = ap.duration_id
  WHERE ap.service_id = p_service_id
    AND ap.status = 'ACTIVE'
    AND (
      p_astrologer_user_id IS NULL
      OR ap.astrologer_user_id = p_astrologer_user_id
      OR ap.astrologer_user_id IS NULL
    )
  ORDER BY ad.duration_minutes ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_pricing_upsert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_pricing_upsert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_pricing_upsert`(
  IN p_service_id BIGINT,
  IN p_duration_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_price DECIMAL(12,2),
  IN p_currency_code VARCHAR(10)
)
BEGIN
  INSERT INTO astrology_pricing (service_id, duration_id, astrologer_user_id, price, currency_code)
  VALUES (p_service_id, p_duration_id, p_astrologer_user_id, p_price, p_currency_code)
  ON DUPLICATE KEY UPDATE
    price = VALUES(price),
    currency_code = VALUES(currency_code),
    status = 'ACTIVE';
  SELECT * FROM astrology_pricing
  WHERE service_id = p_service_id
    AND duration_id = p_duration_id
    AND (
      (p_astrologer_user_id IS NULL AND astrologer_user_id IS NULL)
      OR astrologer_user_id = p_astrologer_user_id
    )
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_astrologer_add` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_astrologer_add` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_astrologer_add`(
  IN p_service_id BIGINT,
  IN p_astrologer_user_id BIGINT
)
BEGIN
  INSERT IGNORE INTO astrology_service_astrologers (service_id, astrologer_user_id)
  VALUES (p_service_id, p_astrologer_user_id);
  SELECT * FROM astrology_service_astrologers
  WHERE service_id = p_service_id AND astrologer_user_id = p_astrologer_user_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_astrologer_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_astrologer_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_astrologer_list`(IN p_service_id BIGINT)
BEGIN
  SELECT sa.*, u.full_name, u.email, u.mobile
  FROM astrology_service_astrologers sa
  JOIN users u ON u.id = sa.astrologer_user_id
  WHERE sa.service_id = p_service_id AND sa.status = 'ACTIVE';
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_astrologer_remove` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_astrologer_remove` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_astrologer_remove`(
  IN p_service_id BIGINT,
  IN p_astrologer_user_id BIGINT
)
BEGIN
  DELETE FROM astrology_service_astrologers
  WHERE service_id = p_service_id AND astrologer_user_id = p_astrologer_user_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_create`(
  IN p_tenant_id BIGINT,
  IN p_service_name VARCHAR(150),
  IN p_description TEXT,
  IN p_icon VARCHAR(255),
  IN p_created_by BIGINT
)
BEGIN
  INSERT INTO astrology_services (tenant_id, service_name, description, icon, created_by)
  VALUES (p_tenant_id, p_service_name, p_description, p_icon, p_created_by);
  SELECT * FROM astrology_services WHERE id = LAST_INSERT_ID() LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_delete`(IN p_id BIGINT)
BEGIN
  DELETE FROM astrology_services WHERE id = p_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_get_by_id`(IN p_id BIGINT)
BEGIN
  SELECT * FROM astrology_services WHERE id = p_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_list`(
  IN p_tenant_id BIGINT,
  IN p_status VARCHAR(20)
)
BEGIN
  SELECT * FROM astrology_services
  WHERE tenant_id = p_tenant_id
    AND (p_status IS NULL OR status = p_status)
  ORDER BY created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_service_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_service_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_service_update`(
  IN p_id BIGINT,
  IN p_service_name VARCHAR(150),
  IN p_description TEXT,
  IN p_icon VARCHAR(255),
  IN p_status VARCHAR(20)
)
BEGIN
  UPDATE astrology_services
  SET service_name = p_service_name,
      description = p_description,
      icon = p_icon,
      status = p_status
  WHERE id = p_id;
  SELECT * FROM astrology_services WHERE id = p_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_slot_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_slot_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_slot_create`(
  IN p_tenant_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_day_of_week TINYINT,
  IN p_start_time TIME,
  IN p_end_time TIME,
  IN p_created_by BIGINT
)
BEGIN
  INSERT INTO astrology_slots (tenant_id, astrologer_user_id, day_of_week, start_time, end_time, created_by)
  VALUES (p_tenant_id, p_astrologer_user_id, p_day_of_week, p_start_time, p_end_time, p_created_by);
  SELECT * FROM astrology_slots WHERE id = LAST_INSERT_ID() LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_slot_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_slot_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_slot_delete`(IN p_id BIGINT)
BEGIN
  UPDATE astrology_slots SET status = 'INACTIVE' WHERE id = p_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_slot_get_available` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_slot_get_available` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_slot_get_available`(
  IN p_tenant_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_booking_date DATE
)
BEGIN
  DECLARE v_day_of_week TINYINT;
  SET v_day_of_week = DAYOFWEEK(p_booking_date) - 1;

  SELECT s.*
  FROM astrology_slots s
  WHERE s.tenant_id = p_tenant_id
    AND s.status = 'ACTIVE'
    AND s.day_of_week = v_day_of_week
    AND (
      p_astrologer_user_id IS NULL
      OR s.astrologer_user_id = p_astrologer_user_id
      OR s.astrologer_user_id IS NULL
    )
    AND NOT EXISTS (
      SELECT 1 FROM astrology_bookings b
      WHERE b.tenant_id = p_tenant_id
        AND b.booking_date = p_booking_date
        AND b.start_time = s.start_time
        AND (
          p_astrologer_user_id IS NULL
          OR b.astrologer_user_id = p_astrologer_user_id
          OR b.astrologer_user_id IS NULL
        )
        AND b.booking_status NOT IN ('CANCELLED')
    )
  ORDER BY s.start_time ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_astro_slot_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_astro_slot_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_astro_slot_list`(
  IN p_tenant_id BIGINT,
  IN p_astrologer_user_id BIGINT,
  IN p_day_of_week TINYINT
)
BEGIN
  SELECT * FROM astrology_slots
  WHERE tenant_id = p_tenant_id
    AND status = 'ACTIVE'
    AND (p_astrologer_user_id IS NULL OR astrologer_user_id = p_astrologer_user_id OR astrologer_user_id IS NULL)
    AND (p_day_of_week IS NULL OR day_of_week = p_day_of_week)
  ORDER BY day_of_week ASC, start_time ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_audit_log_insert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_audit_log_insert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_audit_log_insert`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_user_id BIGINT UNSIGNED,
    IN p_event_name VARCHAR(150),
    IN p_entity_type VARCHAR(100),
    IN p_entity_id VARCHAR(100),
    IN p_payload_json JSON,
    IN p_ip_address VARCHAR(50)
)
BEGIN
    INSERT INTO audit_logs (
        tenant_id,
        user_id,
        event_name,
        entity_type,
        entity_id,
        payload_json,
        ip_address,
        created_at
    )
    VALUES (
        p_tenant_id,
        p_user_id,
        p_event_name,
        p_entity_type,
        p_entity_id,
        p_payload_json,
        p_ip_address,
        NOW()
    );
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_create_session` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_create_session` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_create_session`(
    IN p_session_uuid CHAR(36),
    IN p_user_id BIGINT UNSIGNED,
    IN p_access_token_hash VARCHAR(255),
    IN p_login_ip VARCHAR(50),
    IN p_user_agent TEXT,
    IN p_expires_at DATETIME
)
BEGIN
    INSERT INTO user_sessions (
        session_uuid,
        user_id,
        access_token_hash,
        login_ip,
        user_agent,
        expires_at,
        last_activity_at,
        is_revoked,
        created_at,
        updated_at
    )
    VALUES (
        p_session_uuid,
        p_user_id,
        p_access_token_hash,
        p_login_ip,
        p_user_agent,
        p_expires_at,
        NOW(),
        0,
        NOW(),
        NOW()
    );

    UPDATE users
    SET last_login_at = NOW(),
        updated_at = NOW()
    WHERE id = p_user_id;

    SELECT
        id,
        session_uuid,
        user_id,
        expires_at,
        is_revoked,
        created_at
    FROM user_sessions
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_get_active_session_by_token_hash` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_get_active_session_by_token_hash` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_active_session_by_token_hash`(
    IN p_access_token_hash VARCHAR(255)
)
BEGIN
    SELECT
        us.id,
        us.session_uuid,
        us.user_id,
        us.access_token_hash,
        us.expires_at,
        us.is_revoked,
        u.full_name,
        u.email,
        u.status
    FROM user_sessions us
    INNER JOIN users u ON u.id = us.user_id
    WHERE us.access_token_hash = p_access_token_hash
      AND us.is_revoked = 0
      AND us.expires_at > NOW()
      AND u.status = 'ACTIVE'
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_get_forgot_password_otp_by_user_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_get_forgot_password_otp_by_user_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_forgot_password_otp_by_user_id`(
  IN p_user_id BIGINT
)
BEGIN
  SELECT *
  FROM auth_forgot_password_otps
  WHERE user_id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_get_user_by_email` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_get_user_by_email` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_user_by_email`(
    IN p_email VARCHAR(150),
    IN p_role VARCHAR(150)
)
BEGIN
     DECLARE _marketingId VARCHAR(20);
     
     SELECT `prmoto_id` INTO _marketingId FROM `tenants` 
     WHERE `id` = (SELECT `tenant_id` FROM `tenant_users` WHERE `user_id` = (SELECT `id` FROM `users` WHERE `email` = p_email ));
    
    if(p_role='influencer') then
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
	    WHERE email = p_email and `role` = 'influencer'
	    LIMIT 1;
    
    else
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
    
    end if;
    

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_get_user_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_get_user_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_user_by_id`(
    IN p_user_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        UUID,
        full_name,
        email,
        mobile,
        STATUS,
        email_verified,
        last_login_at,
        created_at,
        `language`
    FROM users
    WHERE id = p_user_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_logout_session` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_logout_session` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_logout_session`(
    IN p_session_uuid CHAR(36)
)
BEGIN
    UPDATE user_sessions
    SET is_revoked = 1,
        updated_at = NOW()
    WHERE session_uuid = p_session_uuid
      AND is_revoked = 0;

    SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_mark_forgot_password_otp_used` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_mark_forgot_password_otp_used` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_mark_forgot_password_otp_used`(
  IN p_user_id BIGINT
)
BEGIN
  UPDATE auth_forgot_password_otps
  SET
    is_used = 1,
    updated_at = CURRENT_TIMESTAMP
  WHERE user_id = p_user_id;

  SELECT *
  FROM auth_forgot_password_otps
  WHERE user_id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_register_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_register_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_register_user`(
    IN p_uuid CHAR(36),
    IN p_full_name VARCHAR(150),
    IN p_email VARCHAR(150),
    IN p_mobile VARCHAR(20),
    IN p_password_hash VARCHAR(255) , IN p_role VARCHAR(200)
)
BEGIN
    DECLARE v_user_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_user_count
    FROM users
    WHERE email = p_email;

    IF v_user_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Email already exists.';
    END IF;

    INSERT INTO users (
        UUID,
        full_name,
        email,
        mobile,
        password_hash,
        STATUS,
        email_verified,
        created_at,
        updated_at,`role`
    )
    VALUES (
        p_uuid,
        p_full_name,
        p_email,
        p_mobile,
        p_password_hash,
        'ACTIVE',
        0,
        NOW(),
        NOW(),p_role
    );

    SELECT
        id,
        UUID,
        full_name,
        email,
        mobile,
        STATUS,
        email_verified,
        created_at , `role`
    FROM users
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_reset_password` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_reset_password` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_reset_password`(
  IN p_user_id BIGINT,
  IN p_password_hash VARCHAR(255)
)
BEGIN
  UPDATE users
  SET
    password_hash = p_password_hash,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_user_id;

  SELECT id, uuid, full_name, email, mobile, status, email_verified, updated_at
  FROM users
  WHERE id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_revoke_all_user_sessions` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_revoke_all_user_sessions` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_revoke_all_user_sessions`(
  IN p_user_id BIGINT
)
BEGIN
  UPDATE user_sessions
  SET
    is_revoked = 1,
    -- logged_out_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
  WHERE user_id = p_user_id
    AND logged_out_at IS NULL;

  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_upsert_forgot_password_otp` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_auth_upsert_forgot_password_otp` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_upsert_forgot_password_otp`(
  IN p_user_id BIGINT,
  IN p_email VARCHAR(255),
  IN p_otp_hash VARCHAR(255),
  IN p_expires_at DATETIME
)
BEGIN
  INSERT INTO auth_forgot_password_otps (
    user_id,
    email,
    otp_hash,
    expires_at,
    is_used
  )
  VALUES (
    p_user_id,
    p_email,
    p_otp_hash,
    p_expires_at,
    0
  )
  ON DUPLICATE KEY UPDATE
    email = VALUES(email),
    otp_hash = VALUES(otp_hash),
    expires_at = VALUES(expires_at),
    is_used = 0,
    updated_at = CURRENT_TIMESTAMP;

  SELECT *
  FROM auth_forgot_password_otps
  WHERE user_id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_add_invoice_item` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_add_invoice_item` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_add_invoice_item`(
    IN p_invoice_id BIGINT UNSIGNED,
    IN p_line_type VARCHAR(20),
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_description VARCHAR(255),
    IN p_quantity DECIMAL(12,2),
    IN p_unit_price DECIMAL(12,4),
    IN p_line_amount DECIMAL(12,2),
    IN p_metadata_json JSON
)
BEGIN
    INSERT INTO invoice_items (
        invoice_id,
        line_type,
        product_entity_id,
        description,
        quantity,
        unit_price,
        line_amount,
        metadata_json,
        created_at
    )
    VALUES (
        p_invoice_id,
        p_line_type,
        p_product_entity_id,
        p_description,
        p_quantity,
        p_unit_price,
        p_line_amount,
        p_metadata_json,
        NOW()
    );

    UPDATE invoices
    SET subtotal_amount = (
            SELECT COALESCE(SUM(line_amount), 0)
            FROM invoice_items
            WHERE invoice_id = p_invoice_id
        ),
        total_amount = (
            SELECT COALESCE(SUM(line_amount), 0)
            FROM invoice_items
            WHERE invoice_id = p_invoice_id
        ) + tax_amount - discount_amount,
        updated_at = NOW()
    WHERE id = p_invoice_id;

    SELECT *
    FROM invoice_items
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_create_invoice` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_create_invoice` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_create_invoice`(
    IN p_invoice_number VARCHAR(100),
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_billing_period_start DATE,
    IN p_billing_period_end DATE,
    IN p_currency_code VARCHAR(10),
    IN p_due_date DATE,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO invoices (
        invoice_number,
        tenant_id,
        subscription_id,
        billing_period_start,
        billing_period_end,
        status,
        currency_code,
        due_date,
        created_by,
        created_at,
        updated_at
    )
    VALUES (
        p_invoice_number,
        p_tenant_id,
        p_subscription_id,
        p_billing_period_start,
        p_billing_period_end,
        'DRAFT',
        p_currency_code,
        p_due_date,
        p_created_by,
        NOW(),
        NOW()
    );

    SELECT *
    FROM invoices
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_finalize_invoice` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_finalize_invoice` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_finalize_invoice`(
    IN p_invoice_id BIGINT UNSIGNED
)
BEGIN
    UPDATE invoices
    SET status = 'FINALIZED',
        finalized_at = NOW(),
        updated_at = NOW()
    WHERE id = p_invoice_id
      AND status = 'DRAFT';

    SELECT *
    FROM invoices
    WHERE id = p_invoice_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_get_invoices_by_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_get_invoices_by_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_get_invoices_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT *
    FROM invoices
    WHERE tenant_id = p_tenant_id
    ORDER BY id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_get_invoice_detail` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_get_invoice_detail` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_get_invoice_detail`(
    IN p_invoice_id BIGINT UNSIGNED
)
BEGIN
    SELECT * FROM invoices WHERE id = p_invoice_id;

    SELECT * FROM invoice_items WHERE invoice_id = p_invoice_id ORDER BY id ASC;

    SELECT * FROM payments WHERE invoice_id = p_invoice_id ORDER BY id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_billing_record_payment` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_billing_record_payment` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_billing_record_payment`(
    IN p_invoice_id BIGINT UNSIGNED,
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_payment_reference VARCHAR(100),
    IN p_amount DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_payment_method VARCHAR(50),
    IN p_paid_at DATETIME,
    IN p_metadata_json JSON,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO payments (
        invoice_id,
        tenant_id,
        payment_reference,
        amount,
        currency_code,
        payment_method,
        payment_status,
        paid_at,
        metadata_json,
        created_by,
        created_at
    )
    VALUES (
        p_invoice_id,
        p_tenant_id,
        p_payment_reference,
        p_amount,
        p_currency_code,
        p_payment_method,
        'SUCCESS',
        p_paid_at,
        p_metadata_json,
        p_created_by,
        NOW()
    );

    UPDATE invoices
    SET status = 'PAID',
        paid_at = p_paid_at,
        updated_at = NOW()
    WHERE id = p_invoice_id;

    SELECT *
    FROM payments
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_bulk_create_tenant_overrides` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_bulk_create_tenant_overrides` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_bulk_create_tenant_overrides`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_calculate_monthly_billing` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_calculate_monthly_billing` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_calculate_monthly_billing`(
  IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
  
  select * from `tenant_overage_log` where `tenant_id` = p_tenant_id and `billing_status` = 'PENDING';
  
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_add_plan_entitlement` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_add_plan_entitlement` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_add_plan_entitlement`(
    IN p_plan_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_included_qty DECIMAL(12,2),
    IN p_overage_allowed TINYINT,
    IN p_hard_limit_enabled TINYINT
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM plan_entitlements
    WHERE plan_id = p_plan_id
      AND product_entity_id = p_product_entity_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Entitlement already exists for this plan entity.';
    END IF;

    INSERT INTO plan_entitlements (
        plan_id,
        product_entity_id,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        created_at,
        updated_at
    )
    VALUES (
        p_plan_id,
        p_product_entity_id,
        p_included_qty,
        p_overage_allowed,
        p_hard_limit_enabled,
        NOW(),
        NOW()
    );

    SELECT *
    FROM plan_entitlements
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_add_pricing_slab` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_add_pricing_slab` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_add_pricing_slab`(
    IN p_plan_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_slab_from INT,
    IN p_slab_to INT,
    IN p_unit_price DECIMAL(12,4),
    IN p_currency_code VARCHAR(10)
)
BEGIN
    INSERT INTO plan_pricing_slabs (
        plan_id,
        product_entity_id,
        slab_from,
        slab_to,
        unit_price,
        currency_code,
        created_at,
        updated_at
    )
    VALUES (
        p_plan_id,
        p_product_entity_id,
        p_slab_from,
        p_slab_to,
        p_unit_price,
        p_currency_code,
        NOW(),
        NOW()
    );

    SELECT *
    FROM plan_pricing_slabs
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_all_offer_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_all_offer_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_all_offer_list`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_attach_feature_to_plan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_attach_feature_to_plan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_attach_feature_to_plan`(
    IN p_plan_id BIGINT UNSIGNED,
    IN p_feature_id BIGINT UNSIGNED,
    IN p_is_enabled TINYINT
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM plan_features
    WHERE plan_id = p_plan_id
      AND feature_id = p_feature_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Feature already attached to this plan.';
    END IF;

    INSERT INTO plan_features (
        plan_id,
        feature_id,
        is_enabled,
        created_at
    )
    VALUES (
        p_plan_id,
        p_feature_id,
        p_is_enabled,
        NOW()
    );

    SELECT *
    FROM plan_features
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_attach_module_to_plan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_attach_module_to_plan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_attach_module_to_plan`(
    IN p_plan_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED,
    IN p_is_enabled TINYINT
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM plan_modules
    WHERE plan_id = p_plan_id
      AND module_id = p_module_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Module already attached to this plan.';
    END IF;

    INSERT INTO plan_modules (
        plan_id,
        module_id,
        is_enabled,
        created_at
    )
    VALUES (
        p_plan_id,
        p_module_id,
        p_is_enabled,
        NOW()
    );

    SELECT *
    FROM plan_modules
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_attach_product_to_plan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_attach_product_to_plan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_attach_product_to_plan`(
    IN p_plan_id BIGINT UNSIGNED,
    IN p_product_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM plan_products
    WHERE plan_id = p_plan_id
      AND product_id = p_product_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Product already attached to this plan.';
    END IF;

    INSERT INTO plan_products (
        plan_id,
        product_id,
        created_at
    )
    VALUES (
        p_plan_id,
        p_product_id,
        NOW()
    );

    SELECT *
    FROM plan_products
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_booked_slot` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_booked_slot` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_booked_slot`(
  IN p_tenant_id  BIGINT
)
BEGIN

	
	select `scheduled_date` , `scheduled_start` , `scheduled_end` from `catalog_orders` where `tenant_id` = p_tenant_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_create_feature` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_create_feature` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_create_feature`(
    IN p_product_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED,
    IN p_feature_code VARCHAR(100),
    IN p_feature_name VARCHAR(150),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM features
    WHERE module_id = p_module_id
      AND feature_code = p_feature_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Feature code already exists for this module.';
    END IF;

    INSERT INTO features (
        product_id,
        module_id,
        feature_code,
        feature_name,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_product_id,
        p_module_id,
        p_feature_code,
        p_feature_name,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM features
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_create_module` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_create_module` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_create_module`(
    IN p_product_id BIGINT UNSIGNED,
    IN p_module_code VARCHAR(100),
    IN p_module_name VARCHAR(150),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM modules
    WHERE product_id = p_product_id
      AND module_code = p_module_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Module code already exists for this product.';
    END IF;

    INSERT INTO modules (
        product_id,
        module_code,
        module_name,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_product_id,
        p_module_code,
        p_module_name,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM modules
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_create_plan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_create_plan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_create_plan`(
    IN p_plan_code VARCHAR(50),
    IN p_plan_name VARCHAR(150),
    IN p_billing_cycle VARCHAR(20),
    IN p_base_price DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM plans
    WHERE plan_code = p_plan_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Plan code already exists.';
    END IF;

    INSERT INTO plans (
        plan_code,
        plan_name,
        billing_cycle,
        base_price,
        currency_code,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_plan_code,
        p_plan_name,
        p_billing_cycle,
        p_base_price,
        p_currency_code,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM plans
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_create_product` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_create_product` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_create_product`(
    IN p_product_code VARCHAR(50),
    IN p_product_name VARCHAR(150),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM products
    WHERE product_code = p_product_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Product code already exists.';
    END IF;

    INSERT INTO products (
        product_code,
        product_name,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_product_code,
        p_product_name,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM products
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_create_product_entity` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_create_product_entity` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_create_product_entity`(
    IN p_product_id BIGINT UNSIGNED,
    IN p_entity_code VARCHAR(50),
    IN p_entity_name VARCHAR(150),
    IN p_billing_type VARCHAR(20),
    IN p_reset_period VARCHAR(20)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM product_entities
    WHERE product_id = p_product_id
      AND entity_code = p_entity_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Entity code already exists for this product.';
    END IF;

    INSERT INTO product_entities (
        product_id,
        entity_code,
        entity_name,
        billing_type,
        reset_period,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_product_id,
        p_entity_code,
        p_entity_name,
        p_billing_type,
        p_reset_period,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM product_entities
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_loyalty_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_loyalty_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_loyalty_update`(
  IN p_tenant_id    BIGINT,
  IN p_service_id   BIGINT,
  IN p_provider_id  BIGINT,
  IN p_client_mobile VARCHAR(20),
  IN p_client_user_id BIGINT,
  IN p_threshold    INT
)
BEGIN
  INSERT INTO catalog_client_loyalty
    (tenant_id, service_id, provider_id, client_mobile, client_user_id, completed_count)
  VALUES
    (p_tenant_id, p_service_id, p_provider_id, p_client_mobile, p_client_user_id, 1)
  ON DUPLICATE KEY UPDATE
    completed_count = completed_count + 1,
    free_earned = FLOOR((completed_count + 1) / p_threshold);

  SELECT * FROM catalog_client_loyalty
  WHERE tenant_id = p_tenant_id
    AND service_id = p_service_id
    AND client_mobile = p_client_mobile
    AND (p_provider_id IS NULL AND provider_id IS NULL OR provider_id = p_provider_id);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_offer_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_offer_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_offer_create`(
  IN p_tenant_id          BIGINT,
  IN p_service_id         BIGINT,
  IN p_offer_type         VARCHAR(50),
  IN p_name               VARCHAR(200),
  IN p_description        TEXT,
  IN p_buy_quantity        INT,
  IN p_get_quantity        INT,
  IN p_loyalty_threshold   INT,
  IN p_first_n_count       INT,
  IN p_discount_type       VARCHAR(20),
  IN p_discount_value      DECIMAL(10,2),
  IN p_min_order_amount    DECIMAL(10,2),
  IN p_max_discount_cap    DECIMAL(10,2),
  IN p_applies_to          VARCHAR(30),
  IN p_variant_id          BIGINT,
  IN p_usage_limit         INT,
  IN p_per_client_limit    INT,
  IN p_valid_from          DATE,
  IN p_valid_until         DATE,
  IN p_created_by          BIGINT
)
BEGIN
  INSERT INTO catalog_offers (
    tenant_id, service_id, offer_type, name, description,
    buy_quantity, get_quantity, loyalty_threshold, first_n_count,
    discount_type, discount_value, min_order_amount, max_discount_cap,
    applies_to, variant_id, usage_limit, per_client_limit,
    valid_from, valid_until, created_by
  ) VALUES (
    p_tenant_id, p_service_id, p_offer_type, p_name, p_description,
    p_buy_quantity, p_get_quantity, p_loyalty_threshold, p_first_n_count,
    p_discount_type, p_discount_value, p_min_order_amount, p_max_discount_cap,
    p_applies_to, p_variant_id, p_usage_limit, p_per_client_limit,
    p_valid_from, p_valid_until, p_created_by
  );
  SELECT * FROM catalog_offers WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_offer_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_offer_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_offer_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT,
  IN p_status     VARCHAR(20)
)
BEGIN
  SELECT * FROM catalog_offers
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND (p_status IS NULL OR STATUS = p_status)
    and (valid_from IS NULL OR valid_from<=CURDATE())
    AND (valid_until IS NULL OR valid_until>=CURDATE())
  ORDER BY created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_offer_update_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_offer_update_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_offer_update_status`(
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

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_create`(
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

    SELECT * , p_extra_purchase_notes as 'p_extra_purchase_notes'
    FROM catalog_orders
    WHERE id = v_order_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_details`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_get_by_id`(
    IN p_order_id BIGINT
)
BEGIN
    SELECT
        co.*
    FROM catalog_orders co
    WHERE co.id = p_order_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_get_by_razorpay` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_get_by_razorpay` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_get_by_razorpay`(IN p_razorpay_order_id VARCHAR(255))
BEGIN
  SELECT * FROM catalog_orders WHERE razorpay_order_id = p_razorpay_order_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_item_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_item_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_item_create`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_list`(
  IN p_tenant_id    BIGINT,
  IN p_service_id   BIGINT,
  IN p_provider_id  BIGINT,
  IN p_order_status VARCHAR(30),
  IN p_from_date    DATE,
  IN p_to_date      DATE,
  IN p_client_mobile VARCHAR(20)
)
BEGIN
  SELECT co.*,
    cs.name AS service_name,
    css.name AS subservice_name,
    cp.name AS provider_name,
    cv.name AS variant_name
  FROM catalog_orders co
  LEFT JOIN catalog_services cs  ON cs.id = co.service_id
  LEFT JOIN catalog_services css ON css.id = co.subservice_id
  LEFT JOIN catalog_providers cp ON cp.id = co.provider_id
  LEFT JOIN catalog_variants  cv ON cv.id = co.variant_id
  WHERE co.tenant_id = p_tenant_id
    AND (p_service_id IS NULL    OR co.service_id   = p_service_id)
    AND (p_provider_id IS NULL   OR co.provider_id  = p_provider_id)
    AND (p_order_status IS NULL  OR co.order_status = p_order_status)
    AND (p_from_date IS NULL     OR co.scheduled_date >= p_from_date)
    AND (p_to_date IS NULL       OR co.scheduled_date <= p_to_date)
    AND (p_client_mobile IS NULL OR co.client_mobile = p_client_mobile)
  ORDER BY co.created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_update_referral` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_update_referral` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_update_referral`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_order_update_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_order_update_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_order_update_status`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_provider_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_provider_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_provider_create`(
  IN p_tenant_id    BIGINT,
  IN p_user_id      BIGINT,
  IN p_external_id  VARCHAR(255),
  IN p_name         VARCHAR(200),
  IN p_description  TEXT,
  IN p_profile_image VARCHAR(255),
  IN p_meta         JSON,
  IN p_created_by   BIGINT
)
BEGIN
  INSERT INTO catalog_providers (
    tenant_id, user_id, external_id, name, description,
    profile_image, meta, created_by
  ) VALUES (
    p_tenant_id, p_user_id, p_external_id, p_name, p_description,
    p_profile_image, p_meta, p_created_by
  );
  SELECT * FROM catalog_providers WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_provider_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_provider_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_provider_list`(
  IN p_tenant_id BIGINT,
  IN p_status    VARCHAR(20)
)
BEGIN
  SELECT * FROM catalog_providers
  WHERE tenant_id = p_tenant_id
    AND (p_status IS NULL OR status = p_status)
  ORDER BY name ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_provider_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_provider_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_provider_update`(
  IN p_id           BIGINT,
  IN p_name         VARCHAR(200),
  IN p_description  TEXT,
  IN p_profile_image VARCHAR(255),
  IN p_meta         JSON,
  IN p_status       VARCHAR(20)
)
BEGIN
  UPDATE catalog_providers
  SET name = p_name, description = p_description,
      profile_image = p_profile_image, meta = p_meta, status = p_status
  WHERE id = p_id;
  SELECT * FROM catalog_providers WHERE id = p_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_public_get` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_public_get` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_public_get`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_create`(
  IN p_tenant_id      BIGINT,
  IN p_parent_id      BIGINT,
  IN p_external_id    VARCHAR(255),
  IN p_name           VARCHAR(200),
  IN p_description    TEXT,
  IN p_icon           VARCHAR(255),
  IN p_catalog_type   VARCHAR(50),
  IN p_mode           VARCHAR(10),
  IN p_sort_order     INT,
  IN p_discount_type  VARCHAR(20),
  IN p_discount_value DECIMAL(10,2),
  IN p_discount_label VARCHAR(100),
  IN p_created_by     BIGINT
)
BEGIN
  INSERT INTO catalog_services (
    tenant_id, parent_id, external_id, name, description,
    icon, catalog_type, mode, sort_order,
    discount_type, discount_value, discount_label, created_by
  ) VALUES (
    p_tenant_id, p_parent_id, p_external_id, p_name, p_description,
    p_icon, p_catalog_type, p_mode, p_sort_order,
    p_discount_type, p_discount_value, p_discount_label, p_created_by
  );
  SELECT * FROM catalog_services WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_delete`(IN p_id BIGINT)
BEGIN
  UPDATE catalog_services SET status = 'INACTIVE' WHERE id = p_id OR parent_id = p_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_get_by_id`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_list`(
  IN p_tenant_id    BIGINT,
  IN p_parent_id    BIGINT,
  IN p_catalog_type VARCHAR(50),
  IN p_status       VARCHAR(20)
)
BEGIN
  SELECT * FROM catalog_services
  WHERE tenant_id = p_tenant_id
    AND (p_parent_id IS NULL AND parent_id IS NULL OR parent_id = p_parent_id)
    AND (p_catalog_type IS NULL OR catalog_type = p_catalog_type)
    AND (p_status IS NULL OR status = p_status)
  ORDER BY sort_order ASC, created_at ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_provider_add` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_provider_add` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_provider_add`(
  IN p_service_id  BIGINT,
  IN p_provider_id BIGINT,
  IN p_sort_order  INT
)
BEGIN
  INSERT INTO catalog_service_providers (service_id, provider_id, sort_order)
  VALUES (p_service_id, p_provider_id, p_sort_order)
  ON DUPLICATE KEY UPDATE status = 'ACTIVE', sort_order = p_sort_order;
  SELECT * FROM catalog_service_providers
  WHERE service_id = p_service_id AND provider_id = p_provider_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_provider_remove` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_provider_remove` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_provider_remove`(
  IN p_service_id  BIGINT,
  IN p_provider_id BIGINT
)
BEGIN
  UPDATE catalog_service_providers SET status = 'INACTIVE'
  WHERE service_id = p_service_id AND provider_id = p_provider_id;
  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_service_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_service_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_service_update`(
  IN p_id             BIGINT,
  IN p_name           VARCHAR(200),
  IN p_description    TEXT,
  IN p_icon           VARCHAR(255),
  IN p_sort_order     INT,
  IN p_discount_type  VARCHAR(20),
  IN p_discount_value DECIMAL(10,2),
  IN p_discount_label VARCHAR(100),
  IN p_status         VARCHAR(20)
)
BEGIN
  UPDATE catalog_services
  SET name = p_name, description = p_description, icon = p_icon,
      sort_order = p_sort_order, discount_type = p_discount_type,
      discount_value = p_discount_value, discount_label = p_discount_label,
      status = p_status
  WHERE id = p_id;
  SELECT * FROM catalog_services WHERE id = p_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_variant_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_variant_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_create`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_variant_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_variant_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_list`(
  IN p_service_id  BIGINT,
  IN p_provider_id BIGINT,
  IN p_status      VARCHAR(20)
)
BEGIN
  SELECT
    cv.*,
    cs.discount_type  AS service_discount_type,
    cs.discount_value AS service_discount_value,
    cs.discount_label AS service_discount_label,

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
    END AS applied_discount_source

  FROM catalog_variants cv
  JOIN catalog_services cs
    ON cs.id = cv.service_id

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
        CASE WHEN co2.applies_to = 'SPECIFIC_VARIANT' AND co2.variant_id = cv.id THEN 1 ELSE 2 END,
        co2.discount_value DESC,
        co2.id DESC
      LIMIT 1
    )

  WHERE cv.service_id = p_service_id
    AND (
      (p_provider_id IS NULL AND cv.provider_id IS NULL)
      OR cv.provider_id = p_provider_id
    )
    AND (p_status IS NULL OR cv.status = p_status)

  ORDER BY cv.sort_order ASC, cv.id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_variant_list_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_variant_list_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_list_by_id`(
  IN p_variant_id  BIGINT
)
BEGIN
SELECT
    cv.*,

    cs.discount_type  AS service_discount_type,
    cs.discount_value AS service_discount_value,
    cs.discount_label AS service_discount_label,

    CASE
        WHEN cv.discount_type = 'PERCENTAGE'
            THEN ROUND(cv.price - (cv.price * cv.discount_value / 100), 2)

        WHEN cv.discount_type = 'FLAT'
            THEN GREATEST(0, cv.price - cv.discount_value)

        ELSE cv.price
    END AS effective_price,

    CASE
        WHEN cv.payment_mode = 'FULL_PAYMENT'
        THEN
            CASE
                WHEN cv.discount_type = 'PERCENTAGE'
                    THEN ROUND(cv.price - (cv.price * cv.discount_value / 100), 2)
                WHEN cv.discount_type = 'FLAT'
                    THEN GREATEST(0, cv.price - cv.discount_value)
                ELSE cv.price
            END

        WHEN cv.payment_mode IN ('ADVANCE_ONLY','ADVANCE_OR_FULL')
        THEN cv.advance_amount

        ELSE cv.price
    END AS minimum_payable_amount

FROM catalog_variants cv
JOIN catalog_services cs
    ON cs.id = cv.service_id
WHERE cv.id = p_variant_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_variant_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_variant_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_variant_update`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_webhook_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_webhook_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_webhook_list`(
  IN p_tenant_id  BIGINT,
  IN p_service_id BIGINT
)
BEGIN
  SELECT * FROM catalog_webhooks
  WHERE tenant_id = p_tenant_id
    AND (p_service_id IS NULL OR service_id = p_service_id OR service_id IS NULL)
    AND is_active = 1
  ORDER BY event_name ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_webhook_upsert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_catalog_webhook_upsert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_catalog_webhook_upsert`(
  IN p_tenant_id   BIGINT,
  IN p_service_id  BIGINT,
  IN p_provider_id BIGINT,
  IN p_event_name  VARCHAR(100),
  IN p_url         VARCHAR(500),
  IN p_secret      VARCHAR(255),
  IN p_created_by  BIGINT
)
BEGIN
  INSERT INTO catalog_webhooks (tenant_id, service_id, provider_id, event_name, url, secret, created_by)
  VALUES (p_tenant_id, p_service_id, p_provider_id, p_event_name, p_url, p_secret, p_created_by)
  ON DUPLICATE KEY UPDATE url = p_url, secret = p_secret, is_active = 1;
  SELECT * FROM catalog_webhooks
  WHERE tenant_id = p_tenant_id
    AND event_name = p_event_name
    AND (p_service_id IS NULL AND service_id IS NULL OR service_id = p_service_id);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_check_tenant_availability_for_date` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_check_tenant_availability_for_date` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_check_tenant_availability_for_date`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_country_tax_config_by_currency` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_country_tax_config_by_currency` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_country_tax_config_by_currency`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_create_blog_category` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_create_blog_category` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_blog_category`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_title VARCHAR(150),
    IN p_slug VARCHAR(180),
    IN p_description VARCHAR(500),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO blog_categories (
        tenant_id, title, slug, description, status,
        created_by, created_at, updated_at
    )
    VALUES (
        p_tenant_id, p_title, p_slug, p_description, 'ACTIVE',
        p_created_by, NOW(), NOW()
    );

    SELECT * FROM blog_categories WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_create_blog_post` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_create_blog_post` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_blog_post`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_category_id BIGINT UNSIGNED,
    IN p_title VARCHAR(255),
    IN p_slug VARCHAR(300),
    IN p_excerpt VARCHAR(1000),
    IN p_content_html LONGTEXT,
    IN p_featured_image_url VARCHAR(500),
    IN p_seo_title VARCHAR(255),
    IN p_seo_description VARCHAR(500),
    IN p_status VARCHAR(20),
    IN p_scheduled_at DATETIME,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO blog_posts (
        tenant_id, category_id, title, slug, excerpt, content_html,
        featured_image_url, seo_title, seo_description, status,
        scheduled_at, created_by, created_at, updated_at
    )
    VALUES (
        p_tenant_id, p_category_id, p_title, p_slug, p_excerpt, p_content_html,
        p_featured_image_url, p_seo_title, p_seo_description, p_status,
        p_scheduled_at, p_created_by, NOW(), NOW()
    );

    SELECT * FROM blog_posts WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_create_resource_with_all_services` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_create_resource_with_all_services` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_resource_with_all_services`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_create_slot_booking` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_create_slot_booking` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_slot_booking`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_order_id    BIGINT UNSIGNED,
  IN p_service_id  BIGINT UNSIGNED,
  IN p_variant_id  BIGINT UNSIGNED,
  IN p_date        DATE,
  IN p_start_time  TIME,
  IN p_created_by  BIGINT UNSIGNED
)
sp_label: BEGIN
  DECLARE v_step VARCHAR(100) DEFAULT 'START';
  DECLARE v_duration INT DEFAULT 0;
  DECLARE v_end_time TIME;
  DECLARE v_day_of_week TINYINT DEFAULT DAYOFWEEK(p_date) - 1;
  DECLARE v_selected_resource_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_booking_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_has_resource INT DEFAULT 0;
  DECLARE v_timezone VARCHAR(50) DEFAULT 'UTC';

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT
      'ERROR' AS result,
      CONCAT('FAILED_AT_', v_step) AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      NULL AS end_time,
      NULL AS duration_minutes;
  END;

  SET v_step = 'TX_START';
  START TRANSACTION;

  SET v_step = 'GET_TIMEZONE';
  SELECT COALESCE(b.`default_timezone`, 'UTC')
    INTO v_timezone
  FROM `tenant_configurations` b
  WHERE b.`tenant_id` = p_tenant_id
  LIMIT 1;

  SET v_step = 'GET_DURATION';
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
      NULL AS end_time,
      NULL AS duration_minutes;
    LEAVE sp_label;
  END IF;

  SET v_step = 'SET_END_TIME';
  SET v_end_time = ADDTIME(p_start_time, SEC_TO_TIME(v_duration * 60));

  SET v_step = 'DROP_TMP_CANDIDATES';
  DROP TEMPORARY TABLE IF EXISTS tmp_candidate_resources;

  SET v_step = 'CREATE_TMP_CANDIDATES';
  CREATE TEMPORARY TABLE tmp_candidate_resources AS
  SELECT DISTINCT
    sr.id AS resource_id
  FROM slot_resources sr
  JOIN slot_resource_services srs
    ON srs.resource_id = sr.id
   AND srs.tenant_id = sr.tenant_id
  JOIN slot_schedules ss
    ON ss.resource_id = sr.id
   AND ss.tenant_id = sr.tenant_id
   AND ss.is_active = 1
  JOIN tenant_schedules ts
    ON ts.tenant_id = sr.tenant_id
   AND ts.is_active = 1
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status = 'ACTIVE'
    AND srs.service_id = p_service_id
    AND (srs.variant_id IS NULL OR srs.variant_id = p_variant_id)
    AND (
      (ss.schedule_type = 'SPECIFIC_DATE' AND ss.specific_date = p_date)
      OR (ss.schedule_type = 'DAY_OF_WEEK' AND ss.day_of_week = v_day_of_week)
      OR (ss.schedule_type = 'ALL_DAYS')
    )
    AND (
      (ts.schedule_type = 'SPECIFIC_DATE' AND ts.specific_date = p_date)
      OR (ts.schedule_type = 'DAY_OF_WEEK' AND ts.day_of_week = v_day_of_week)
      OR (ts.schedule_type = 'ALL_DAYS')
    )
    AND ss.start_time <= p_start_time
    AND ss.end_time >= v_end_time
    AND ts.start_time <= p_start_time
    AND ts.end_time >= v_end_time
    AND NOT EXISTS (
      SELECT 1
      FROM tenant_schedule_overrides tso
      WHERE tso.tenant_id = p_tenant_id
        AND tso.override_date = p_date
        AND (
          tso.override_type = 'FULL_DAY_CLOSED'
          OR (
            tso.start_time IS NOT NULL
            AND tso.end_time IS NOT NULL
            AND tso.start_time < v_end_time
            AND tso.end_time > p_start_time
          )
        )
    )
    AND NOT EXISTS (
      SELECT 1
      FROM slot_overrides so
      WHERE so.tenant_id = p_tenant_id
        AND so.resource_id = sr.id
        AND so.override_date = p_date
        AND (
          (so.start_time IS NULL AND so.end_time IS NULL)
          OR (
            so.start_time IS NOT NULL
            AND so.end_time IS NOT NULL
            AND so.start_time < v_end_time
            AND so.end_time > p_start_time
          )
        )
    )
    AND NOT EXISTS (
      SELECT 1
      FROM slot_bookings sb
      WHERE sb.tenant_id = p_tenant_id
        AND sb.resource_id = sr.id
        AND sb.booking_date = p_date
        AND sb.status <> 'CANCELLED'
        AND sb.start_time < v_end_time
        AND sb.end_time > p_start_time
    );

  SET v_step = 'COUNT_TMP_CANDIDATES';
  SELECT COUNT(*)
    INTO v_has_resource
  FROM tmp_candidate_resources;

  IF v_has_resource = 0 THEN
    DROP TEMPORARY TABLE IF EXISTS tmp_candidate_resources;
    ROLLBACK;
    SELECT
      'NO_RESOURCE_AVAILABLE' AS result,
      'No resource available for selected slot' AS message,
      NULL AS booking_id,
      NULL AS resource_id,
      p_date AS booking_date,
      p_start_time AS start_time,
      v_end_time AS end_time,
      v_duration AS duration_minutes;
    LEAVE sp_label;
  END IF;

  SET v_step = 'SELECT_RESOURCE';
  SELECT resource_id
    INTO v_selected_resource_id
  FROM tmp_candidate_resources
  ORDER BY resource_id ASC
  LIMIT 1;

  SET v_step = 'INSERT_BOOKING';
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
    timezone,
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
    v_timezone,
    'CONFIRMED',
    p_created_by
  );

  SET v_step = 'GET_BOOKING_ID';
  SET v_booking_id = LAST_INSERT_ID();

  SET v_step = 'DROP_TMP_END';
  DROP TEMPORARY TABLE IF EXISTS tmp_candidate_resources;

  SET v_step = 'COMMIT_TX';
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

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_DecrementUsage` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_DecrementUsage` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_DecrementUsage`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100),
  IN p_quantity INT
)
BEGIN
  UPDATE tenant_quota
  SET current_usage = GREATEST(0, current_usage - p_quantity),
      updated_at = NOW()
  WHERE tenant_id = p_tenant_id
    AND service_code = p_service_code
    AND NOW() BETWEEN billing_cycle_start AND billing_cycle_end;

  CALL sp_GetTenantQuotaByService(p_tenant_id, p_service_code);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_delete_blog_category` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_delete_blog_category` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_delete_blog_category`(
    IN p_category_id BIGINT UNSIGNED,
    IN p_deleted_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_categories
    SET status = 'DELETED',
        updated_by = p_deleted_by,
        updated_at = NOW()
    WHERE id = p_category_id;

    SELECT * FROM blog_categories WHERE id = p_category_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_create_publish_record` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_create_publish_record` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_create_publish_record`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_create_thread` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_create_thread` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_create_thread`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_get_pillars_by_business` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_get_pillars_by_business` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_get_pillars_by_business`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_get_thread_by_uuid` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_get_thread_by_uuid` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_get_thread_by_uuid`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_increment_retry_count` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_increment_retry_count` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_increment_retry_count`(
    IN p_thread_uuid CHAR(36)
)
BEGIN
    UPDATE ds_threads
    SET retry_count = retry_count + 1,
        updated_at = NOW()
    WHERE uuid = p_thread_uuid;
    
    SELECT retry_count FROM ds_threads WHERE uuid = p_thread_uuid;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_list_threads_by_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_list_threads_by_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_list_threads_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    SELECT * FROM ds_threads
    WHERE tenant_id = p_tenant_id AND deleted_at IS NULL
    ORDER BY created_at DESC
    LIMIT p_limit OFFSET p_offset;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_save_checkpoint` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_save_checkpoint` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_save_checkpoint`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_save_clarification` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_save_clarification` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_save_clarification`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_save_generated_asset` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_save_generated_asset` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_save_generated_asset`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_update_publish_record_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_update_publish_record_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_update_publish_record_status`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_update_thread_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_update_thread_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_update_thread_status`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_ds_upsert_business_profile` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_ds_upsert_business_profile` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_ds_upsert_business_profile`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_create_override` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_entitlement_create_override` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_entitlement_create_override`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_access_type VARCHAR(20),
    IN p_access_code VARCHAR(100),
    IN p_is_enabled TINYINT,
    IN p_included_qty DECIMAL(12,2),
    IN p_overage_allowed TINYINT,
    IN p_hard_limit_enabled TINYINT,
    IN p_starts_at DATETIME,
    IN p_ends_at DATETIME,
    IN p_reason VARCHAR(255),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO entitlement_overrides (
        tenant_id,
        subscription_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        starts_at,
        ends_at,
        reason,
        status,
        created_by,
        created_at,
        updated_at
    )
    VALUES (
        p_tenant_id,
        p_subscription_id,
        p_access_type,
        p_access_code,
        p_is_enabled,
        p_included_qty,
        p_overage_allowed,
        p_hard_limit_enabled,
        p_starts_at,
        p_ends_at,
        p_reason,
        'ACTIVE',
        p_created_by,
        NOW(),
        NOW()
    );

    SELECT *
    FROM entitlement_overrides
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_get_active_addons` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_entitlement_get_active_addons` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_entitlement_get_active_addons`(
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        subscription_id,
        addon_type,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        addon_name,
        extra_qty,
        amount,
        currency_code,
        STATUS,
        starts_at,
        ends_at , `access_code`
    FROM subscription_addons
    WHERE subscription_id = p_subscription_id
      AND STATUS = 'ACTIVE'
      AND starts_at <= NOW()
      AND (ends_at IS NULL OR ends_at >= NOW())
    ORDER BY id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_get_active_overrides` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_entitlement_get_active_overrides` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_entitlement_get_active_overrides`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        tenant_id,
        subscription_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        starts_at,
        ends_at,
        reason,
        status
    FROM entitlement_overrides
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE'
      AND (subscription_id IS NULL OR subscription_id = p_subscription_id)
      AND starts_at <= NOW()
      AND (ends_at IS NULL OR ends_at >= NOW())
    ORDER BY id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_get_active_subscription_for_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_entitlement_get_active_subscription_for_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_entitlement_get_active_subscription_for_tenant`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT *
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE'
    ORDER BY id DESC
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_get_subscription_snapshot` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_entitlement_get_subscription_snapshot` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_entitlement_get_subscription_snapshot`(
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    FROM subscription_entitlement_snapshots
    WHERE subscription_id = p_subscription_id
    ORDER BY access_type, access_code;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_feature_get_addon_pricing` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_feature_get_addon_pricing` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_feature_get_addon_pricing`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_feature_id BIGINT UNSIGNED
)
BEGIN

    DECLARE v_country_code CHAR(2);
    DECLARE v_currency_code VARCHAR(10);

    /* Get subscription country & currency */
    SELECT
        country_code,
        currency_code
    INTO
        v_country_code,
        v_currency_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    IF v_country_code IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found.';
    END IF;

    /* Feature pricing with tax */
    SELECT
        f.id,
        f.product_id,
        f.module_id,

        f.feature_code,
        f.feature_name,

        f.addon_price AS base_amount,

        v_currency_code AS currency_code,

        c.tax_name,
        COALESCE(c.tax_percentage, 0) AS tax_percentage,

        ROUND(
            (f.addon_price * COALESCE(c.tax_percentage, 0)) / 100,
            2
        ) AS tax_amount,

        ROUND(
            f.addon_price +
            ((f.addon_price * COALESCE(c.tax_percentage, 0)) / 100),
            2
        ) AS total_amount,

        v_country_code AS country_code,

        f.status

    FROM features f

    LEFT JOIN country_tax_config c
        ON c.country_code = v_country_code
       AND c.is_active = 1

    WHERE f.id = p_feature_id
      AND f.status = 'ACTIVE'

    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_generate_monthly_overage_bill` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_generate_monthly_overage_bill` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_generate_monthly_overage_bill`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_bill_month CHAR(7) -- Format: YYYY-MM (Example: 2026-05)
)
BEGIN

    DECLARE v_bill_id BIGINT UNSIGNED;
    DECLARE v_subscription_id BIGINT UNSIGNED;

    DECLARE v_country_code CHAR(2);
    DECLARE v_currency_code VARCHAR(10);

    DECLARE v_subtotal DECIMAL(12,2) DEFAULT 0;
    DECLARE v_tax_percentage DECIMAL(5,2) DEFAULT 0;
    DECLARE v_tax_amount DECIMAL(12,2) DEFAULT 0;
    DECLARE v_total_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE v_bill_number VARCHAR(100);

    DECLARE v_cycle_start DATETIME;
    DECLARE v_cycle_end DATETIME;

    /* Calculate Billing Period */

    SET v_cycle_start = STR_TO_DATE(
        CONCAT(p_bill_month, '-01 00:00:00'),
        '%Y-%m-%d %H:%i:%s'
    );

    SET v_cycle_end = DATE_SUB(
        DATE_ADD(v_cycle_start, INTERVAL 1 MONTH),
        INTERVAL 1 SECOND
    );

    START TRANSACTION;

    /* Get Active Subscription */

    SELECT
        id,
        country_code,
        currency_code
    INTO
        v_subscription_id,
        v_country_code,
        v_currency_code
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE'
    ORDER BY id DESC
    LIMIT 1;

    IF v_subscription_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'No active subscription found.';
    END IF;

    /* Calculate Pending Overage Amount */

    SELECT
        COALESCE(SUM(total_cost), 0)
    INTO
        v_subtotal
    FROM tenant_overage_log
    WHERE tenant_id = p_tenant_id
      AND billing_status = 'PENDING'
      AND created_at BETWEEN v_cycle_start AND v_cycle_end;

    IF v_subtotal <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'No pending overage records found for selected month.';
    END IF;

    /* Get Country Tax */

    SELECT
        COALESCE(tax_percentage, 0)
    INTO
        v_tax_percentage
    FROM country_tax_config
    WHERE country_code = v_country_code
      AND is_active = 1
    LIMIT 1;

    SET v_tax_amount =
        ROUND((v_subtotal * v_tax_percentage) / 100, 2);

    SET v_total_amount =
        ROUND(v_subtotal + v_tax_amount, 2);

    /* Prevent Duplicate Bill */

    IF EXISTS (
        SELECT 1
        FROM overage_bills
        WHERE tenant_id = p_tenant_id
          AND billing_cycle_start = v_cycle_start
          AND billing_cycle_end = v_cycle_end
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Overage bill already generated for this billing cycle.';
    END IF;

    /* Generate Bill Number */

    SET v_bill_number = CONCAT(
        'OVR-',
        REPLACE(p_bill_month, '-', ''),
        '-',
        p_tenant_id,
        '-',
        UNIX_TIMESTAMP()
    );

    /* Create Bill Header */

    INSERT INTO overage_bills
    (
        tenant_id,
        subscription_id,
        bill_number,

        billing_cycle_start,
        billing_cycle_end,

        subtotal_amount,
        discount_amount,

        tax_percentage,
        tax_amount,

        total_amount,

        currency_code,
        country_code,

        status,
        created_at
    )
    VALUES
    (
        p_tenant_id,
        v_subscription_id,
        v_bill_number,

        v_cycle_start,
        v_cycle_end,

        v_subtotal,
        0,

        v_tax_percentage,
        v_tax_amount,

        v_total_amount,

        v_currency_code,
        v_country_code,

        'PAYMENT_PENDING',
        NOW()
    );

    SET v_bill_id = LAST_INSERT_ID();

    /* Create Bill Items */

    INSERT INTO overage_bill_items
    (
        overage_bill_id,
        service_code,
        quantity,
        unit_price,
        amount,
        tier_label
    )
    SELECT
        v_bill_id,
        service_code,
        SUM(quantity),
        unit_price,
        SUM(total_cost),
        MAX(tier_label)
    FROM tenant_overage_log
    WHERE tenant_id = p_tenant_id
      AND billing_status = 'PENDING'
      AND created_at BETWEEN v_cycle_start AND v_cycle_end
    GROUP BY
        service_code,
        unit_price;

    /* Mark Logs As Invoiced */

    UPDATE tenant_overage_log
    SET
        billing_status = 'INVOICED',
        overage_bill_id = v_bill_id
    WHERE tenant_id = p_tenant_id
      AND billing_status = 'PENDING'
      AND created_at BETWEEN v_cycle_start AND v_cycle_end;

    COMMIT;

    /* Return Bill */

    SELECT
        ob.*,
        (
            SELECT COUNT(*)
            FROM overage_bill_items obi
            WHERE obi.overage_bill_id = ob.id
        ) AS total_items
    FROM overage_bills ob
    WHERE ob.id = v_bill_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_GetOverageTiers` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_GetOverageTiers` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_GetOverageTiers`(
  IN p_plan_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100)
)
BEGIN
  SELECT
    tier_from,
    tier_to,
    price_per_unit,
    currency
  FROM pricing_overage_tiers
  WHERE plan_id = p_plan_id
    AND service_code = p_service_code
  ORDER BY tier_from ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_GetTenantQuota` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_GetTenantQuota` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_GetTenantQuota`(IN p_tenant_id BIGINT UNSIGNED)
BEGIN
  SELECT
    tq.id,
    tq.tenant_id,
    tq.plan_id,
    p.plan_code,
    p.plan_name,
    p.billing_cycle,
    p.base_price,
    p.currency_code,
    tq.service_code,
    tq.base_limit,
    tq.addon_limit,
    (tq.base_limit + tq.addon_limit) AS effective_limit,
    tq.current_usage,
    GREATEST(0, tq.current_usage - (tq.base_limit + tq.addon_limit)) AS overage_units,
    tq.billing_cycle_start,
    tq.billing_cycle_end
  FROM tenant_quota tq
  JOIN plans p ON p.id = tq.plan_id
  WHERE tq.tenant_id = p_tenant_id
    AND NOW() BETWEEN tq.billing_cycle_start AND tq.billing_cycle_end
  ORDER BY tq.service_code;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_GetTenantQuotaByService` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_GetTenantQuotaByService` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_GetTenantQuotaByService`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100)
)
BEGIN
  SELECT
    tq.id,
    tq.tenant_id,
    tq.plan_id,
    p.plan_code,
    p.plan_name,
    p.billing_cycle,
    p.base_price,
    p.currency_code,
    tq.service_code,
    tq.base_limit,
    tq.addon_limit,
    (tq.base_limit + tq.addon_limit) AS effective_limit,
    tq.current_usage,
    GREATEST(0, tq.current_usage - (tq.base_limit + tq.addon_limit)) AS overage_units,
    tq.billing_cycle_start,
    tq.billing_cycle_end
  FROM tenant_quota tq
  JOIN plans p ON p.id = tq.plan_id
  WHERE tq.tenant_id = p_tenant_id
    AND tq.service_code = p_service_code
    AND NOW() BETWEEN tq.billing_cycle_start AND tq.billing_cycle_end
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_GetTenantUsageSummary` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_GetTenantUsageSummary` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_GetTenantUsageSummary`(IN p_tenant_id BIGINT UNSIGNED)
BEGIN
  SELECT
    tq.service_code,
    tq.base_limit,
    tq.addon_limit,
    (tq.base_limit + tq.addon_limit) AS effective_limit,
    tq.current_usage,
    GREATEST(0, tq.current_usage - (tq.base_limit + tq.addon_limit)) AS overage_units,
    p.plan_code,
    p.plan_name,
    p.billing_cycle,
    p.currency_code,
    tq.billing_cycle_start,
    tq.billing_cycle_end
  FROM tenant_quota tq
  JOIN plans p ON p.id = tq.plan_id
  WHERE tq.tenant_id = p_tenant_id
    AND NOW() BETWEEN tq.billing_cycle_start AND tq.billing_cycle_end;

  SELECT
    service_code,
    SUM(CASE WHEN action = 'INCREMENT' THEN total_cost ELSE 0 END)
      - SUM(CASE WHEN action = 'DECREMENT' THEN total_cost ELSE 0 END) AS accrued_cost
  FROM tenant_overage_log
  WHERE tenant_id = p_tenant_id
    AND created_at >= (
      SELECT MIN(billing_cycle_start)
      FROM tenant_quota
      WHERE tenant_id = p_tenant_id
        AND NOW() BETWEEN billing_cycle_start AND billing_cycle_end
    )
  GROUP BY service_code;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_available_slots` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_available_slots` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_available_slots`(
  IN p_tenant_id             BIGINT UNSIGNED,
  IN p_service_id            BIGINT UNSIGNED,
  IN p_variant_ids_json      JSON,
  IN p_date                  DATE,
  IN p_slot_interval_minutes INT
)
sp_label: BEGIN
  DECLARE v_total_duration INT DEFAULT 0;
  DECLARE v_dow TINYINT DEFAULT WEEKDAY(p_date);
  DECLARE v_variant_csv TEXT;
  DECLARE v_full_day_closed INT DEFAULT 0;

  SET v_variant_csv = REPLACE(
                        REPLACE(
                          REPLACE(JSON_UNQUOTE(JSON_EXTRACT(p_variant_ids_json, '$')), '[', ''),
                        ']', ''),
                      ' ', '');

  -- ------------------------------------------------------------
  -- 1. Calculate total required duration from selected variants
  -- ------------------------------------------------------------
  SELECT COALESCE(SUM(cv.duration_minutes), 0)
    INTO v_total_duration
  FROM catalog_variants cv
  WHERE cv.tenant_id = p_tenant_id
    AND cv.service_id = p_service_id
    AND cv.status = 'ACTIVE'
    AND FIND_IN_SET(cv.id, v_variant_csv) > 0;

  IF v_total_duration = 0 THEN
    SELECT 'ERROR' AS result_type, 'No valid variants found or total duration is zero.' AS message;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 2. Get all active resources mapped to the SERVICE
  -- IMPORTANT: no variant-level filtering here
  -- ------------------------------------------------------------
  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  CREATE TEMPORARY TABLE tmp_capable_resources AS
  SELECT DISTINCT
    sr.id AS resource_id,
    sr.name AS resource_name,
    sr.color AS resource_color,
    COALESCE(sr.timezone, 'UTC') AS resource_timezone
  FROM slot_resources sr
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status = 'ACTIVE'
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.tenant_id = p_tenant_id
        AND srs.resource_id = sr.id
        AND srs.service_id = p_service_id
    );

  IF NOT EXISTS (SELECT 1 FROM tmp_capable_resources) THEN
    SELECT 'ERROR' AS result_type, 'No capable resources mapped for this service.' AS message;
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 3. Check tenant full-day closure
  -- ------------------------------------------------------------
  SELECT COUNT(*)
    INTO v_full_day_closed
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'FULL_DAY_CLOSED';

  IF v_full_day_closed > 0 THEN
    SELECT 'ERROR' AS result_type, 'Tenant is closed for the full day.' AS message;
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 4. Tenant working windows by priority
  -- SPECIFIC_DATE > DAY_OF_WEEK > ALL_DAYS
  -- ------------------------------------------------------------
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
      OR (ts.schedule_type = 'DAY_OF_WEEK' AND ts.day_of_week = v_dow)
      OR (ts.schedule_type = 'ALL_DAYS')
    );

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
  CREATE TEMPORARY TABLE tmp_tenant_ranked_min AS
  SELECT
    session,
    MIN(priority) AS min_priority
  FROM tmp_tenant_ranked
  GROUP BY session;

  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  CREATE TEMPORARY TABLE tmp_tenant_windows AS
  SELECT
    tr.session,
    tr.start_time,
    tr.end_time
  FROM tmp_tenant_ranked tr
  JOIN tmp_tenant_ranked_min tm
    ON tm.session = tr.session
   AND tm.min_priority = tr.priority;

  IF NOT EXISTS (SELECT 1 FROM tmp_tenant_windows) THEN
    SELECT 'ERROR' AS result_type, 'No tenant working window found for the requested date.' AS message;
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 5. Resource working windows by priority
  -- Exclude full-day absent resources
  -- ------------------------------------------------------------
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
      OR (ss.schedule_type = 'DAY_OF_WEEK' AND ss.day_of_week = v_dow)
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
    session,
    MIN(priority) AS min_priority
  FROM tmp_resource_ranked
  GROUP BY resource_id, session;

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
    SELECT 'ERROR' AS result_type, 'No resource working window found for the requested date.' AS message;
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 6. Intersect tenant windows with each resource window
  -- No session-name join; only actual time overlap
  -- ------------------------------------------------------------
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

  IF NOT EXISTS (SELECT 1 FROM tmp_effective_windows) THEN
    SELECT 'ERROR' AS result_type, 'No overlapping tenant/resource windows found.' AS message;
    DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
    DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
    DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
    LEAVE sp_label;
  END IF;

  -- ------------------------------------------------------------
  -- 7. Busy blocks from bookings, resource overrides,
  -- and tenant half-day closures
  -- ------------------------------------------------------------
  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;
  CREATE TEMPORARY TABLE tmp_busy_blocks AS
  SELECT
    sb.resource_id,
    sb.start_time AS busy_start,
    sb.end_time AS busy_end
  FROM slot_bookings sb
  WHERE sb.tenant_id = p_tenant_id
    AND sb.booking_date = p_date
    AND sb.status NOT IN ('CANCELLED')

  UNION ALL

  SELECT
    so.resource_id,
    so.start_time AS busy_start,
    so.end_time AS busy_end
  FROM slot_overrides so
  WHERE so.tenant_id = p_tenant_id
    AND so.override_date = p_date
    AND so.start_time IS NOT NULL
    AND so.end_time IS NOT NULL

  UNION ALL

  SELECT
    0 AS resource_id,
    tso.start_time AS busy_start,
    tso.end_time AS busy_end
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'HALF_DAY_CLOSED'
    AND tso.start_time IS NOT NULL
    AND tso.end_time IS NOT NULL;

  -- ------------------------------------------------------------
  -- 8. Final response windows
  -- One row per resource per effective session window
  -- ------------------------------------------------------------
  DROP TEMPORARY TABLE IF EXISTS tmp_final_windows;
  CREATE TEMPORARY TABLE tmp_final_windows (
    resource_id BIGINT UNSIGNED,
    resource_name VARCHAR(200),
    resource_color VARCHAR(20),
    resource_timezone VARCHAR(100),
    session VARCHAR(20),
    window_start TIME,
    window_end TIME,
    required_duration_minutes INT,
    busy_blocks JSON
  );

  INSERT INTO tmp_final_windows (
    resource_id,
    resource_name,
    resource_color,
    resource_timezone,
    session,
    window_start,
    window_end,
    required_duration_minutes,
    busy_blocks
  )
  SELECT
    ew.resource_id,
    cr.resource_name,
    cr.resource_color,
    cr.resource_timezone,
    ew.session,
    SEC_TO_TIME(ew.start_sec) AS window_start,
    SEC_TO_TIME(ew.end_sec) AS window_end,
    v_total_duration AS required_duration_minutes,
    JSON_ARRAY()
  FROM tmp_effective_windows ew
  JOIN tmp_capable_resources cr
    ON cr.resource_id = ew.resource_id;

  UPDATE tmp_final_windows fw
  SET fw.busy_blocks = COALESCE((
    SELECT JSON_ARRAYAGG(
      JSON_OBJECT(
        'start', DATE_FORMAT(bb.busy_start, '%H:%i'),
        'end', DATE_FORMAT(bb.busy_end, '%H:%i')
      )
    )
    FROM tmp_busy_blocks bb
    WHERE (bb.resource_id = fw.resource_id OR bb.resource_id = 0)
      AND bb.busy_start < fw.window_end
      AND bb.busy_end > fw.window_start
  ), JSON_ARRAY());

  -- ------------------------------------------------------------
  -- 9. Final output
  -- ------------------------------------------------------------
  SELECT
    resource_id,
    resource_name,
    resource_color,
    resource_timezone,
    session,
    window_start,
    window_end,
    required_duration_minutes,
    busy_blocks
  FROM tmp_final_windows
  ORDER BY resource_id, window_start;

  -- ------------------------------------------------------------
  -- 10. Cleanup
  -- ------------------------------------------------------------
  DROP TEMPORARY TABLE IF EXISTS tmp_capable_resources;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_ranked_min;
  DROP TEMPORARY TABLE IF EXISTS tmp_tenant_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_ranked_min;
  DROP TEMPORARY TABLE IF EXISTS tmp_resource_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_effective_windows;
  DROP TEMPORARY TABLE IF EXISTS tmp_busy_blocks;
  DROP TEMPORARY TABLE IF EXISTS tmp_final_windows;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_available_slots_v2` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_available_slots_v2` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_available_slots_v2`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_id BIGINT UNSIGNED,
  IN p_variant_ids_json JSON,
  IN p_date DATE
)
sp_label: BEGIN
  DECLARE v_total_duration INT DEFAULT 0;
  DECLARE v_dow TINYINT DEFAULT WEEKDAY(p_date);
  DECLARE v_variant_csv TEXT;
  DECLARE v_full_day_closed INT DEFAULT 0;

  SET v_variant_csv = REPLACE(
                        REPLACE(
                          REPLACE(JSON_UNQUOTE(JSON_EXTRACT(p_variant_ids_json, '$')), '[', ''),
                        ']', ''),
                      ' ', '');

  SELECT COALESCE(SUM(cv.duration_minutes), 0)
    INTO v_total_duration
  FROM catalog_variants cv
  WHERE cv.tenant_id = p_tenant_id
    AND cv.service_id = p_service_id
    AND cv.status = 'ACTIVE'
    AND FIND_IN_SET(cv.id, v_variant_csv) > 0;

  IF v_total_duration = 0 THEN
    SELECT 'ERROR' AS result_type, 'No valid variants found or total duration is zero.' AS message;
    LEAVE sp_label;
  END IF;

  SELECT COUNT(*)
    INTO v_full_day_closed
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
    AND tso.override_type = 'FULL_DAY_CLOSED';

  IF v_full_day_closed > 0 THEN
    SELECT 'ERROR' AS result_type, 'Tenant is closed for the full day.' AS message;
    LEAVE sp_label;
  END IF;

  SELECT
    p_tenant_id AS tenant_id,
    p_service_id AS service_id,
    p_date AS booking_date,
    v_total_duration AS required_duration_minutes,
    v_dow AS day_of_week,
    p_variant_ids_json AS selected_variant_ids;

  SELECT
    sr.id AS resource_id,
    sr.name AS resource_name,
    sr.color AS resource_color,
    COALESCE(sr.timezone, 'UTC') AS resource_timezone,
    sr.status
  FROM slot_resources sr
  WHERE sr.tenant_id = p_tenant_id
    AND sr.status = 'ACTIVE'
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.tenant_id = p_tenant_id
        AND srs.resource_id = sr.id
        AND srs.service_id = p_service_id
    )
  ORDER BY sr.id;

  SELECT
    ts.session,
    ts.start_time,
    ts.end_time,
    ts.schedule_type,
    ts.day_of_week,
    ts.specific_date,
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
      OR (ts.schedule_type = 'DAY_OF_WEEK' AND ts.day_of_week = v_dow)
      OR (ts.schedule_type = 'ALL_DAYS')
    )
  ORDER BY session, priority, start_time;

  SELECT
    ss.resource_id,
    ss.session,
    ss.start_time,
    ss.end_time,
    ss.schedule_type,
    ss.day_of_week,
    ss.specific_date,
    CASE ss.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK' THEN 2
      WHEN 'ALL_DAYS' THEN 3
      ELSE 9
    END AS priority
  FROM slot_schedules ss
  WHERE ss.tenant_id = p_tenant_id
    AND ss.is_active = 1
    AND EXISTS (
      SELECT 1
      FROM slot_resources sr
      WHERE sr.id = ss.resource_id
        AND sr.tenant_id = p_tenant_id
        AND sr.status = 'ACTIVE'
    )
    AND EXISTS (
      SELECT 1
      FROM slot_resource_services srs
      WHERE srs.tenant_id = p_tenant_id
        AND srs.resource_id = ss.resource_id
        AND srs.service_id = p_service_id
    )
    AND (
      (ss.schedule_type = 'SPECIFIC_DATE' AND ss.specific_date = p_date)
      OR (ss.schedule_type = 'DAY_OF_WEEK' AND ss.day_of_week = v_dow)
      OR (ss.schedule_type = 'ALL_DAYS')
    )
  ORDER BY resource_id, session, priority, start_time;

  SELECT
    so.resource_id,
    so.override_date,
    so.start_time,
    so.end_time,
    CASE
      WHEN so.start_time IS NULL AND so.end_time IS NULL THEN 'FULL_DAY_OFF'
      ELSE 'PARTIAL_BLOCK'
    END AS override_kind
  FROM slot_overrides so
  WHERE so.tenant_id = p_tenant_id
    AND so.override_date = p_date
  ORDER BY so.resource_id, so.start_time;

  SELECT
    sb.resource_id,
    sb.booking_date,
    sb.start_time,
    sb.end_time,
    sb.status,
    sb.id AS booking_id
  FROM slot_bookings sb
  WHERE sb.tenant_id = p_tenant_id
    AND sb.booking_date = p_date
    AND sb.status NOT IN ('CANCELLED')
  ORDER BY sb.resource_id, sb.start_time;

  SELECT
    tso.override_type,
    tso.override_date,
    tso.start_time,
    tso.end_time
  FROM tenant_schedule_overrides tso
  WHERE tso.tenant_id = p_tenant_id
    AND tso.override_date = p_date
  ORDER BY tso.start_time;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_blog_posts_by_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_blog_posts_by_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_blog_posts_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_status VARCHAR(20),
    IN p_search VARCHAR(255)
)
BEGIN
    SELECT
        bp.*,
        bc.title AS category_title,
        bc.slug AS category_slug
    FROM blog_posts bp
    LEFT JOIN blog_categories bc ON bc.id = bp.category_id
    WHERE bp.tenant_id = p_tenant_id
      AND (
          p_search IS NULL
          OR bp.title LIKE CONCAT('%', p_search, '%')
          OR bp.slug LIKE CONCAT('%', p_search, '%')
      )
    ORDER BY bp.id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_blog_post_by_slug` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_blog_post_by_slug` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_blog_post_by_slug`(
    IN p_slug VARCHAR(300)
)
BEGIN
    SELECT
        bp.*,
        bc.title AS category_title,
        bc.slug AS category_slug
    FROM blog_posts bp
    LEFT JOIN blog_categories bc ON bc.id = bp.category_id
    WHERE bp.slug = p_slug
      AND bp.status = 'PUBLISHED'
      AND bp.deleted_at IS NULL
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_booked_slots_for_date` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_booked_slots_for_date` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_booked_slots_for_date`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_date        DATE,          -- UTC date
  IN p_resource_id BIGINT UNSIGNED,
  IN p_service_id  BIGINT UNSIGNED
)
BEGIN
  SELECT
    sb.id,
    sb.resource_id,
    sr.name              AS resource_name,
    sr.resource_type,
    sr.color             AS resource_color,
    sr.timezone          AS resource_timezone,
    sb.order_id,
    co.order_ref,
    co.client_name,
    co.client_mobile,
    sb.service_id,
    cs.name              AS service_name,
    sb.variant_id,
    cv.name              AS variant_name,
    sb.booking_date,
    -- Return UTC times explicitly labeled
    sb.start_time        AS start_time_utc,
    sb.end_time          AS end_time_utc,
    sb.duration_minutes,
    sb.timezone          AS booking_timezone,
    sb.status,
    co.order_status,
    co.payment_status
  FROM slot_bookings sb
  JOIN slot_resources   sr ON sr.id = sb.resource_id
  JOIN catalog_orders   co ON co.id = sb.order_id
  JOIN catalog_services cs ON cs.id = sb.service_id
  JOIN catalog_variants cv ON cv.id = sb.variant_id
  WHERE sb.tenant_id    = p_tenant_id
    AND sb.booking_date = p_date
    AND sb.status NOT IN ('CANCELLED')
    AND (p_resource_id IS NULL OR sb.resource_id = p_resource_id)
    AND (p_service_id  IS NULL OR sb.service_id  = p_service_id)
  ORDER BY sb.start_time, sr.name;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_booking_communication_config` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_booking_communication_config` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_booking_communication_config`( IN _p_tenant_id BIGINT, IN _purpose varchar(200) )
BEGIN
  
  SELECT `pk_config_id` , `tenant_id` , `channel` , `user_id` , `template_name` , `template_id`
  FROM `booking_communication_config` WHERE `tenant_id` = _p_tenant_id AND `purpose` =  _purpose and `status` = 1;
	
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_calendar_view` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_calendar_view` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_calendar_view`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_date_from   DATE,
  IN p_date_to     DATE,
  IN p_resource_id BIGINT UNSIGNED,
  IN p_service_id  BIGINT UNSIGNED
)
BEGIN
  SELECT
    sb.id              AS booking_id,
    sb.booking_date,
    sb.start_time      AS start_time_utc,
    sb.end_time        AS end_time_utc,
    sb.duration_minutes,
    sb.timezone        AS booking_timezone,
    sb.status          AS booking_status,
    sb.resource_id,
    sr.name            AS resource_name,
    sr.resource_type,
    sr.color           AS resource_color,
    sr.timezone        AS resource_timezone,
    sb.order_id,
    co.order_ref,
    co.client_name,
    co.client_mobile,
    co.order_status,
    co.payment_status,
    sb.service_id,
    cs.name            AS service_name,
    sb.variant_id,
    cv.name            AS variant_name,
    cv.duration_minutes AS variant_duration
  FROM slot_bookings sb
  JOIN slot_resources   sr ON sr.id = sb.resource_id
  JOIN catalog_orders   co ON co.id = sb.order_id
  JOIN catalog_services cs ON cs.id = sb.service_id
  JOIN catalog_variants cv ON cv.id = sb.variant_id
  WHERE sb.tenant_id     = p_tenant_id
    AND sb.booking_date BETWEEN p_date_from AND p_date_to
    AND sb.status NOT IN ('CANCELLED')
    AND (p_resource_id IS NULL OR sb.resource_id = p_resource_id)
    AND (p_service_id  IS NULL OR sb.service_id  = p_service_id)
  ORDER BY sb.booking_date, sb.start_time, sr.name;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_effective_resource_working_windows` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_effective_resource_working_windows` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_effective_resource_working_windows`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_modules_features_plans` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_modules_features_plans` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_modules_features_plans`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_request_review_config` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_request_review_config` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_request_review_config`( IN _p_tenant_id BIGINT )
BEGIN
  
  select `pk_config_id` , `tenant_id` , `channel` , `user_id` , `template_name` , `template_id`
  from `request_review_config` where `tenant_id` = _p_tenant_id and `status` = 1;
	
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_resource_working_windows` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_resource_working_windows` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_resource_working_windows`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_resource_id BIGINT UNSIGNED,
  IN p_date        DATE
)
BEGIN
  DECLARE v_dow TINYINT DEFAULT WEEKDAY(p_date);

  -- Step 1: Collect all matching schedules with priority rank
  DROP TEMPORARY TABLE IF EXISTS tmp_rww_ranked;
  CREATE TEMPORARY TABLE tmp_rww_ranked (
    session      VARCHAR(20),
    start_time   TIME,
    end_time     TIME,
    priority     TINYINT
  );

  INSERT INTO tmp_rww_ranked (session, start_time, end_time, priority)
  SELECT
    s.session,
    s.start_time,
    s.end_time,
    CASE s.schedule_type
      WHEN 'SPECIFIC_DATE' THEN 1
      WHEN 'DAY_OF_WEEK'   THEN 2
      WHEN 'ALL_DAYS'      THEN 3
    END AS priority
  FROM slot_schedules s
  WHERE s.tenant_id   = p_tenant_id
    AND s.resource_id = p_resource_id
    AND s.is_active   = 1
    AND (
      (s.schedule_type = 'SPECIFIC_DATE' AND s.specific_date = p_date)
      OR (s.schedule_type = 'DAY_OF_WEEK'   AND s.day_of_week   = v_dow)
      OR (s.schedule_type = 'ALL_DAYS')
    );

  -- Step 2: Return only the highest-priority row per session
  SELECT
    r.session,
    r.start_time,
    r.end_time,
    CASE
      WHEN EXISTS (
        SELECT 1 FROM slot_overrides so
        WHERE so.tenant_id    = p_tenant_id
          AND so.resource_id  = p_resource_id
          AND so.override_date = p_date
          AND (
            so.start_time IS NULL
            OR (so.start_time <= r.start_time AND so.end_time >= r.end_time)
          )
      ) THEN 1 ELSE 0
    END AS is_fully_blocked
  FROM tmp_rww_ranked r
  WHERE r.priority = (
    SELECT MIN(r2.priority)
    FROM tmp_rww_ranked r2
    WHERE r2.session = r.session
  );

  DROP TEMPORARY TABLE IF EXISTS tmp_rww_ranked;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_get_tenant_overrides` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_get_tenant_overrides` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_get_tenant_overrides`(
  IN p_tenant_id   BIGINT UNSIGNED,
  IN p_date_from   DATE,
  IN p_date_to     DATE,
  IN p_override_type VARCHAR(30)  -- NULL = all types
)
BEGIN
  SELECT
    id,
    tenant_id,
    DATE_FORMAT(override_date, '%Y-%m-%d') as override_date,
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_IncreaseAddonLimit` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_IncreaseAddonLimit` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_IncreaseAddonLimit`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100),
  IN p_extra INT
)
BEGIN
  UPDATE tenant_quota
  SET addon_limit = addon_limit + p_extra,
      updated_at = NOW()
  WHERE tenant_id = p_tenant_id
    AND service_code = p_service_code
    AND NOW() BETWEEN billing_cycle_start AND billing_cycle_end;

  SELECT ROW_COUNT() AS affected_rows;

  CALL sp_GetTenantQuotaByService(p_tenant_id, p_service_code);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_IncrementUsage` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_IncrementUsage` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_IncrementUsage`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100),
  IN p_quantity INT
)
BEGIN
  UPDATE tenant_quota
  SET current_usage = current_usage + p_quantity,
      updated_at = NOW()
  WHERE tenant_id = p_tenant_id
    AND service_code = p_service_code
    AND NOW() BETWEEN billing_cycle_start AND billing_cycle_end;

  CALL sp_GetTenantQuotaByService(p_tenant_id, p_service_code);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_assigned_tenants_by_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_assigned_tenants_by_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_assigned_tenants_by_user`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_commission_summary` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_commission_summary` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_commission_summary`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_create`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_get_by_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_get_by_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_get_by_user`(IN p_user_id BIGINT)
BEGIN
  SELECT i.*, u.full_name, u.email, u.mobile
  FROM influencers i
  JOIN users u ON u.id = i.user_id
  WHERE i.user_id = p_user_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_list`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_influencer_tenant_assign` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_influencer_tenant_assign` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_influencer_tenant_assign`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_InitializeTenantQuota` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_InitializeTenantQuota` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_InitializeTenantQuota`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_plan_code VARCHAR(50)
)
BEGIN
  DECLARE v_plan_id BIGINT UNSIGNED;
  
  DECLARE _billingCycle VARCHAR(200);
  
  DECLARE p_cycle_start DATETIME DEFAULT NOW();
  DECLARE p_cycle_end DATETIME;

  SELECT id , `billing_cycle` INTO v_plan_id , _billingCycle  FROM plans
  WHERE ( plan_code = p_plan_code OR `id` = p_plan_code ) AND STATUS = 'ACTIVE' LIMIT 1;
  
  IF _billingCycle = 'MONTHLY' THEN
      SET p_cycle_end = DATE_SUB( DATE_ADD(p_cycle_start, INTERVAL 1 MONTH), INTERVAL 1 SECOND );
  ELSEIF _billingCycle = 'YEARLY' THEN
      SET p_cycle_end = DATE_SUB(DATE_ADD(p_cycle_start, INTERVAL 1 YEAR),INTERVAL 1 SECOND  );
  END IF;

  IF v_plan_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Invalid or inactive plan_code';
  END IF;

  DELETE FROM tenant_quota
  WHERE tenant_id = p_tenant_id
    AND billing_cycle_start = p_cycle_start
    AND billing_cycle_end = p_cycle_end;

  INSERT INTO tenant_quota (
    tenant_id,  plan_id,
    service_code, base_limit,
    addon_limit, current_usage,
    billing_cycle_start, billing_cycle_end
  )
  SELECT
    p_tenant_id, v_plan_id,
    ppl.service_code, ppl.quota_limit,
    0, 0, p_cycle_start, p_cycle_end
  FROM pricing_plan_limits ppl
  WHERE ppl.plan_id = v_plan_id;
  
  UPDATE tenant_quota SET `current_usage` = 1 WHERE `tenant_id` = p_tenant_id AND `service_code` = 'USERS';
  
  

  SELECT ROW_COUNT() AS inserted_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_invoice_get_addon_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_invoice_get_addon_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_invoice_get_addon_details`(
    IN p_addon_id BIGINT UNSIGNED
)
BEGIN

    SELECT
        sa.id,
        sa.addon_name,
        sa.addon_type,
        sa.extra_qty,

        sa.amount,
        sa.original_amount,

        sa.discount_type,
        sa.discount_value,
        sa.discount_amount,

        sa.taxable_amount,
        sa.tax_percentage,
        sa.tax_amount,

        sa.total_amount,

        sa.currency_code,
        sa.country_code,

        sa.starts_at,
        sa.ends_at,

        sa.access_code,

        s.subscription_code,
        s.tenant_id,

        t.tenant_name AS biller_name,
        t.legal_name  AS biller_legal_name,
        t.email       AS biller_email,
        t.mobile      AS biller_phone,

        t.tenant_name AS client_name,
        t.mobile      AS client_mobile,
        t.email       AS client_email,

        c.tax_name

    FROM subscription_addons sa

    INNER JOIN subscriptions s
        ON s.id = sa.subscription_id

    INNER JOIN tenants t
        ON t.id = s.tenant_id

    LEFT JOIN country_tax_config c
        ON c.country_code = sa.country_code
       AND c.is_active = 1

    WHERE sa.id = p_addon_id

    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_invoice_get_overage_bill_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_invoice_get_overage_bill_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_invoice_get_overage_bill_details`(
    IN p_bill_id BIGINT UNSIGNED
)
BEGIN

    /* Bill Header */

    SELECT
        ob.id,
        ob.bill_number,
        ob.subscription_id,
        ob.tenant_id,

        ob.billing_cycle_start,
        ob.billing_cycle_end,

        ob.subtotal_amount,
        ob.discount_amount,

        ob.tax_percentage,
        ob.tax_amount,

        ob.total_amount,

        ob.currency_code,
        ob.country_code,

        ob.status,

        t.tenant_name AS biller_name,
        t.legal_name AS biller_legal_name,
        t.email AS biller_email,
        t.mobile AS biller_phone,

        t.tenant_name AS client_name,
        t.mobile AS client_mobile,
        t.email AS client_email,

        c.tax_name

    FROM overage_bills ob

    INNER JOIN tenants t
        ON t.id = ob.tenant_id

    LEFT JOIN country_tax_config c
        ON c.country_code = ob.country_code
       AND c.is_active = 1

    WHERE ob.id = p_bill_id;

    /* Bill Items */

    SELECT
        id,
        service_code,
        quantity,
        unit_price,
        amount,
        tier_label
    FROM overage_bill_items
    WHERE overage_bill_id = p_bill_id
    ORDER BY id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_invoice_get_subscription_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_invoice_get_subscription_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_invoice_get_subscription_details`(
    IN p_subscription_id BIGINT UNSIGNED
)
BEGIN

    SELECT
        s.id,
        s.subscription_code,
        s.status,
        s.billing_cycle,

        s.original_amount,
        s.base_amount,
        s.discount_type,
        s.discount_value,
        s.discount_amount,

        s.taxable_amount,
        s.tax_percentage,
        s.tax_amount,

        s.total_amount,

        s.currency_code,
        s.country_code,

        s.starts_at,
        s.ends_at,
        s.renews_at,

        p.plan_name,
        p.description AS plan_description,

        t.id AS tenant_id,

        t.tenant_name AS biller_name,
        t.legal_name AS biller_legal_name,
        t.email AS biller_email,
        t.mobile AS biller_phone,

        t.tenant_name AS client_name,
        t.mobile AS client_mobile,
        t.email AS client_email,

        c.tax_name,
        s.`addons`,
        s.`addon_amount`

    FROM subscriptions s
    INNER JOIN plans p
        ON p.id = s.plan_id

    INNER JOIN tenants t
        ON t.id = s.tenant_id

    LEFT JOIN country_tax_config c
        ON c.country_code = s.country_code
       AND c.is_active = 1

    WHERE s.id = p_subscription_id
    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_invoice_get_tenant_biller_info` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_invoice_get_tenant_biller_info` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_invoice_get_tenant_biller_info`(
  IN p_tenance_id  BIGINT
)
BEGIN
  
     SELECT `tenant_name` as 'name', `email` as email,`mobile` as  phone, '' as address, '' as  gstin, '' as  footer_note
     FROM tenants WHERE id = p_tenance_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_LogOverage` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_LogOverage` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_LogOverage`(
  IN p_tenant_id BIGINT UNSIGNED,
  IN p_service_code VARCHAR(100),
  IN p_quantity INT,
  IN p_unit_price DECIMAL(10,2),
  IN p_total_cost DECIMAL(10,2),
  IN p_tier_label VARCHAR(100),
  IN p_action VARCHAR(20)
)
BEGIN
  INSERT INTO tenant_overage_log
    (tenant_id, service_code, quantity, unit_price, total_cost, tier_label, action)
  VALUES
    (p_tenant_id, p_service_code, p_quantity, p_unit_price, p_total_cost, p_tier_label, p_action);

  SELECT LAST_INSERT_ID() AS log_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_mark_overage_bill_paid` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_mark_overage_bill_paid` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_mark_overage_bill_paid`(
    IN p_bill_id BIGINT UNSIGNED , IN p_payment_status varchar(200)
)
BEGIN

    update `overage_bills` set `status` = p_payment_status where `id` = p_bill_id;
    
    select * from `overage_bills` where `id` = p_bill_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_media_get_all` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_media_get_all` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_media_get_all`(
    IN  p_tenant_id     BIGINT UNSIGNED,
    IN  p_file_type     VARCHAR(20),    -- NULL = all types
    IN  p_limit         INT,            -- rows per page  (default 50)
    IN  p_offset        INT             -- starting row   (default 0)
)
BEGIN
    SET p_limit  = IFNULL(p_limit,  50);
    SET p_offset = IFNULL(p_offset, 0);

    SELECT
        m.id,
        m.tenant_id,
        m.file_name,
        m.original_name,
        m.url,
        m.file_type,
        m.size_bytes,
        m.uploaded_by,
        m.created_at
    FROM media_uploads m
    WHERE m.tenant_id  = p_tenant_id
      AND m.is_deleted = 0
      AND (p_file_type IS NULL OR m.file_type = p_file_type)
    ORDER BY m.created_at DESC
    LIMIT  p_limit
    OFFSET p_offset;

    -- Return total count for pagination
    SELECT COUNT(*) AS total_count
    FROM media_uploads
    WHERE tenant_id  = p_tenant_id
      AND is_deleted = 0
      AND (p_file_type IS NULL OR file_type = p_file_type);
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_media_save_upload` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_media_save_upload` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_media_save_upload`(
    IN  p_tenant_id     BIGINT UNSIGNED,
    IN  p_file_name     VARCHAR(255),
    IN  p_original_name VARCHAR(500),
    IN  p_url           TEXT,
    IN  p_file_type     VARCHAR(20),
    IN  p_size_bytes    BIGINT UNSIGNED,
    IN  p_uploaded_by   BIGINT UNSIGNED
)
BEGIN
    DECLARE v_id BIGINT UNSIGNED;

    INSERT INTO media_uploads (
        tenant_id,
        file_name,
        original_name,
        url,
        file_type,
        size_bytes,
        uploaded_by
    ) VALUES (
        p_tenant_id,
        p_file_name,
        p_original_name,
        p_url,
        p_file_type,
        p_size_bytes,
        p_uploaded_by
    );

    SET v_id = LAST_INSERT_ID();

    -- Return inserted record
    SELECT
        id,
        tenant_id,
        file_name,
        original_name,
        url,
        file_type,
        size_bytes,
        uploaded_by,
        created_at
    FROM media_uploads
    WHERE id = v_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_module_get_addon_pricing` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_module_get_addon_pricing` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_module_get_addon_pricing`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED
)
BEGIN

    DECLARE v_country_code CHAR(2);
    DECLARE v_currency_code VARCHAR(10);

    /* Get subscription country & currency */
    SELECT
        country_code,
        currency_code
    INTO
        v_country_code,
        v_currency_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    IF v_country_code IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found.';
    END IF;

    /* Module pricing with tax */
    SELECT
        m.id,
        m.product_id,
        m.module_code,
        m.module_name,

        m.addon_price AS base_amount,

        v_currency_code AS currency_code,

        c.tax_name,
        COALESCE(c.tax_percentage, 0) AS tax_percentage,

        ROUND(
            (m.addon_price * COALESCE(c.tax_percentage, 0)) / 100,
            2
        ) AS tax_amount,

        ROUND(
            m.addon_price +
            ((m.addon_price * COALESCE(c.tax_percentage, 0)) / 100),
            2
        ) AS total_amount,

        v_country_code AS country_code,

        m.status

    FROM modules m

    LEFT JOIN country_tax_config c
        ON c.country_code = v_country_code
       AND c.is_active = 1

    WHERE m.id = p_module_id
      AND m.status = 'ACTIVE'

    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_module_get_addon_pricing_v2` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_module_get_addon_pricing_v2` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_module_get_addon_pricing_v2`(
    IN p_module_id BIGINT UNSIGNED,
    IN v_country_code varchar(200)
)
BEGIN
    DECLARE v_currency_code VARCHAR(10);

    /* Get subscription country & currency */
    SELECT  currency_code
    INTO  v_currency_code
    FROM `country_tax_config`
    WHERE `country_code` = v_country_code LIMIT 1;

    /* Module pricing with tax */
    SELECT
        m.id,
        m.product_id,
        m.module_code,
        m.module_name,

        m.addon_price AS base_amount,

        v_currency_code AS currency_code,

        c.tax_name,
        COALESCE(c.tax_percentage, 0) AS tax_percentage,

        ROUND(
            (m.addon_price * COALESCE(c.tax_percentage, 0)) / 100,
            2
        ) AS tax_amount,

        ROUND(
            m.addon_price +
            ((m.addon_price * COALESCE(c.tax_percentage, 0)) / 100),
            2
        ) AS total_amount,

        v_country_code AS country_code,

        m.status

    FROM modules m

    LEFT JOIN country_tax_config c
        ON c.country_code = v_country_code
       AND c.is_active = 1

    WHERE m.id = p_module_id
      AND m.status = 'ACTIVE'

    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_notification_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_notification_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_notification_create`(
  IN p_type VARCHAR(100),
  IN p_title VARCHAR(255),
  IN p_message TEXT,
  IN p_icon VARCHAR(100),
  IN p_action_url VARCHAR(500),
  IN p_metadata JSON,
  IN p_audience ENUM('USER','GLOBAL'),
  IN p_target_user_id BIGINT,
  IN p_created_by BIGINT
)
BEGIN
  INSERT INTO notifications (
    type,
    title,
    message,
    icon,
    action_url,
    metadata,
    audience,
    target_user_id,
    created_by
  )
  VALUES (
    p_type,
    p_title,
    p_message,
    p_icon,
    p_action_url,
    p_metadata,
    p_audience,
    p_target_user_id,
    p_created_by
  );

  SELECT * FROM notifications WHERE id = LAST_INSERT_ID() LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_notification_get_for_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_notification_get_for_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_notification_get_for_user`(
  IN p_user_id BIGINT,
  IN p_limit INT,
  IN p_offset INT
)
BEGIN
  SELECT
    n.id,
    n.type,
    n.title,
    n.message,
    n.icon,
    n.action_url,
    n.metadata,
    n.audience,
    n.target_user_id,
    n.created_at,
    CASE WHEN nr.id IS NOT NULL THEN 1 ELSE 0 END AS is_seen,
    nr.seen_at
  FROM notifications n
  LEFT JOIN notification_reads nr
    ON nr.notification_id = n.id
    AND nr.user_id = p_user_id
  WHERE
    (n.audience = 'GLOBAL')
    OR (n.audience = 'USER' AND n.target_user_id = p_user_id)
  ORDER BY n.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_notification_mark_all_seen` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_notification_mark_all_seen` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_notification_mark_all_seen`(
  IN p_user_id BIGINT
)
BEGIN
  INSERT IGNORE INTO notification_reads (notification_id, user_id)
  SELECT n.id, p_user_id
  FROM notifications n
  LEFT JOIN notification_reads nr
    ON nr.notification_id = n.id AND nr.user_id = p_user_id
  WHERE
    (n.audience = 'GLOBAL' OR (n.audience = 'USER' AND n.target_user_id = p_user_id))
    AND nr.id IS NULL;

  SELECT ROW_COUNT() AS marked_count;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_notification_mark_seen` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_notification_mark_seen` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_notification_mark_seen`(
  IN p_notification_id BIGINT,
  IN p_user_id BIGINT
)
BEGIN
  INSERT IGNORE INTO notification_reads (notification_id, user_id)
  VALUES (p_notification_id, p_user_id);

  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_notification_unread_count` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_notification_unread_count` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_notification_unread_count`(
  IN p_user_id BIGINT
)
BEGIN
  SELECT COUNT(*) AS unread_count
  FROM notifications n
  LEFT JOIN notification_reads nr
    ON nr.notification_id = n.id
    AND nr.user_id = p_user_id
  WHERE
    (n.audience = 'GLOBAL' OR (n.audience = 'USER' AND n.target_user_id = p_user_id))
    AND nr.id IS NULL;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_onboarding_meta_get_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_onboarding_meta_get_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_onboarding_meta_get_details`(
  IN p_tenant_id INT UNSIGNED
)
BEGIN
  SELECT
    id, tenant_id,
    has_facebook_page, facebook_page_name, facebook_page_url, facebook_page_id,
    has_facebook_account, facebook_email,
    has_website, website_url,
    whatsapp_phone, whatsapp_phone_verified, whatsapp_business_name,
    meta_business_manager_id,
    onboarding_status, rejection_reason,
    submitted_at, reviewed_at,
    created_at, updated_at
  FROM meta_onboarding
  WHERE tenant_id = p_tenant_id
    AND deleted_at IS NULL
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_onboarding_meta_upsert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_onboarding_meta_upsert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_onboarding_meta_upsert`(
  IN  p_tenant_id               INT UNSIGNED,
  IN  p_has_facebook_page       TINYINT(1),
  IN  p_facebook_page_name      VARCHAR(255),
  IN  p_facebook_page_url       VARCHAR(500),
  IN  p_facebook_page_id        VARCHAR(100),
  IN  p_has_facebook_account    TINYINT(1),
  IN  p_facebook_email          VARCHAR(320),
  IN  p_facebook_password_hint  VARCHAR(255),
  IN  p_has_website             TINYINT(1),
  IN  p_website_url             VARCHAR(500),
  IN  p_whatsapp_phone          VARCHAR(20),
  IN  p_whatsapp_business_name  VARCHAR(255),
  IN  p_meta_business_manager_id VARCHAR(100)
)
BEGIN
  INSERT INTO meta_onboarding (
    tenant_id,
    has_facebook_page, facebook_page_name, facebook_page_url, facebook_page_id,
    has_facebook_account, facebook_email, facebook_password_hint,
    has_website, website_url,
    whatsapp_phone, whatsapp_business_name,
    meta_business_manager_id,
    onboarding_status, submitted_at
  )
  VALUES (
    p_tenant_id,
    p_has_facebook_page, p_facebook_page_name, p_facebook_page_url, p_facebook_page_id,
    p_has_facebook_account, p_facebook_email, p_facebook_password_hint,
    p_has_website, p_website_url,
    p_whatsapp_phone, p_whatsapp_business_name,
    p_meta_business_manager_id,
    'PENDING', NOW()
  )
  ON DUPLICATE KEY UPDATE
    has_facebook_page        = p_has_facebook_page,
    facebook_page_name       = p_facebook_page_name,
    facebook_page_url        = p_facebook_page_url,
    facebook_page_id         = p_facebook_page_id,
    has_facebook_account     = p_has_facebook_account,
    facebook_email           = p_facebook_email,
    facebook_password_hint   = p_facebook_password_hint,
    has_website              = p_has_website,
    website_url              = p_website_url,
    whatsapp_phone           = p_whatsapp_phone,
    whatsapp_business_name   = p_whatsapp_business_name,
    meta_business_manager_id = p_meta_business_manager_id,
    onboarding_status        = 'PENDING',
    submitted_at             = NOW(),
    updated_at               = NOW();

  SELECT * FROM meta_onboarding WHERE tenant_id = p_tenant_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_outbox_insert_event` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_outbox_insert_event` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_outbox_insert_event`(
    IN p_event_id CHAR(36),
    IN p_event_name VARCHAR(150),
    IN p_event_version INT,
    IN p_aggregate_type VARCHAR(100),
    IN p_aggregate_id VARCHAR(100),
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_payload_json JSON,
    IN p_headers_json JSON
)
BEGIN
    INSERT INTO outbox_events (
        event_id,
        event_name,
        event_version,
        aggregate_type,
        aggregate_id,
        tenant_id,
        payload_json,
        headers_json,
        status,
        retry_count,
        available_at,
        created_at,
        updated_at
    )
    VALUES (
        p_event_id,
        p_event_name,
        p_event_version,
        p_aggregate_type,
        p_aggregate_id,
        p_tenant_id,
        p_payload_json,
        p_headers_json,
        'PENDING',
        0,
        NOW(),
        NOW(),
        NOW()
    );
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_overage_bill_get_by_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_overage_bill_get_by_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_overage_bill_get_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN

    SELECT
        ob.id,
        ob.bill_number,
        ob.subscription_id,
        ob.billing_cycle_start,
        ob.billing_cycle_end,
        ob.subtotal_amount,
        ob.discount_amount,
        ob.tax_percentage,
        ob.tax_amount,
        ob.total_amount,
        ob.currency_code,
        ob.country_code,
        ob.status,
        ob.invoice_id,
        ob.due_date,
        ob.paid_at,
        ob.created_at,
        ob.updated_at
    FROM overage_bills ob
    WHERE ob.tenant_id = p_tenant_id
    ORDER BY ob.created_at DESC;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_overage_bill_get_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_overage_bill_get_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_overage_bill_get_details`(
    IN p_overage_bill_id BIGINT UNSIGNED
)
BEGIN

    /* Header */

    SELECT
        ob.id,
        ob.bill_number,

        ob.tenant_id,
        ob.subscription_id,

        ob.billing_cycle_start,
        ob.billing_cycle_end,

        ob.subtotal_amount,
        ob.discount_amount,

        ob.tax_percentage,
        ob.tax_amount,

        ob.total_amount,

        ob.currency_code,
        ob.country_code,

        ob.status,
        ob.invoice_id,

        ob.due_date,
        ob.paid_at,

        ob.created_at,

        t.tenant_name,
        t.legal_name,

        t.email,
        t.mobile,

        t.country_code AS tenant_country_code,

        s.subscription_code,
        s.billing_cycle

    FROM overage_bills ob

    INNER JOIN tenants t
        ON t.id = ob.tenant_id

    LEFT JOIN subscriptions s
        ON s.id = ob.subscription_id

    WHERE ob.id = p_overage_bill_id;

    /* Items */

    SELECT
        id,
        overage_bill_id,

        service_code,
        quantity,

        unit_price,
        amount,

        tier_label,

        created_at

    FROM overage_bill_items

    WHERE overage_bill_id = p_overage_bill_id

    ORDER BY service_code;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_pricing_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_pricing_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_pricing_get_by_id`(IN p_pricing_id BIGINT)
BEGIN
  SELECT
    id,
    service_id,
    duration_id,
    astrologer_user_id,
    price,
    currency_code,
    status
  FROM astrology_pricing
  WHERE id = p_pricing_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_pricing_get_subscription_plans` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_pricing_get_subscription_plans` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_pricing_get_subscription_plans`(
    IN p_country_code CHAR(2)
)
BEGIN

    SELECT
        p.id,
        p.plan_code,
        p.plan_name,
        p.billing_cycle,
        p.country_code,
        p.currency_code,

        p.original_price,

        p.discount_type,
        p.discount_value,

        p.base_price AS subtotal,

        c.tax_name,
        c.tax_code,
        c.tax_percentage,

        ROUND(
            p.base_price * (c.tax_percentage / 100),
            2
        ) AS tax_amount,

        ROUND(
            p.base_price +
            (p.base_price * (c.tax_percentage / 100)),
            2
        ) AS total_amount,

        p.description,
        p.status

    FROM plans p
    INNER JOIN country_tax_config c
        ON c.country_code = p.country_code
       AND c.is_active = 1

    WHERE p.status = 'ACTIVE'
      AND p.country_code = p_country_code

    ORDER BY
        FIELD(p.billing_cycle,'MONTHLY','QUARTERLY','YEARLY'),
        p.base_price;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_pricing_get_subscription_plan_details` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_pricing_get_subscription_plan_details` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_pricing_get_subscription_plan_details`(
    IN p_plan_id BIGINT
)
BEGIN

    SELECT
        p.id,
        p.plan_code,
        p.plan_name,
        p.billing_cycle,
        p.country_code,
        p.currency_code,
        p.original_price,
        p.discount_type,
        p.discount_value,
        p.base_price AS subtotal,
        c.tax_name,
        c.tax_code,
        c.tax_percentage,
        ROUND( p.base_price * (c.tax_percentage / 100),  2 ) AS tax_amount,
        ROUND(  p.base_price + (p.base_price * (c.tax_percentage / 100)),  2 ) AS total_amount,
        p.description,
        p.status
    FROM plans p
    INNER JOIN country_tax_config c ON c.country_code = p.country_code AND c.is_active = 1
    WHERE p.status = 'ACTIVE' AND p.id = p_plan_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_publish_blog_post` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_publish_blog_post` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_publish_blog_post`(
    IN p_post_id BIGINT UNSIGNED,
    IN p_published_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_posts
    SET status = 'PUBLISHED',
        published_at = NOW(),
        published_by = p_published_by,
        updated_at = NOW()
    WHERE id = p_post_id;

    SELECT * FROM blog_posts WHERE id = p_post_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_create`(
    IN p_tenant_id BIGINT,
    IN p_qr_code VARCHAR(500),
    IN p_qr_token VARCHAR(120),
    IN p_qr_type VARCHAR(50),
    IN p_source_value TEXT,
    IN p_target_value TEXT,
    IN p_qr_link VARCHAR(500),
    IN p_start_datetime DATETIME,
    IN p_end_datetime DATETIME,
    IN p_created_by BIGINT
)
BEGIN
    INSERT INTO qr_codes
    (
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        created_by
    )
    VALUES
    (
        p_tenant_id,
        p_qr_code,
        p_qr_token,
        p_qr_type,
        p_source_value,
        p_target_value,
        p_qr_link,
        p_start_datetime,
        p_end_datetime,
        p_created_by
    );

    SELECT
        id,
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        status,
        created_by,
        created_on
    FROM qr_codes
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_extend_validity` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_extend_validity` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_extend_validity`(
    IN p_qr_id BIGINT,
    IN p_new_end_datetime DATETIME,
    IN p_extended_by BIGINT
)
BEGIN
    UPDATE qr_codes
    SET
        end_datetime = p_new_end_datetime,
        last_extended_on = NOW(),
        extended_by = p_extended_by
    WHERE id = p_qr_id;

    SELECT
        id,
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        status,
        last_extended_on,
        extended_by,
        updated_on
    FROM qr_codes
    WHERE id = p_qr_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_get_by_id`(
    IN p_qr_id BIGINT
)
BEGIN
    SELECT
        id,
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        status,
        scan_count,
        last_scanned_on,
        created_on,
        updated_on,
        CASE
            WHEN status <> 'ACTIVE' THEN 'INACTIVE'
            WHEN NOW() < start_datetime THEN 'UPCOMING'
            WHEN NOW() > end_datetime THEN 'EXPIRED'
            ELSE 'VALID'
        END AS validity_status
    FROM qr_codes
    WHERE id = p_qr_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_get_by_token` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_get_by_token` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_get_by_token`(
    IN p_qr_token VARCHAR(120)
)
BEGIN
    SELECT
        id,
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        status,
        scan_count,
        last_scanned_on,
        created_on,
        updated_on,
        CASE
            WHEN status <> 'ACTIVE' THEN 'INACTIVE'
            WHEN NOW() < start_datetime THEN 'UPCOMING'
            WHEN NOW() > end_datetime THEN 'EXPIRED'
            ELSE 'VALID'
        END AS validity_status
    FROM qr_codes
    WHERE qr_token = p_qr_token
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_get_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_get_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_get_list`(
    IN p_tenant_id BIGINT,
    IN p_qr_type VARCHAR(50)
)
BEGIN
    SELECT
        id,
        tenant_id,
        qr_code,
        qr_token,
        qr_type,
        source_value,
        target_value,
        qr_link,
        start_datetime,
        end_datetime,
        status,
        scan_count,
        last_scanned_on,
        created_on,
        updated_on,
        CASE
            WHEN status <> 'ACTIVE' THEN 'INACTIVE'
            WHEN NOW() < start_datetime THEN 'UPCOMING'
            WHEN NOW() > end_datetime THEN 'EXPIRED'
            ELSE 'VALID'
        END AS validity_status
    FROM qr_codes
    WHERE tenant_id = p_tenant_id
      AND (
          p_qr_type IS NULL
          OR p_qr_type = ''
          OR qr_type = p_qr_type
      )
    ORDER BY id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_qr_mark_scan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_qr_mark_scan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_qr_mark_scan`(
    IN p_qr_id BIGINT
)
BEGIN
    UPDATE qr_codes
    SET
        scan_count = scan_count + 1,
        last_scanned_on = NOW()
    WHERE id = p_qr_id;

    SELECT
        id,
        scan_count,
        last_scanned_on
    FROM qr_codes
    WHERE id = p_qr_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_rbac_assign_permission_to_role` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_rbac_assign_permission_to_role` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_rbac_assign_permission_to_role`(
    IN p_role_id BIGINT UNSIGNED,
    IN p_permission_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM role_permissions
    WHERE role_id = p_role_id
      AND permission_id = p_permission_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Permission already mapped to role.';
    END IF;

    INSERT INTO role_permissions (
        role_id,
        permission_id,
        created_at
    )
    VALUES (
        p_role_id,
        p_permission_id,
        NOW()
    );

    SELECT
        rp.id,
        rp.role_id,
        rp.permission_id,
        r.role_code,
        p.permission_code
    FROM role_permissions rp
    INNER JOIN roles r ON r.id = rp.role_id
    INNER JOIN permissions p ON p.id = rp.permission_id
    WHERE rp.id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_rbac_assign_role_to_tenant_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_rbac_assign_role_to_tenant_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_rbac_assign_role_to_tenant_user`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_tenant_user_id BIGINT UNSIGNED,
    IN p_role_id BIGINT UNSIGNED,
    IN p_assigned_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM tenant_user_roles
    WHERE tenant_id = p_tenant_id
      AND tenant_user_id = p_tenant_user_id
      AND role_id = p_role_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Role already assigned to tenant user.';
    END IF;

    INSERT INTO tenant_user_roles (
        tenant_id,
        tenant_user_id,
        role_id,
        assigned_by,
        created_at
    )
    VALUES (
        p_tenant_id,
        p_tenant_user_id,
        p_role_id,
        p_assigned_by,
        NOW()
    );

    SELECT
        tur.id,
        tur.tenant_id,
        tur.tenant_user_id,
        tur.role_id,
        r.role_code,
        r.role_name,
        tur.assigned_by,
        tur.created_at
    FROM tenant_user_roles tur
    INNER JOIN roles r ON r.id = tur.role_id
    WHERE tur.id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_rbac_create_permission` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_rbac_create_permission` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_rbac_create_permission`(
    IN p_permission_code VARCHAR(100),
    IN p_permission_name VARCHAR(150),
    IN p_module_name VARCHAR(100),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM permissions
    WHERE permission_code = p_permission_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Permission code already exists.';
    END IF;

    INSERT INTO permissions (
        permission_code,
        permission_name,
        module_name,
        description,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_permission_code,
        p_permission_name,
        p_module_name,
        p_description,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM permissions
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_rbac_create_role` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_rbac_create_role` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_rbac_create_role`(
    IN p_role_code VARCHAR(100),
    IN p_role_name VARCHAR(150),
    IN p_description VARCHAR(255),
    IN p_is_system_role TINYINT
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM roles
    WHERE role_code = p_role_code;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Role code already exists.';
    END IF;

    INSERT INTO roles (
        role_code,
        role_name,
        description,
        is_system_role,
        status,
        created_at,
        updated_at
    )
    VALUES (
        p_role_code,
        p_role_name,
        p_description,
        p_is_system_role,
        'ACTIVE',
        NOW(),
        NOW()
    );

    SELECT *
    FROM roles
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_rbac_get_effective_permissions` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_rbac_get_effective_permissions` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_rbac_get_effective_permissions`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_user_id BIGINT UNSIGNED
)
BEGIN
    SELECT DISTINCT
        p.id,
        p.permission_code,
        p.permission_name,
        p.module_name
    FROM tenant_users tu
    INNER JOIN tenant_user_roles tur
        ON tur.tenant_user_id = tu.id
       AND tur.tenant_id = tu.tenant_id
    INNER JOIN role_permissions rp
        ON rp.role_id = tur.role_id
    INNER JOIN permissions p
        ON p.id = rp.permission_id
    WHERE tu.tenant_id = p_tenant_id
      AND tu.user_id = p_user_id
      AND tu.membership_status = 'ACTIVE'
      AND p.status = 'ACTIVE';
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_code_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_code_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_code_create`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_code_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_code_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_code_list`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_code_validate` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_code_validate` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_code_validate`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_link_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_link_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_link_create`(
  IN p_referral_code_id BIGINT,
  IN p_token            VARCHAR(128),
  IN p_expires_at       DATETIME,
  in p_link_url varchar(200),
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_link_resolve` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_link_resolve` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_link_resolve`(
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

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_referral_usage_record` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_referral_usage_record` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_referral_usage_record`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_add_admin_response` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_add_admin_response` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_add_admin_response`(
  IN p_review_id BIGINT,
  IN p_admin_response TEXT,
  IN p_moderated_by BIGINT
)
BEGIN
  UPDATE reviews
  SET
    admin_response = p_admin_response,
    moderated_by = p_moderated_by,
    moderated_at = NOW()
  WHERE id = p_review_id;

  SELECT * FROM reviews WHERE id = p_review_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_change_status` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_change_status` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_change_status`(
  IN p_review_id BIGINT,
  IN p_review_status VARCHAR(20),
  IN p_moderated_by BIGINT
)
BEGIN
  UPDATE reviews
  SET
    review_status = p_review_status,
    moderated_by = p_moderated_by,
    moderated_at = NOW()
  WHERE id = p_review_id;

  SELECT * FROM reviews WHERE id = p_review_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_create`(
  IN p_tenant_id BIGINT,
  IN p_product_id BIGINT,
  IN p_module_id BIGINT,
  IN p_feature_id BIGINT,
  IN p_reviewer_user_id BIGINT,
  IN p_rating TINYINT,
  IN p_title VARCHAR(255),
  IN p_review_text TEXT,
  IN reviewer_name VARCHAR(200)
)
BEGIN
  INSERT INTO reviews (
    tenant_id,
    product_id,
    module_id,
    feature_id,
    reviewer_user_id,
    rating,
    title,
    review_text,
    review_status,
    `reviewer_name`
  )
  VALUES (
    p_tenant_id,
    p_product_id,
    p_module_id,
    p_feature_id,
    p_reviewer_user_id,
    p_rating,
    p_title,
    p_review_text,
    'PENDING',
    reviewer_name
  );

  SELECT * FROM reviews WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_delete`(
  IN p_review_id BIGINT
)
BEGIN
  DELETE FROM reviews
  WHERE id = p_review_id;

  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_get_by_id`(
  IN p_review_id BIGINT
)
BEGIN
  SELECT *
  FROM reviews
  WHERE id = p_review_id
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_list` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_list` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_list`(
  IN p_tenant_id BIGINT,
  IN p_product_id BIGINT,
  IN p_module_id BIGINT,
  IN p_feature_id BIGINT,
  IN p_review_status VARCHAR(20)
)
BEGIN
  SELECT *
  FROM reviews
  WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
    AND (p_product_id IS NULL OR product_id = p_product_id)
    AND (p_module_id IS NULL OR module_id = p_module_id)
    AND (p_feature_id IS NULL OR feature_id = p_feature_id)
    AND (p_review_status IS NULL OR review_status = p_review_status)
  ORDER BY created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_review_update` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_review_update` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_review_update`(
  IN p_review_id BIGINT,
  IN p_rating TINYINT,
  IN p_title VARCHAR(255),
  IN p_review_text TEXT
)
BEGIN
  UPDATE reviews
  SET
    rating = p_rating,
    title = p_title,
    review_text = p_review_text
  WHERE id = p_review_id;

  SELECT * FROM reviews WHERE id = p_review_id LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_session_note_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_session_note_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_session_note_create`(
  IN p_booking_id BIGINT,
  IN p_note_text TEXT,
  IN p_created_by BIGINT
)
BEGIN
  INSERT INTO session_notes (
    booking_id,
    note_text,
    created_by
  )
  VALUES (
    p_booking_id,
    p_note_text,
    p_created_by
  );

  SELECT *
  FROM session_notes
  WHERE id = LAST_INSERT_ID()
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_session_note_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_session_note_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_session_note_delete`(
  IN p_note_id BIGINT
)
BEGIN
  UPDATE session_notes
  SET
    is_deleted = 1,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_note_id
    AND is_deleted = 0;

  SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_session_note_get_by_booking_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_session_note_get_by_booking_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_session_note_get_by_booking_id`(
  IN p_booking_id BIGINT
)
BEGIN
  SELECT
    id,
    booking_id,
    note_text,
    created_by,
    created_at,
    updated_at
  FROM session_notes
  WHERE booking_id = p_booking_id
    AND is_deleted = 0
  ORDER BY created_at DESC, id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_soft_delete_blog_post` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_soft_delete_blog_post` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_soft_delete_blog_post`(
    IN p_post_id BIGINT UNSIGNED,
    IN p_deleted_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_posts
    SET status = 'DELETED',
        deleted_at = NOW(),
        updated_by = p_deleted_by,
        updated_at = NOW()
    WHERE id = p_post_id;

    SELECT * FROM blog_posts WHERE id = p_post_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_add_addon` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_add_addon` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_add_addon`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_addon_type VARCHAR(30),
    IN p_product_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED,
    IN p_feature_id BIGINT UNSIGNED,
    IN p_addon_package_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_addon_name VARCHAR(150),
    IN p_extra_qty DECIMAL(12,2),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN

    DECLARE _accessCode VARCHAR(200);
    DECLARE v_country_code CHAR(2);
    DECLARE v_currency_code VARCHAR(10);
    DECLARE v_original_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE v_discount_type VARCHAR(20) DEFAULT 'NONE';
    DECLARE v_discount_value DECIMAL(12,2) DEFAULT 0;
    DECLARE v_discount_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE v_taxable_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE v_tax_percentage DECIMAL(5,2) DEFAULT 0;
    DECLARE v_tax_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE v_total_amount DECIMAL(12,2) DEFAULT 0;

    DECLARE _starts_at DATETIME;
    DECLARE _ends_at DATETIME;

    SET _starts_at = NOW();
    SET _ends_at = DATE_ADD(NOW(), INTERVAL 1 MONTH);

    /* =====================================================
       Get Subscription Country & Currency
       ===================================================== */

    SELECT
        country_code,
        currency_code
    INTO
        v_country_code,
        v_currency_code
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    IF v_country_code IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found.';
    END IF;

    /* =====================================================
       MODULE ADDON
       ===================================================== */

    IF p_addon_type = 'MODULE' THEN

        SELECT
            m.module_code,

            mp.original_price,
            mp.discount_type,
            mp.discount_value,
            mp.`taxable_amount`

        INTO
            _accessCode,

            v_original_amount,
            v_discount_type,
            v_discount_value,
            v_taxable_amount

        FROM modules m
        INNER JOIN module_pricing mp
            ON mp.module_id = m.id
           AND mp.country_code = v_country_code
           AND mp.status = 'ACTIVE'

        WHERE m.id = p_module_id
        LIMIT 1;

        IF v_original_amount IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Module pricing not configured.';
        END IF;

        IF v_discount_type = 'PERCENTAGE' THEN

            SET v_discount_amount =
                ROUND(  (v_original_amount * v_discount_value) / 100,   2 );

        ELSEIF v_discount_type = 'FIXED' THEN

            SET v_discount_amount = v_discount_value;

        ELSE

            SET v_discount_amount = 0;

        END IF;

    /* =====================================================
       FEATURE ADDON
       ===================================================== */

    ELSEIF p_addon_type = 'FEATURE' THEN

        SELECT
            feature_code,
            addon_price
        INTO
            _accessCode,
            v_original_amount
        FROM features
        WHERE id = p_feature_id
        LIMIT 1;

        IF v_original_amount IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Feature not found.';
        END IF;

        SET v_discount_type = 'NONE';
        SET v_discount_value = 0;
        SET v_discount_amount = 0;

        SET v_taxable_amount = v_original_amount;

    /* =====================================================
	   ENTITY QUOTA ADDON PACKAGE
	   ===================================================== */

	ELSEIF p_addon_type = 'ENTITY_QUOTA' THEN

	    SELECT
		qa.addon_code,
		qap.original_price,
		qap.discount_type,
		qap.discount_value,
		qap.taxable_amount
	    INTO
		_accessCode,
		v_original_amount,
		v_discount_type,
		v_discount_value,
		v_taxable_amount
	    FROM quota_addons qa
	    INNER JOIN quota_addon_pricing qap
		ON qap.addon_id = qa.id
	       AND qap.country_code = v_country_code
	       AND qap.status = 'ACTIVE'
	    WHERE qa.id = p_addon_package_id
	      AND qa.status = 'ACTIVE'
	    LIMIT 1;

	    IF v_original_amount IS NULL THEN
		SIGNAL SQLSTATE '45000'
		SET MESSAGE_TEXT = 'Quota addon package pricing not configured.';
	    END IF;

	    IF v_discount_type = 'PERCENTAGE' THEN

		SET v_discount_amount =
		    ROUND(
			(v_original_amount * v_discount_value) / 100,
			2
		    );

	    ELSEIF v_discount_type = 'FIXED' THEN

		SET v_discount_amount = v_discount_value;

	    ELSE

		SET v_discount_amount = 0;

	    END IF;
    ELSE

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid addon type.';

    END IF;

    /* =====================================================
       Tax Calculation
       ===================================================== */

    SELECT
        COALESCE(tax_percentage, 0)
    INTO
        v_tax_percentage
    FROM country_tax_config
    WHERE country_code = v_country_code
      AND is_active = 1
    LIMIT 1;

    SET v_tax_amount =
        ROUND(  (v_taxable_amount * v_tax_percentage) / 100,   2   );

    SET v_total_amount =
        ROUND(    v_taxable_amount + v_tax_amount,   2  );

    /* =====================================================
       Insert Addon
       ===================================================== */

    INSERT INTO subscription_addons
    (
        subscription_id,

        addon_type,

        product_id,
        module_id,
        feature_id,
        product_entity_id,

        addon_name,

        extra_qty,

        amount,

        original_amount,

        discount_type,
        discount_value,
        discount_amount,

        taxable_amount,

        tax_percentage,
        tax_amount,

        total_amount,

        currency_code,
        country_code,

        STATUS,

        starts_at,
        ends_at,

        created_by,

        created_at,
        updated_at,

        access_code
    )
    VALUES
    (
        p_subscription_id,

        p_addon_type,

        p_product_id,
        p_module_id,
        p_feature_id,
        p_product_entity_id,

        p_addon_name,

        p_extra_qty,

        v_taxable_amount,

        v_original_amount,

        v_discount_type,
        v_discount_value,
        v_discount_amount,

        v_taxable_amount,

        v_tax_percentage,
        v_tax_amount,

        v_total_amount,

        v_currency_code,
        v_country_code,

        'ACTIVE',

        _starts_at,
        _ends_at,

        p_created_by,

        NOW(),
        NOW(),

        _accessCode
    );

    SELECT *
    FROM subscription_addons
    WHERE id = LAST_INSERT_ID();

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_add_entitlement_snapshot` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_add_entitlement_snapshot` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_add_entitlement_snapshot`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_access_type VARCHAR(20),      -- PRODUCT | MODULE | FEATURE | ENTITY

    IN p_product_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED,
    IN p_feature_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,

    IN p_access_code VARCHAR(100),

    IN p_included_qty DECIMAL(12,2),
    IN p_overage_allowed TINYINT,
    IN p_hard_limit_enabled TINYINT,

    IN p_source_type VARCHAR(20)       -- PLAN | ADDON | MANUAL
)
BEGIN

    DECLARE v_tenant_id BIGINT UNSIGNED;
    DECLARE v_plan_id BIGINT UNSIGNED;

    /* Get subscription details */

    SELECT
        tenant_id,
        plan_id
    INTO
        v_tenant_id,
        v_plan_id
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    IF v_tenant_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found';
    END IF;

    /* Prevent duplicate entitlements */

    IF NOT EXISTS
    (
        SELECT 1
        FROM subscription_entitlement_snapshots
        WHERE subscription_id = p_subscription_id
          AND access_type = p_access_type
          AND access_code = p_access_code
    )
    THEN

        INSERT INTO subscription_entitlement_snapshots
        (
            subscription_id,
            tenant_id,
            plan_id,

            product_id,
            module_id,
            feature_id,
            product_entity_id,

            access_type,
            access_code,

            is_enabled,

            included_qty,

            overage_allowed,
            hard_limit_enabled,

            source_type,

            created_at
        )
        VALUES
        (
            p_subscription_id,
            v_tenant_id,
            v_plan_id,

            p_product_id,
            p_module_id,
            p_feature_id,
            p_product_entity_id,

            p_access_type,
            p_access_code,

            1,

            COALESCE(p_included_qty,0),

            COALESCE(p_overage_allowed,0),
            COALESCE(p_hard_limit_enabled,0),

            p_source_type,

            NOW()
        );

    END IF;

    SELECT *
    FROM subscription_entitlement_snapshots
    WHERE subscription_id = p_subscription_id
      AND access_type = p_access_type
      AND access_code = p_access_code
    LIMIT 1;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_cancel` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_cancel` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_cancel`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_cancel_reason VARCHAR(255),
    IN p_changed_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_old_status VARCHAR(30);

    SELECT status INTO v_old_status
    FROM subscriptions
    WHERE id = p_subscription_id
    LIMIT 1;

    IF v_old_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found.';
    END IF;

    START TRANSACTION;

    UPDATE subscriptions
    SET status = 'CANCELED',
        canceled_at = NOW(),
        cancel_reason = p_cancel_reason,
        updated_at = NOW()
    WHERE id = p_subscription_id;

    INSERT INTO subscription_status_history (
        subscription_id,
        old_status,
        new_status,
        remarks,
        changed_by,
        created_at
    )
    VALUES (
        p_subscription_id,
        v_old_status,
        'CANCELED',
        p_cancel_reason,
        p_changed_by,
        NOW()
    );

    COMMIT;

    SELECT *
    FROM subscriptions
    WHERE id = p_subscription_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_change_plan` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_change_plan` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_change_plan`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_new_plan_id BIGINT UNSIGNED,
    IN p_new_billing_cycle VARCHAR(20),
    IN p_new_base_amount DECIMAL(12,2),
    IN p_changed_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_old_status VARCHAR(30);
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM subscriptions
    WHERE id = p_subscription_id;

    IF v_exists_count = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Subscription not found.';
    END IF;

    SELECT status INTO v_old_status
    FROM subscriptions
    WHERE id = p_subscription_id;

    START TRANSACTION;

    UPDATE subscriptions
    SET plan_id = p_new_plan_id,
        billing_cycle = p_new_billing_cycle,
        base_amount = p_new_base_amount,
        updated_at = NOW()
    WHERE id = p_subscription_id;

    INSERT INTO subscription_status_history (
        subscription_id,
        old_status,
        new_status,
        remarks,
        changed_by,
        created_at
    )
    VALUES (
        p_subscription_id,
        v_old_status,
        v_old_status,
        'Plan changed',
        p_changed_by,
        NOW()
    );

    COMMIT;

    SELECT *
    FROM subscriptions
    WHERE id = p_subscription_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_create`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_plan_id BIGINT UNSIGNED,
    IN p_country_code CHAR(2),
    IN p_subscription_code VARCHAR(100),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN

    DECLARE v_subscription_id BIGINT UNSIGNED;
    DECLARE v_active_count INT DEFAULT 0;

    DECLARE v_billing_cycle VARCHAR(20);
    DECLARE v_currency_code VARCHAR(10);

    DECLARE v_original_amount DECIMAL(12,2);
    DECLARE v_base_amount DECIMAL(12,2);

    DECLARE v_discount_type VARCHAR(20);
    DECLARE v_discount_value DECIMAL(12,2);
    DECLARE v_discount_amount DECIMAL(12,2);

    DECLARE v_tax_percentage DECIMAL(5,2);
    DECLARE v_tax_amount DECIMAL(12,2);
    DECLARE v_total_amount DECIMAL(12,2);

    DECLARE v_starts_at DATETIME;
    DECLARE v_ends_at DATETIME;
    DECLARE v_renews_at DATETIME;

    /* ACTIVE SUBSCRIPTION CHECK */
    SELECT COUNT(*)
    INTO v_active_count
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE';

    IF v_active_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Tenant already has an active subscription.';
    END IF;

    /* PLAN */
    SELECT
        billing_cycle,
        currency_code,
        original_price,
        base_price,
        discount_type,
        discount_value
    INTO
        v_billing_cycle,
        v_currency_code,
        v_original_amount,
        v_base_amount,
        v_discount_type,
        v_discount_value
    FROM plans
    WHERE id = p_plan_id
      AND status = 'ACTIVE'
    LIMIT 1;

    IF v_billing_cycle IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid plan.';
    END IF;

    /* TAX */
    SELECT tax_percentage
    INTO v_tax_percentage
    FROM country_tax_config
    WHERE country_code = p_country_code
      AND is_active = 1
    LIMIT 1;

    IF v_tax_percentage IS NULL THEN
        SET v_tax_percentage = 0;
    END IF;

    /* CALCULATIONS */
    SET v_discount_amount =
        ROUND(v_original_amount - v_base_amount,2);

    SET v_tax_amount =
        ROUND(v_base_amount *
              (v_tax_percentage / 100),2);

    SET v_total_amount =
        ROUND(v_base_amount + v_tax_amount,2);

    /* DATES */
    SET v_starts_at = NOW();

    IF v_billing_cycle = 'MONTHLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 1 MONTH);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    ELSEIF v_billing_cycle = 'QUARTERLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 3 MONTH);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    ELSEIF v_billing_cycle = 'YEARLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 1 YEAR);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    END IF;

    START TRANSACTION;

    INSERT INTO subscriptions (
        tenant_id,
        plan_id,
        subscription_code,
        status,
        billing_cycle,

        country_code,
        currency_code,

        original_amount,
        discount_type,
        discount_value,
        discount_amount,

        tax_percentage,
        tax_amount,

        base_amount,
        total_amount,

        starts_at,
        ends_at,
        renews_at,

        created_by,
        created_at,
        updated_at
    )
    VALUES (
        p_tenant_id,
        p_plan_id,
        p_subscription_code,
        'ACTIVE',
        v_billing_cycle,

        p_country_code,
        v_currency_code,

        v_original_amount,
        v_discount_type,
        v_discount_value,
        v_discount_amount,

        v_tax_percentage,
        v_tax_amount,

        v_base_amount,
        v_total_amount,

        v_starts_at,
        v_ends_at,
        v_renews_at,

        p_created_by,
        NOW(),
        NOW()
    );

    SET v_subscription_id = LAST_INSERT_ID();

    INSERT INTO subscription_status_history (
        subscription_id,
        old_status,
        new_status,
        remarks,
        changed_by,
        created_at
    )
    VALUES (
        v_subscription_id,
        NULL,
        'ACTIVE',
        'Subscription created',
        p_created_by,
        NOW()
    );

    CALL sp_subscription_generate_snapshots(
        v_subscription_id,
        p_tenant_id,
        p_plan_id
    );

    COMMIT;

    SELECT *
    FROM subscriptions
    WHERE id = v_subscription_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_create_v2` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_create_v2` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_create_v2`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_plan_id BIGINT UNSIGNED,
    IN p_country_code CHAR(2),
    IN p_subscription_code VARCHAR(100),
    IN p_created_by BIGINT UNSIGNED,
    IN p_addons TEXT,
    IN p_addon_amount DECIMAL(12,6)
)
BEGIN

    DECLARE v_subscription_id BIGINT UNSIGNED;
    DECLARE v_active_count INT DEFAULT 0;

    DECLARE v_billing_cycle VARCHAR(20);
    DECLARE v_currency_code VARCHAR(10);

    DECLARE v_original_amount DECIMAL(12,2);
    DECLARE v_base_amount DECIMAL(12,2);

    DECLARE v_discount_type VARCHAR(20);
    DECLARE v_discount_value DECIMAL(12,2);
    DECLARE v_discount_amount DECIMAL(12,2);

    DECLARE v_tax_percentage DECIMAL(5,2);
    DECLARE v_tax_amount DECIMAL(12,2);
    DECLARE v_total_amount DECIMAL(12,2);

    DECLARE v_starts_at DATETIME;
    DECLARE v_ends_at DATETIME;
    DECLARE v_renews_at DATETIME;

    /* ACTIVE SUBSCRIPTION CHECK */
    SELECT COUNT(*)
    INTO v_active_count
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND STATUS = 'ACTIVE';

    IF v_active_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Tenant already has an active subscription.';
    END IF;

    /* PLAN */
    SELECT
        billing_cycle,
        currency_code,
        original_price,
        base_price,
        discount_type,
        discount_value
    INTO
        v_billing_cycle,
        v_currency_code,
        v_original_amount,
        v_base_amount,
        v_discount_type,
        v_discount_value
    FROM plans
    WHERE id = p_plan_id
      AND STATUS = 'ACTIVE'
    LIMIT 1;

    IF v_billing_cycle IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid plan.';
    END IF;

    /* TAX */
    SELECT tax_percentage
    INTO v_tax_percentage
    FROM country_tax_config
    WHERE country_code = p_country_code
      AND is_active = 1
    LIMIT 1;

    IF v_tax_percentage IS NULL THEN
        SET v_tax_percentage = 0;
    END IF;

    /* CALCULATIONS */
    SET v_discount_amount =
        ROUND(v_original_amount - v_base_amount,2);

    SET v_tax_amount =
        ROUND(v_base_amount *
              (v_tax_percentage / 100),2);

    SET v_total_amount =
        ROUND(v_base_amount + v_tax_amount,2);

    /* DATES */
    SET v_starts_at = NOW();

    IF v_billing_cycle = 'MONTHLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 1 MONTH);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    ELSEIF v_billing_cycle = 'QUARTERLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 3 MONTH);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    ELSEIF v_billing_cycle = 'YEARLY' THEN

        SET v_renews_at =
            DATE_ADD(v_starts_at, INTERVAL 1 YEAR);

        SET v_ends_at =
            DATE_SUB(v_renews_at, INTERVAL 1 SECOND);

    END IF;

    START TRANSACTION;

    INSERT INTO subscriptions (
        tenant_id,
        plan_id,
        subscription_code,
        STATUS,
        billing_cycle,

        country_code,
        currency_code,

        original_amount,
        discount_type,
        discount_value,
        discount_amount,

        tax_percentage,
        tax_amount,

        base_amount,
        total_amount,

        starts_at,
        ends_at,
        renews_at,

        created_by,
        created_at,
        updated_at,
        `addons`,
        `addon_amount`
    )
    VALUES (
        p_tenant_id,
        p_plan_id,
        p_subscription_code,
        'ACTIVE',
        v_billing_cycle,

        p_country_code,
        v_currency_code,

        v_original_amount,
        v_discount_type,
        v_discount_value,
        v_discount_amount,

        v_tax_percentage,
        v_tax_amount,

        v_base_amount,
        v_total_amount,

        v_starts_at,
        v_ends_at,
        v_renews_at,

        p_created_by,
        NOW(),
        NOW(),
        p_addons,
        p_addon_amount
    );

    SET v_subscription_id = LAST_INSERT_ID();

    INSERT INTO subscription_status_history (
        subscription_id,
        old_status,
        new_status,
        remarks,
        changed_by,
        created_at
    )
    VALUES (
        v_subscription_id,
        NULL,
        'ACTIVE',
        'Subscription created',
        p_created_by,
        NOW()
    );

    CALL sp_subscription_generate_snapshots(
        v_subscription_id,
        p_tenant_id,
        p_plan_id
    );

    COMMIT;

    SELECT *
    FROM subscriptions
    WHERE id = v_subscription_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_generate_snapshot` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_generate_snapshot` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_generate_snapshot`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_plan_id BIGINT UNSIGNED
)
BEGIN
    DELETE FROM subscription_entitlement_snapshots
    WHERE subscription_id = p_subscription_id;

    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        p_plan_id,
        pp.product_id,
        NULL,
        NULL,
        NULL,
        'PRODUCT',
        pr.product_code,
        1,
        0,
        0,
        0,
        'PLAN',
        NOW()
    FROM plan_products pp
    INNER JOIN products pr ON pr.id = pp.product_id
    WHERE pp.plan_id = p_plan_id;

    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        p_plan_id,
        m.product_id,
        pm.module_id,
        NULL,
        NULL,
        'MODULE',
        m.module_code,
        pm.is_enabled,
        0,
        0,
        0,
        'PLAN',
        NOW()
    FROM plan_modules pm
    INNER JOIN modules m ON m.id = pm.module_id
    WHERE pm.plan_id = p_plan_id;

    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        p_plan_id,
        f.product_id,
        f.module_id,
        pf.feature_id,
        NULL,
        'FEATURE',
        f.feature_code,
        pf.is_enabled,
        0,
        0,
        0,
        'PLAN',
        NOW()
    FROM plan_features pf
    INNER JOIN features f ON f.id = pf.feature_id
    WHERE pf.plan_id = p_plan_id;

    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        p_plan_id,
        pe.product_id,
        NULL,
        NULL,
        pe.id,
        'ENTITY',
        pe.entity_code,
        1,
        pent.included_qty,
        pent.overage_allowed,
        pent.hard_limit_enabled,
        'PLAN',
        NOW()
    FROM plan_entitlements pent
    INNER JOIN product_entities pe ON pe.id = pent.product_entity_id
    WHERE pent.plan_id = p_plan_id;

    SELECT *
    FROM subscription_entitlement_snapshots
    WHERE subscription_id = p_subscription_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_generate_snapshots` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_generate_snapshots` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_generate_snapshots`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_plan_id BIGINT UNSIGNED
)
BEGIN

    /* PRODUCT */
    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    VALUES (
        p_subscription_id,
        p_tenant_id,
        p_plan_id,
        1,
        'PRODUCT',
        'PRMOTO',
        1,
        0,
        0,
        0,
        'PLAN',
        NOW()
    );

    /* MODULES */
    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        pm.plan_id,
        m.product_id,
        m.id,
        'MODULE',
        m.module_code,
        pm.is_enabled,
        0,
        0,
        0,
        'PLAN',
        NOW()
    FROM plan_modules pm
    INNER JOIN modules m
        ON m.id = pm.module_id
    WHERE pm.plan_id = p_plan_id;

    /* FEATURES */
    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        module_id,
        feature_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        pf.plan_id,
        f.product_id,
        f.module_id,
        f.id,
        'FEATURE',
        f.feature_code,
        pf.is_enabled,
        0,
        0,
        0,
        'PLAN',
        NOW()
    FROM plan_features pf
    INNER JOIN features f
        ON f.id = pf.feature_id
    WHERE pf.plan_id = p_plan_id;

    /* ENTITIES */
    INSERT INTO subscription_entitlement_snapshots (
        subscription_id,
        tenant_id,
        plan_id,
        product_id,
        product_entity_id,
        access_type,
        access_code,
        is_enabled,
        included_qty,
        overage_allowed,
        hard_limit_enabled,
        source_type,
        created_at
    )
    SELECT
        p_subscription_id,
        p_tenant_id,
        pe.plan_id,
        e.product_id,
        e.id,
        'ENTITY',
        e.entity_code,
        1,
        pe.included_qty,
        pe.overage_allowed,
        pe.hard_limit_enabled,
        'PLAN',
        NOW()
    FROM plan_entitlements pe
    INNER JOIN product_entities e
        ON e.id = pe.product_entity_id
    WHERE pe.plan_id = p_plan_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_get_active_by_tenant` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_get_active_by_tenant` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_get_active_by_tenant`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT *
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE'
    ORDER BY id DESC
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_get_addon_modules_with_features` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_subscription_get_addon_modules_with_features` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_get_addon_modules_with_features`(
  IN p_product_id BIGINT,
  IN p_status VARCHAR(20)
)
BEGIN
  SELECT
    m.id AS module_id,
    m.product_id,
    m.module_code,
    m.module_name,
    m.description AS module_description,
    m.addon_price AS module_addon_price,
    m.currency_code AS module_currency_code,
    m.status AS module_status,
    m.created_at AS module_created_at,
    m.updated_at AS module_updated_at,

    f.id AS feature_id,
    f.product_id AS feature_product_id,
    f.feature_code,
    f.feature_name,
    f.description AS feature_description,
    f.addon_price AS feature_addon_price,
    f.currency_code AS feature_currency_code,
    f.status AS feature_status,
    f.created_at AS feature_created_at,
    f.updated_at AS feature_updated_at

  FROM modules m
  LEFT JOIN features f
    ON f.module_id = m.id
   AND (p_status IS NULL OR f.status = p_status)

  WHERE (p_product_id IS NULL OR m.product_id = p_product_id)
    AND (p_status IS NULL OR m.status = p_status)

  ORDER BY m.id ASC, f.id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_add_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_add_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_add_user`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_user_id BIGINT UNSIGNED,
    IN p_member_code VARCHAR(50),
    IN p_membership_status VARCHAR(20),
    IN p_is_owner TINYINT
)
BEGIN
    DECLARE v_exists_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_exists_count
    FROM tenant_users
    WHERE tenant_id = p_tenant_id
      AND user_id = p_user_id;

    IF v_exists_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'User already exists in tenant.';
    END IF;

    INSERT INTO tenant_users (
        tenant_id,
        user_id,
        member_code,
        membership_status,
        is_owner,
        joined_at,
        created_at,
        updated_at
    )
    VALUES (
        p_tenant_id,
        p_user_id,
        p_member_code,
        p_membership_status,
        p_is_owner,
        NOW(),
        NOW(),
        NOW()
    );

    SELECT
        id,
        tenant_id,
        user_id,
        member_code,
        membership_status,
        is_owner,
        joined_at
    FROM tenant_users
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_configuration_get_by_tenant_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_configuration_get_by_tenant_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_configuration_get_by_tenant_id`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_configuration_upsert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_configuration_upsert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_configuration_upsert`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_create` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_create` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_create`(
    IN p_uuid CHAR(36),
    IN p_tenant_code VARCHAR(50),
    IN p_tenant_name VARCHAR(150),
    IN p_legal_name VARCHAR(200),
    IN p_email VARCHAR(150),
    IN p_mobile VARCHAR(20),
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_tenant_count INT DEFAULT 0;
    DECLARE v_tenant_id BIGINT UNSIGNED;

    SELECT COUNT(*) INTO v_tenant_count
    FROM tenants
    WHERE tenant_code = p_tenant_code;

    IF v_tenant_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tenant code already exists.';
    END IF;

    INSERT INTO tenants (
        uuid,
        tenant_code,
        tenant_name,
        legal_name,
        email,
        mobile,
        status,
        created_by,
        created_at,
        updated_at
    )
    VALUES (
        p_uuid,
        p_tenant_code,
        p_tenant_name,
        p_legal_name,
        p_email,
        p_mobile,
        'ACTIVE',
        p_created_by,
        NOW(),
        NOW()
    );

    SET v_tenant_id = LAST_INSERT_ID();

    INSERT INTO tenant_users (
        tenant_id,
        user_id,
        member_code,
        membership_status,
        is_owner,
        joined_at,
        created_at,
        updated_at
    )
    VALUES (
        v_tenant_id,
        p_created_by,
        CONCAT('OWNER-', v_tenant_id, '-', p_created_by),
        'ACTIVE',
        1,
        NOW(),
        NOW(),
        NOW()
    );

    SELECT
        id,
        uuid,
        tenant_code,
        tenant_name,
        legal_name,
        email,
        mobile,
        status,
        created_by,
        created_at
    FROM tenants
    WHERE id = v_tenant_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_get_by_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_get_by_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_get_by_id`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        uuid,
        tenant_code,
        tenant_name,
        legal_name,
        email,
        mobile,
        status,
        created_by,
        created_at,
        updated_at
    FROM tenants
    WHERE id = p_tenant_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_get_profile` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_get_profile` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_get_profile`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN

    SELECT
        t.id,
        t.uuid,
        t.tenant_code,
        t.tenant_name,
        t.legal_name,

        t.email,
        t.mobile,

        t.country_code,
        t.currency_code,
        t.timezone,
        t.language_code,

        t.website_url,
        t.logo_url,

        t.business_type,
        t.business_domain,

        t.status,

        bp.tax_number,
        bp.billing_email,

        bp.address_line_1,
        bp.address_line_2,

        bp.city,
        bp.state,
        bp.postal_code,
        bp.country_code AS billing_country_code

    FROM tenants t
    LEFT JOIN tenant_billing_profiles bp
        ON bp.tenant_id = t.id

    WHERE t.id = p_tenant_id;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_get_tenant_user_by_user_id` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_get_tenant_user_by_user_id` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_get_tenant_user_by_user_id`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_user_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        tenant_id,
        user_id,
        member_code,
        membership_status,
        is_owner,
        joined_at
    FROM tenant_users
    WHERE tenant_id = p_tenant_id
      AND user_id = p_user_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_list_by_user` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_list_by_user` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_list_by_user`(
    IN p_user_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        t.id,
        t.uuid,
        t.tenant_code,
        t.tenant_name,
        t.legal_name,
        t.email,
        t.mobile,
        t.status,
        t.`prmoto_id`,
        t.`meta_onboarding`,
        t.`business_type`,
        t.`business_domain`,
        tu.membership_status,
        tu.is_owner,
        tu.joined_at
    FROM tenant_users tu
    INNER JOIN tenants t ON t.id = tu.tenant_id
    WHERE tu.user_id = p_user_id
      AND tu.membership_status = 'ACTIVE'
    ORDER BY t.id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_list_users` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_list_users` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_list_users`(
    IN p_tenant_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        tu.id,
        tu.tenant_id,
        tu.user_id,
        u.uuid AS user_uuid,
        u.full_name,
        u.email,
        u.mobile,
        tu.member_code,
        tu.membership_status,
        tu.is_owner,
        tu.joined_at
    FROM tenant_users tu
    INNER JOIN users u ON u.id = tu.user_id
    WHERE tu.tenant_id = p_tenant_id
    ORDER BY tu.id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_payment_method_fee_delete` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_payment_method_fee_delete` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_payment_method_fee_delete`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_payment_method VARCHAR(30)
)
BEGIN
    DELETE FROM tenant_payment_method_fees
    WHERE tenant_id = p_tenant_id
      AND payment_method = p_payment_method;

    SELECT ROW_COUNT() AS affected_rows;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_payment_method_fee_get` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_payment_method_fee_get` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_payment_method_fee_get`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_payment_method_fee_get_all` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_payment_method_fee_get_all` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_payment_method_fee_get_all`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_payment_method_fee_upsert` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_payment_method_fee_upsert` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_payment_method_fee_upsert`(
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
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_tenant_update_profile` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_tenant_update_profile` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tenant_update_profile`(

    IN p_tenant_id BIGINT UNSIGNED,

    IN p_tenant_name VARCHAR(150),
    IN p_legal_name VARCHAR(200),

    IN p_email VARCHAR(150),
    IN p_mobile VARCHAR(20),

    IN p_country_code CHAR(2),
    IN p_currency_code VARCHAR(10),

    IN p_timezone VARCHAR(100),
    IN p_language_code VARCHAR(20),

    IN p_website_url VARCHAR(255),
    IN p_logo_url VARCHAR(500),

    IN p_business_type VARCHAR(100),
    IN p_business_domain VARCHAR(100),

    IN p_tax_number VARCHAR(100),
    IN p_billing_email VARCHAR(150),

    IN p_address_line_1 VARCHAR(255),
    IN p_address_line_2 VARCHAR(255),

    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),

    IN p_postal_code VARCHAR(20),
    IN p_billing_country_code CHAR(2)

)
BEGIN

    UPDATE tenants
    SET
        tenant_name = p_tenant_name,
        legal_name = p_legal_name,

        email = p_email,
        mobile = p_mobile,

        country_code = p_country_code,
        currency_code = p_currency_code,

        timezone = p_timezone,
        language_code = p_language_code,

        website_url = p_website_url,
        logo_url = p_logo_url,

        business_type = p_business_type,
        business_domain = p_business_domain,

        updated_at = NOW()

    WHERE id = p_tenant_id;

    INSERT INTO tenant_billing_profiles
    (
        tenant_id,
        tax_number,
        billing_email,

        address_line_1,
        address_line_2,

        city,
        state,

        postal_code,
        country_code
    )
    VALUES
    (
        p_tenant_id,
        p_tax_number,
        p_billing_email,

        p_address_line_1,
        p_address_line_2,

        p_city,
        p_state,

        p_postal_code,
        p_billing_country_code
    )
    ON DUPLICATE KEY UPDATE

        tax_number = VALUES(tax_number),
        billing_email = VALUES(billing_email),

        address_line_1 = VALUES(address_line_1),
        address_line_2 = VALUES(address_line_2),

        city = VALUES(city),
        state = VALUES(state),

        postal_code = VALUES(postal_code),

        country_code = VALUES(country_code);

    SELECT 'SUCCESS' AS status;

END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_unpublish_blog_post` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_unpublish_blog_post` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_unpublish_blog_post`(
    IN p_post_id BIGINT UNSIGNED,
    IN p_updated_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_posts
    SET status = 'DRAFT',
        published_at = NULL,
        published_by = NULL,
        updated_by = p_updated_by,
        updated_at = NOW()
    WHERE id = p_post_id;

    SELECT * FROM blog_posts WHERE id = p_post_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_update_blog_category` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_update_blog_category` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_update_blog_category`(
    IN p_category_id BIGINT UNSIGNED,
    IN p_title VARCHAR(150),
    IN p_slug VARCHAR(180),
    IN p_description VARCHAR(500),
    IN p_status VARCHAR(20),
    IN p_updated_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_categories
    SET title = p_title,
        slug = p_slug,
        description = p_description,
        status = p_status,
        updated_by = p_updated_by,
        updated_at = NOW()
    WHERE id = p_category_id;

    SELECT * FROM blog_categories WHERE id = p_category_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_update_blog_post` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_update_blog_post` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_update_blog_post`(
    IN p_post_id BIGINT UNSIGNED,
    IN p_category_id BIGINT UNSIGNED,
    IN p_title VARCHAR(255),
    IN p_slug VARCHAR(300),
    IN p_excerpt VARCHAR(1000),
    IN p_content_html LONGTEXT,
    IN p_featured_image_url VARCHAR(500),
    IN p_seo_title VARCHAR(255),
    IN p_seo_description VARCHAR(500),
    IN p_status VARCHAR(20),
    IN p_scheduled_at DATETIME,
    IN p_updated_by BIGINT UNSIGNED
)
BEGIN
    UPDATE blog_posts
    SET category_id = p_category_id,
        title = p_title,
        slug = p_slug,
        excerpt = p_excerpt,
        content_html = p_content_html,
        featured_image_url = p_featured_image_url,
        seo_title = p_seo_title,
        seo_description = p_seo_description,
        status = p_status,
        scheduled_at = p_scheduled_at,
        updated_by = p_updated_by,
        updated_at = NOW()
    WHERE id = p_post_id;

    SELECT * FROM blog_posts WHERE id = p_post_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_upsert_tenant_schedule_override` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_upsert_tenant_schedule_override` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_upsert_tenant_schedule_override`(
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

END sp_label */$$
DELIMITER ;

/* Procedure structure for procedure `sp_usage_get_billing_period` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_usage_get_billing_period` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_usage_get_billing_period`(
    IN p_usage_at DATETIME
)
BEGIN
    SELECT
        DATE_FORMAT(p_usage_at, '%Y-%m-01') AS period_start,
        LAST_DAY(p_usage_at) AS period_end;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_usage_get_counter` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_usage_get_counter` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_usage_get_counter`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_period_start DATE,
    IN p_period_end DATE
)
BEGIN
    SELECT *
    FROM usage_counters
    WHERE tenant_id = p_tenant_id
      AND subscription_id = p_subscription_id
      AND product_entity_id = p_product_entity_id
      AND period_start = p_period_start
      AND period_end = p_period_end
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_usage_get_events_by_reference` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_usage_get_events_by_reference` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_usage_get_events_by_reference`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_reference_type VARCHAR(50),
    IN p_reference_id VARCHAR(100)
)
BEGIN
    SELECT *
    FROM usage_events
    WHERE tenant_id = p_tenant_id
      AND reference_type = p_reference_type
      AND reference_id = p_reference_id
    ORDER BY usage_at DESC, id DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_usage_get_tenant_summary` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_usage_get_tenant_summary` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_usage_get_tenant_summary`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_period_start DATE,
    IN p_period_end DATE
)
BEGIN
    SELECT
        uc.tenant_id,
        uc.subscription_id,
        uc.product_id,
        uc.product_entity_id,
        pe.entity_code,
        pe.entity_name,
        uc.period_start,
        uc.period_end,
        uc.consumed_qty,
        uc.reversed_qty,
        uc.net_qty
    FROM usage_counters uc
    INNER JOIN product_entities pe ON pe.id = uc.product_entity_id
    WHERE uc.tenant_id = p_tenant_id
      AND uc.period_start = p_period_start
      AND uc.period_end = p_period_end
    ORDER BY pe.entity_code;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_usage_record_event` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_usage_record_event` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_usage_record_event`(
    IN p_event_id VARCHAR(100),
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_product_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_reference_type VARCHAR(50),
    IN p_reference_id VARCHAR(100),
    IN p_usage_qty DECIMAL(12,2),
    IN p_event_type VARCHAR(20),
    IN p_usage_at DATETIME,
    IN p_metadata_json JSON,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_period_start DATE;
    DECLARE v_period_end DATE;
    DECLARE v_existing_count INT DEFAULT 0;

    SET v_period_start = DATE_FORMAT(p_usage_at, '%Y-%m-01');
    SET v_period_end = LAST_DAY(p_usage_at);

    SELECT COUNT(*) INTO v_existing_count
    FROM usage_events
    WHERE event_id = p_event_id;

    IF v_existing_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Duplicate usage event_id.';
    END IF;

    START TRANSACTION;

    INSERT INTO usage_events (
        event_id,
        tenant_id,
        subscription_id,
        product_id,
        product_entity_id,
        reference_type,
        reference_id,
        usage_qty,
        event_type,
        usage_at,
        period_start,
        period_end,
        metadata_json,
        billing_status,
        created_by,
        created_at
    )
    VALUES (
        p_event_id,
        p_tenant_id,
        p_subscription_id,
        p_product_id,
        p_product_entity_id,
        p_reference_type,
        p_reference_id,
        p_usage_qty,
        p_event_type,
        p_usage_at,
        v_period_start,
        v_period_end,
        p_metadata_json,
        'PENDING',
        p_created_by,
        NOW()
    );

    INSERT INTO usage_counters (
        tenant_id,
        subscription_id,
        product_id,
        product_entity_id,
        period_start,
        period_end,
        consumed_qty,
        reversed_qty,
        net_qty,
        created_at,
        updated_at
    )
    VALUES (
        p_tenant_id,
        p_subscription_id,
        p_product_id,
        p_product_entity_id,
        v_period_start,
        v_period_end,
        CASE WHEN p_event_type = 'CONSUME' THEN p_usage_qty ELSE 0 END,
        CASE WHEN p_event_type = 'REVERSE' THEN p_usage_qty ELSE 0 END,
        CASE
            WHEN p_event_type = 'CONSUME' THEN p_usage_qty
            WHEN p_event_type = 'REVERSE' THEN -p_usage_qty
            ELSE 0
        END,
        NOW(),
        NOW()
    )
    ON DUPLICATE KEY UPDATE
        consumed_qty = consumed_qty + CASE WHEN p_event_type = 'CONSUME' THEN p_usage_qty ELSE 0 END,
        reversed_qty = reversed_qty + CASE WHEN p_event_type = 'REVERSE' THEN p_usage_qty ELSE 0 END,
        net_qty = net_qty + CASE
            WHEN p_event_type = 'CONSUME' THEN p_usage_qty
            WHEN p_event_type = 'REVERSE' THEN -p_usage_qty
            ELSE 0
        END,
        updated_at = NOW();

    COMMIT;

    SELECT *
    FROM usage_events
    WHERE event_id = p_event_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_user_assign_client` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_user_assign_client` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_user_assign_client`(
  IN p_user_id BIGINT,
  IN p_client_number VARCHAR(50),
  IN p_client_name VARCHAR(150),
  IN p_created_by BIGINT
)
BEGIN
  INSERT INTO user_client_mappings (
    user_id,
    client_number,
    client_name,
    created_by
  )
  VALUES (
    p_user_id,
    p_client_number,
    p_client_name,
    p_created_by
  )
  ON DUPLICATE KEY UPDATE
    client_name = VALUES(client_name);

  SELECT *
  FROM user_client_mappings
  WHERE user_id = p_user_id
    AND client_number = p_client_number
  LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_user_get_assigned_clients` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_user_get_assigned_clients` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_user_get_assigned_clients`(
  IN p_user_id BIGINT
)
BEGIN
  SELECT
    id,
    user_id,
    client_number,
    client_name,
    created_by,
    created_at
  FROM user_client_mappings
  WHERE user_id = p_user_id
  ORDER BY created_at DESC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_user_update_language` */

/*!50003 DROP PROCEDURE IF EXISTS  `sp_user_update_language` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_user_update_language`(
    IN user_id VARCHAR(150), IN _language VARCHAR(150) 
)
BEGIN
    
    update `users` set `language` = _language where `id` = user_id ;
    
    select '0' as 'id';
END */$$
DELIMITER ;

/* Procedure structure for procedure `upsert_catalog_flow` */

/*!50003 DROP PROCEDURE IF EXISTS  `upsert_catalog_flow` */;

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `upsert_catalog_flow`(
  IN  p_config_id   CHAR(36),
  IN  p_flow_id     CHAR(36),     -- NULL or empty string = create new
  IN  p_name        VARCHAR(255),
  IN  p_description TEXT,
  IN  p_is_default  TINYINT(1),
  IN  p_steps       JSON
)
BEGIN
  DECLARE v_flow_id       CHAR(36);
  DECLARE v_step_id       CHAR(36);
  DECLARE v_step_count    INT;
  DECLARE v_total_steps   INT;
  DECLARE v_i             INT DEFAULT 0;
  DECLARE v_step          JSON;
  DECLARE v_ff_count      INT;
  DECLARE v_j             INT;
  DECLARE v_ff            JSON;
  DECLARE v_has_fields    INT;

  -- ── Create or update the flow ──────────────────────────────
  IF p_flow_id IS NULL OR p_flow_id = '' THEN
    INSERT INTO catalog_customizer_flows
      (config_id, `name`, description, is_default)
    VALUES
      (p_config_id, p_name, p_description, p_is_default);
      
      set v_flow_id = LAST_INSERT_ID();
  ELSE
    SET v_flow_id = p_flow_id;
    UPDATE catalog_customizer_flows
    SET `name` = p_name,
        description = p_description,
        is_default = p_is_default,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = v_flow_id
      AND config_id = p_config_id;
  END IF;

  -- ── Unset other defaults if this is now default ────────────
  IF p_is_default = 1 THEN
    UPDATE catalog_customizer_flows
    SET is_default = 0
    WHERE config_id = p_config_id
      AND id != v_flow_id;
  END IF;

  -- ── Delete existing steps (clean replace) ─────────────────
  DELETE FROM catalog_customizer_steps WHERE flow_id = v_flow_id;

  -- ── Loop over p_steps JSON array ──────────────────────────
  SET v_total_steps = JSON_LENGTH(p_steps);
  SET v_i = 0;

  WHILE v_i < v_total_steps DO
    SET v_step = JSON_EXTRACT(p_steps, CONCAT('$[', v_i, ']'));

    INSERT INTO catalog_customizer_steps (
      flow_id, step_order, step_type, step_label,
      is_optional, display_config, capture_fields,
      url_params_to_next, show_summary_card, summary_fields
    ) VALUES (
      v_flow_id,
      CAST(JSON_UNQUOTE(JSON_EXTRACT(v_step, '$.step_order')) AS UNSIGNED),
      JSON_UNQUOTE(JSON_EXTRACT(v_step, '$.step_type')),
      JSON_UNQUOTE(JSON_EXTRACT(v_step, '$.step_label')),
      IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_step, '$.is_optional')) AS UNSIGNED), 0),
      IFNULL(JSON_EXTRACT(v_step, '$.display_config'), JSON_OBJECT()),
      IFNULL(JSON_EXTRACT(v_step, '$.capture_fields'), JSON_ARRAY()),
      IFNULL(JSON_EXTRACT(v_step, '$.url_params_to_next'), JSON_ARRAY()),
      IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_step, '$.show_summary_card')) AS UNSIGNED), 0),
      IFNULL(JSON_EXTRACT(v_step, '$.summary_fields'), JSON_ARRAY())
    );
    
    set v_step_id = last_insert_id();

    -- ── Insert form_fields if present ───────────────────────
    SET v_has_fields = JSON_LENGTH(JSON_EXTRACT(v_step, '$.form_fields'));

    IF v_has_fields IS NOT NULL AND v_has_fields > 0 THEN
      SET v_j = 0;
      SET v_ff_count = v_has_fields;

      WHILE v_j < v_ff_count DO
        SET v_ff = JSON_EXTRACT(v_step, CONCAT('$.form_fields[', v_j, ']'));

        INSERT INTO catalog_customizer_form_fields (
          step_id, field_key, field_label, field_type,
          placeholder, is_required, is_visible, field_order,
          default_value, validation_rules, `options`,
          section_label, section_icon, grid_cols, carry_in_url_param
        ) VALUES (
          v_step_id,
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.field_key')),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.field_label')),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.field_type')),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.placeholder')),
          IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.is_required')) AS UNSIGNED), 1),
          IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.is_visible')) AS UNSIGNED), 1),
          CAST(JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.field_order')) AS UNSIGNED),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.default_value')),
          IFNULL(JSON_EXTRACT(v_ff, '$.validation_rules'), JSON_OBJECT()),
          IFNULL(JSON_EXTRACT(v_ff, '$.options'), JSON_ARRAY()),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.section_label')),
          JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.section_icon')),
          IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.grid_cols')) AS UNSIGNED), 1),
          IFNULL(CAST(JSON_UNQUOTE(JSON_EXTRACT(v_ff, '$.carry_in_url_param')) AS UNSIGNED), 0)
        );

        SET v_j = v_j + 1;
      END WHILE;
    END IF;

    SET v_i = v_i + 1;
  END WHILE;

  -- ── Update total_steps count ───────────────────────────────
  SELECT COUNT(*) INTO v_step_count
  FROM catalog_customizer_steps WHERE flow_id = v_flow_id;

  UPDATE catalog_customizer_flows
  SET total_steps = v_step_count, updated_at = CURRENT_TIMESTAMP
  WHERE id = v_flow_id;

  SELECT v_flow_id AS 'flow_id';
END */$$
DELIMITER ;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
