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

/*Table structure for table `audit_logs` */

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
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `audit_logs` */

insert  into `audit_logs`(`id`,`tenant_id`,`user_id`,`event_name`,`entity_type`,`entity_id`,`payload_json`,`ip_address`,`created_at`) values 
(1,NULL,1,'auth.registered','USER','1','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-14 18:57:43'),
(2,NULL,1,'auth.logged_in','USER_SESSION','a4a9f526-9997-4303-b8ef-9f42541fcc2b','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-14 19:04:02'),
(3,NULL,1,'auth.logged_in','USER_SESSION','01574619-b89f-4242-afaa-9b9d88c2bbe5','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-14 19:22:48'),
(4,1,1,'tenant.created','TENANT','1','{\"tenantCode\": \"PRMOTO-B2B-001\", \"tenantName\": \"Astroraaga AI Solutions\"}','::ffff:127.0.0.1','2026-04-14 19:25:47'),
(5,NULL,1,'auth.logged_in','USER_SESSION','cc6e5513-1709-4e5a-ac54-7deef7a0139b','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 12:45:30'),
(6,NULL,1,'rbac.permission_created','PERMISSION','1','{\"permissionCode\": \"tenant.user.add\"}','::ffff:127.0.0.1','2026-04-15 12:45:59'),
(7,NULL,1,'rbac.role_created','ROLE','1','{\"roleCode\": \"TENANT_ADMIN\"}','::ffff:127.0.0.1','2026-04-15 12:46:12'),
(8,NULL,1,'rbac.permission_assigned_to_role','ROLE_PERMISSION','1','{\"roleId\": 1, \"permissionId\": 1}','::ffff:127.0.0.1','2026-04-15 12:46:32'),
(9,NULL,2,'auth.registered','USER','2','{\"email\": \"phpmysuhas@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 12:47:24'),
(10,1,1,'rbac.role_assigned_to_tenant_user','TENANT_USER_ROLE','1','{\"roleId\": 1, \"tenantId\": 1, \"tenantUserId\": 1}','::ffff:127.0.0.1','2026-04-15 12:48:57'),
(11,NULL,1,'auth.logged_in','USER_SESSION','d8c70a07-eec7-48d4-a4f7-f2d6ceab86b2','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 13:04:39'),
(12,NULL,1,'auth.logged_in','USER_SESSION','68784ec8-442d-48a1-9fe1-82bddf981016','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 13:05:19'),
(13,NULL,1,'catalog.product_created','PRODUCT','1','{\"productCode\": \"PRMOTO\", \"productName\": \"Prmoto\"}','::ffff:127.0.0.1','2026-04-15 13:06:07'),
(14,NULL,1,'catalog.product_entity_created','PRODUCT_ENTITY','1','{\"productId\": 1, \"entityCode\": \"MESSAGE\"}','::ffff:127.0.0.1','2026-04-15 13:07:04'),
(15,NULL,1,'catalog.feature_created','FEATURE','1','{\"productId\": 1, \"featureCode\": \"ADVANCED_AUTOMATION\"}','::ffff:127.0.0.1','2026-04-15 13:08:13'),
(16,NULL,1,'catalog.plan_created','PLAN','1','{\"planCode\": \"BASIC_MONTHLY\", \"planName\": \"Basic Monthly\"}','::ffff:127.0.0.1','2026-04-15 13:08:32'),
(17,NULL,1,'catalog.plan_product_attached','PLAN_PRODUCT','1','{\"planId\": 1, \"productId\": 1}','::ffff:127.0.0.1','2026-04-15 13:08:55'),
(18,NULL,1,'catalog.plan_feature_attached','PLAN_FEATURE','1','{\"planId\": 1, \"featureId\": 1}','::ffff:127.0.0.1','2026-04-15 13:09:40'),
(19,NULL,1,'catalog.plan_entitlement_added','PLAN_ENTITLEMENT','1','{\"planId\": 1, \"productEntityId\": 1}','::ffff:127.0.0.1','2026-04-15 13:10:05'),
(20,NULL,1,'catalog.pricing_slab_added','PLAN_PRICING_SLAB','1','{\"planId\": 1, \"slabTo\": 1000, \"slabFrom\": 501, \"productEntityId\": 1}','::ffff:127.0.0.1','2026-04-15 13:10:28'),
(21,NULL,1,'auth.logged_in','USER_SESSION','7433d5b0-5e5c-4d4c-8987-8f07506ace1d','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 13:44:33'),
(22,1,1,'subscription.created','SUBSCRIPTION','1','{\"planId\": 1, \"snapshotCount\": 3, \"subscriptionCode\": \"SUB-10001\"}','::ffff:127.0.0.1','2026-04-15 13:45:22'),
(23,NULL,1,'subscription.addon_added','SUBSCRIPTION_ADDON','1','{\"addonName\": \"Extra Marketing Module\", \"addonType\": \"MODULE\", \"subscriptionId\": 1}','::ffff:127.0.0.1','2026-04-15 13:46:46'),
(24,NULL,1,'subscription.addon_added','SUBSCRIPTION_ADDON','2','{\"addonName\": \"Extra Marketing Module\", \"addonType\": \"MODULE\", \"subscriptionId\": 1}','::ffff:127.0.0.1','2026-04-15 13:46:49'),
(25,NULL,1,'subscription.addon_added','SUBSCRIPTION_ADDON','3','{\"addonName\": \"Extra Message Quota\", \"addonType\": \"ENTITY_QUOTA\", \"subscriptionId\": 1}','::ffff:127.0.0.1','2026-04-15 13:47:19'),
(26,NULL,1,'auth.logged_in','USER_SESSION','a3aa195a-c68d-47c1-8c1e-a61a747f8b23','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 22:56:36'),
(27,NULL,3,'auth.registered','USER','3','{\"email\": \"ahpmysuhas@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 22:57:37'),
(28,NULL,1,'auth.logged_in','USER_SESSION','7a0dbc59-9ded-421f-90b8-4cd9e8f930ac','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-15 23:23:59'),
(29,NULL,4,'auth.registered','USER','4','{\"email\": \"grishkhanna13@gmail.com\"}','::ffff:127.0.0.1','2026-04-16 01:20:02'),
(30,NULL,4,'auth.logged_in','USER_SESSION','7b46f9ae-1149-4ae9-939b-c990fd076fcb','{\"email\": \"grishkhanna13@gmail.com\"}','::ffff:127.0.0.1','2026-04-16 01:20:08'),
(31,2,4,'tenant.created','TENANT','2','{\"tenantCode\": \"Promot-145-hb\", \"tenantName\": \"Intern\"}','::ffff:127.0.0.1','2026-04-16 01:20:44'),
(32,NULL,1,'auth.logged_in','USER_SESSION','d662355e-3779-46bd-b922-00652347efba','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-16 01:21:33'),
(33,NULL,4,'auth.logged_in','USER_SESSION','9bde6551-a3c1-4e00-a114-3eafabf100b3','{\"email\": \"grishkhanna13@gmail.com\"}','::ffff:127.0.0.1','2026-04-16 01:26:47'),
(34,NULL,1,'auth.logged_in','USER_SESSION','017d4b24-6584-4f97-b22f-941781e23460','{\"email\": \"suhassuryavanshi5979@gmail.com\"}','::ffff:127.0.0.1','2026-04-16 15:49:26'),
(35,1,1,'entitlement.override_created','ENTITLEMENT_OVERRIDE','1','{\"accessCode\": \"PRMOTO\", \"accessType\": \"PRODUCT\"}','::ffff:127.0.0.1','2026-04-16 15:51:24'),
(36,1,1,'entitlement.override_created','ENTITLEMENT_OVERRIDE','2','{\"accessCode\": \"MARKETING_CORE\", \"accessType\": \"MODULE\"}','::ffff:127.0.0.1','2026-04-16 15:51:47');

/*Table structure for table `entitlement_cache` */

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

/*Data for the table `entitlement_cache` */

/*Table structure for table `entitlement_overrides` */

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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `entitlement_overrides` */

insert  into `entitlement_overrides`(`id`,`tenant_id`,`subscription_id`,`access_type`,`access_code`,`is_enabled`,`included_qty`,`overage_allowed`,`hard_limit_enabled`,`starts_at`,`ends_at`,`reason`,`status`,`created_by`,`created_at`,`updated_at`) values 
(1,1,1,'PRODUCT','PRMOTO',1,0.00,0,0,'2026-04-16 00:00:00',NULL,'Manual product access override','ACTIVE',1,'2026-04-16 15:51:24','2026-04-16 15:51:24'),
(2,1,1,'MODULE','MARKETING_CORE',1,0.00,0,0,'2026-04-16 00:00:00',NULL,'Manual module enablement','ACTIVE',1,'2026-04-16 15:51:47','2026-04-16 15:51:47');

/*Table structure for table `features` */

CREATE TABLE `features` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `module_id` bigint(20) unsigned NOT NULL,
  `feature_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `feature_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_feature_code` (`product_id`,`feature_code`),
  UNIQUE KEY `uq_module_feature_code` (`module_id`,`feature_code`),
  CONSTRAINT `fk_features_module_id` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`),
  CONSTRAINT `fk_features_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `features` */

insert  into `features`(`id`,`product_id`,`module_id`,`feature_code`,`feature_name`,`description`,`status`,`created_at`,`updated_at`) values 
(1,1,1,'ADVANCED_AUTOMATION','Advanced Automation','Enable advanced workflow automation','ACTIVE','2026-04-15 13:08:13','2026-04-15 13:20:19');

/*Table structure for table `modules` */

CREATE TABLE `modules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `module_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_module_code` (`product_id`,`module_code`),
  CONSTRAINT `fk_modules_product_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `modules` */

insert  into `modules`(`id`,`product_id`,`module_code`,`module_name`,`description`,`status`,`created_at`,`updated_at`) values 
(1,1,'MARKETING_CORE','Marketing Core','Core WhatsApp marketing module','ACTIVE','2026-04-15 13:22:58','2026-04-15 13:22:58');

/*Table structure for table `outbox_events` */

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
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `outbox_events` */

insert  into `outbox_events`(`id`,`event_id`,`event_name`,`event_version`,`aggregate_type`,`aggregate_id`,`tenant_id`,`payload_json`,`headers_json`,`status`,`retry_count`,`available_at`,`processed_at`,`error_message`,`created_at`,`updated_at`) values 
(1,'803b9ea4-0a35-41c9-b8f0-303ba2e71f54','auth.registered.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"fullName\": \"Suhas Suryavanshi\"}','{}','FAILED',1,'2026-04-14 18:57:43',NULL,'\"[object Object]\" is not valid JSON','2026-04-14 18:57:43','2026-04-14 18:57:44'),
(2,'2ffe9bdb-067c-44f2-a939-eb193ce8c4d3','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"a4a9f526-9997-4303-b8ef-9f42541fcc2b\"}','{}','FAILED',1,'2026-04-14 19:04:02',NULL,'\"[object Object]\" is not valid JSON','2026-04-14 19:04:02','2026-04-14 19:04:05'),
(3,'5cd538f5-c107-4c2d-8026-6383f2a38483','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"01574619-b89f-4242-afaa-9b9d88c2bbe5\"}','{}','FAILED',1,'2026-04-14 19:22:48',NULL,'\"[object Object]\" is not valid JSON','2026-04-14 19:22:48','2026-04-14 19:22:51'),
(4,'30e4d143-fc2c-4a2e-93c0-f0cd5edf6166','tenant.created.v1',1,'TENANT','1',1,'{\"tenantId\": 1, \"tenantCode\": \"PRMOTO-B2B-001\", \"tenantName\": \"Astroraaga AI Solutions\", \"ownerUserId\": 1}','{}','FAILED',1,'2026-04-14 19:25:47',NULL,'\"[object Object]\" is not valid JSON','2026-04-14 19:25:47','2026-04-14 19:25:52'),
(5,'c8aca0d5-eb82-4d0d-9d15-141eeabc3799','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"cc6e5513-1709-4e5a-ac54-7deef7a0139b\"}','{}','FAILED',1,'2026-04-15 12:45:30',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 12:45:30','2026-04-15 12:45:33'),
(6,'881a399b-1103-49ec-94fb-49eecfae496b','rbac.permission_created.v1',1,'PERMISSION','1',NULL,'{\"permissionId\": 1, \"permissionCode\": \"tenant.user.add\"}','{}','FAILED',1,'2026-04-15 12:45:59',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 12:45:59','2026-04-15 12:46:03'),
(7,'3a71971f-6a2d-4c52-a214-622ac2ccb976','rbac.role_created.v1',1,'ROLE','1',NULL,'{\"roleId\": 1, \"roleCode\": \"TENANT_ADMIN\"}','{}','FAILED',1,'2026-04-15 12:46:12',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 12:46:12','2026-04-15 12:46:13'),
(8,'49a8cd63-a6d7-4af3-9787-8004fc1fafc9','auth.registered.v1',1,'USER','2',NULL,'{\"email\": \"phpmysuhas@gmail.com\", \"userId\": 2, \"fullName\": \"Suhas Suryavanshi\"}','{}','FAILED',1,'2026-04-15 12:47:24',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 12:47:24','2026-04-15 12:47:28'),
(9,'ada88170-efce-4a4c-9803-9e91f0405a97','rbac.role_assigned.v1',1,'TENANT_USER_ROLE','1',1,'{\"roleId\": 1, \"tenantId\": 1, \"tenantUserId\": 1}','{}','FAILED',1,'2026-04-15 12:48:57',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 12:48:57','2026-04-15 12:48:58'),
(10,'c96fce5d-8dd9-4445-8007-2bf482cd84bd','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"d8c70a07-eec7-48d4-a4f7-f2d6ceab86b2\"}','{}','FAILED',1,'2026-04-15 13:04:39',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:04:39','2026-04-15 13:04:43'),
(11,'ea148267-cec3-4273-9bcb-6a322be6be7d','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"68784ec8-442d-48a1-9fe1-82bddf981016\"}','{}','FAILED',1,'2026-04-15 13:05:19',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:05:19','2026-04-15 13:05:23'),
(12,'8fa29404-6658-4541-8f94-34002525b5b0','catalog.product_created.v1',1,'PRODUCT','1',NULL,'{\"productId\": 1, \"productCode\": \"PRMOTO\"}','{}','FAILED',1,'2026-04-15 13:06:07',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:06:07','2026-04-15 13:06:08'),
(13,'8f74eb7e-fd53-4415-bcf0-3fc10f81d05b','catalog.product_entity_created.v1',1,'PRODUCT_ENTITY','1',NULL,'{\"productId\": 1, \"entityCode\": \"MESSAGE\", \"productEntityId\": 1}','{}','FAILED',1,'2026-04-15 13:07:04',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:07:04','2026-04-15 13:07:08'),
(14,'a2b74c59-ed2b-4d53-a4bb-00b23b659ce2','catalog.feature_created.v1',1,'FEATURE','1',NULL,'{\"featureId\": 1, \"featureCode\": \"ADVANCED_AUTOMATION\"}','{}','FAILED',1,'2026-04-15 13:08:13',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:08:13','2026-04-15 13:08:18'),
(15,'13b2f9b7-a5f2-4aba-aa7d-a7a5b9b64d33','catalog.plan_created.v1',1,'PLAN','1',NULL,'{\"planId\": 1, \"planCode\": \"BASIC_MONTHLY\"}','{}','FAILED',1,'2026-04-15 13:08:32',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:08:32','2026-04-15 13:08:33'),
(16,'a9bc44af-d1e3-4cd8-9cc7-95a9b578f056','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"7433d5b0-5e5c-4d4c-8987-8f07506ace1d\"}','{}','FAILED',1,'2026-04-15 13:44:33',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:44:33','2026-04-15 13:44:35'),
(17,'1949fb15-61bb-4788-b18b-59c11c1a0aae','subscription.created.v1',1,'SUBSCRIPTION','1',1,'{\"planId\": 1, \"tenantId\": 1, \"subscriptionId\": 1}','{}','FAILED',1,'2026-04-15 13:45:22',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 13:45:22','2026-04-15 13:45:25'),
(18,'8693ac6b-e0fb-49f2-b95f-4b77f68f9f77','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"a3aa195a-c68d-47c1-8c1e-a61a747f8b23\"}','{}','FAILED',1,'2026-04-15 22:56:36',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 22:56:36','2026-04-15 22:56:40'),
(19,'b80ff496-e432-4781-a4b2-5409b79e3ec2','auth.registered.v1',1,'USER','3',NULL,'{\"email\": \"ahpmysuhas@gmail.com\", \"userId\": 3, \"fullName\": \"Suhas Suryavanshi\"}','{}','FAILED',1,'2026-04-15 22:57:37',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 22:57:37','2026-04-15 22:57:40'),
(20,'baddb877-4465-4c87-a7cf-b6290b873a94','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"7a0dbc59-9ded-421f-90b8-4cd9e8f930ac\"}','{}','FAILED',1,'2026-04-15 23:23:59',NULL,'\"[object Object]\" is not valid JSON','2026-04-15 23:23:59','2026-04-15 23:24:02'),
(21,'822c44e6-a783-49e5-ada1-08cd183fb194','auth.registered.v1',1,'USER','4',NULL,'{\"email\": \"grishkhanna13@gmail.com\", \"userId\": 4, \"fullName\": \"Girish Khanna\"}','{}','FAILED',1,'2026-04-16 01:20:02',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 01:20:02','2026-04-16 01:20:05'),
(22,'964de5b0-291a-4354-a944-4a8085841901','auth.logged_in.v1',1,'USER','4',NULL,'{\"email\": \"grishkhanna13@gmail.com\", \"userId\": 4, \"sessionUuid\": \"7b46f9ae-1149-4ae9-939b-c990fd076fcb\"}','{}','FAILED',1,'2026-04-16 01:20:08',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 01:20:08','2026-04-16 01:20:10'),
(23,'0389d751-c77a-43f4-b255-3524aba4c41c','tenant.created.v1',1,'TENANT','2',2,'{\"tenantId\": 2, \"tenantCode\": \"Promot-145-hb\", \"tenantName\": \"Intern\", \"ownerUserId\": 4}','{}','FAILED',1,'2026-04-16 01:20:44',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 01:20:44','2026-04-16 01:20:45'),
(24,'41b2e5b0-df1a-46c4-83f9-60b256be4b51','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"d662355e-3779-46bd-b922-00652347efba\"}','{}','FAILED',1,'2026-04-16 01:21:33',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 01:21:33','2026-04-16 01:21:35'),
(25,'2c7b20fd-72ca-4844-b7a4-e98e661a3518','auth.logged_in.v1',1,'USER','4',NULL,'{\"email\": \"grishkhanna13@gmail.com\", \"userId\": 4, \"sessionUuid\": \"9bde6551-a3c1-4e00-a114-3eafabf100b3\"}','{}','FAILED',1,'2026-04-16 01:26:47',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 01:26:47','2026-04-16 01:26:51'),
(26,'de31c058-26d4-4423-834d-0e5642d3b946','auth.logged_in.v1',1,'USER','1',NULL,'{\"email\": \"suhassuryavanshi5979@gmail.com\", \"userId\": 1, \"sessionUuid\": \"017d4b24-6584-4f97-b22f-941781e23460\"}','{}','FAILED',1,'2026-04-16 15:49:26',NULL,'\"[object Object]\" is not valid JSON','2026-04-16 15:49:26','2026-04-16 15:49:27');

/*Table structure for table `permissions` */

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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `permissions` */

insert  into `permissions`(`id`,`permission_code`,`permission_name`,`module_name`,`description`,`status`,`created_at`,`updated_at`) values 
(1,'tenant.user.add','Add Tenant User','TENANT','Allows adding users into tenant','ACTIVE','2026-04-15 12:45:59','2026-04-15 12:45:59'),
(2,'tenant.user.list','Get Tenant User List','TENANT','Allows adding users into tenant','ACTIVE','2026-04-15 12:45:59','2026-04-15 12:45:59');

/*Table structure for table `plan_entitlements` */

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

/*Data for the table `plan_entitlements` */

insert  into `plan_entitlements`(`id`,`plan_id`,`product_entity_id`,`included_qty`,`overage_allowed`,`hard_limit_enabled`,`created_at`,`updated_at`) values 
(1,1,1,500.00,1,0,'2026-04-15 13:10:05','2026-04-15 13:10:05');

/*Table structure for table `plan_features` */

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

/*Data for the table `plan_features` */

insert  into `plan_features`(`id`,`plan_id`,`feature_id`,`is_enabled`,`created_at`) values 
(1,1,1,1,'2026-04-15 13:09:40');

/*Table structure for table `plan_modules` */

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `plan_modules` */

/*Table structure for table `plan_pricing_slabs` */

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

/*Data for the table `plan_pricing_slabs` */

insert  into `plan_pricing_slabs`(`id`,`plan_id`,`product_entity_id`,`slab_from`,`slab_to`,`unit_price`,`currency_code`,`created_at`,`updated_at`) values 
(1,1,1,501,1000,0.8600,'INR','2026-04-15 13:10:28','2026-04-15 13:10:28');

/*Table structure for table `plan_products` */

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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `plan_products` */

insert  into `plan_products`(`id`,`plan_id`,`product_id`,`created_at`) values 
(1,1,1,'2026-04-15 13:08:55');

/*Table structure for table `plans` */

CREATE TABLE `plans` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `plan_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_cycle` enum('MONTHLY','QUARTERLY','YEARLY') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MONTHLY',
  `base_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('DRAFT','ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `plan_code` (`plan_code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `plans` */

insert  into `plans`(`id`,`plan_code`,`plan_name`,`billing_cycle`,`base_price`,`currency_code`,`description`,`status`,`created_at`,`updated_at`) values 
(1,'BASIC_MONTHLY','Basic Monthly','MONTHLY',999.00,'INR','Basic monthly subscription plan','ACTIVE','2026-04-15 13:08:32','2026-04-15 13:08:32');

/*Table structure for table `product_entities` */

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

/*Data for the table `product_entities` */

insert  into `product_entities`(`id`,`product_id`,`entity_code`,`entity_name`,`billing_type`,`reset_period`,`status`,`created_at`,`updated_at`) values 
(1,1,'MESSAGE','Message','QUOTA','MONTHLY','ACTIVE','2026-04-15 13:07:04','2026-04-15 13:07:04');

/*Table structure for table `products` */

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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `products` */

insert  into `products`(`id`,`product_code`,`product_name`,`description`,`status`,`created_at`,`updated_at`) values 
(1,'PRMOTO','Prmoto','WhatsApp marketing product','ACTIVE','2026-04-15 13:06:07','2026-04-15 13:06:07');

/*Table structure for table `role_permissions` */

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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `role_permissions` */

insert  into `role_permissions`(`id`,`role_id`,`permission_id`,`created_at`) values 
(1,1,1,'2026-04-15 12:46:32'),
(2,1,2,'2026-04-15 12:46:32');

/*Table structure for table `roles` */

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

/*Data for the table `roles` */

insert  into `roles`(`id`,`role_code`,`role_name`,`description`,`is_system_role`,`status`,`created_at`,`updated_at`) values 
(1,'TENANT_ADMIN','Tenant Admin','Tenant administrator role',1,'ACTIVE','2026-04-15 12:46:12','2026-04-15 12:46:12');

/*Table structure for table `subscription_addons` */

CREATE TABLE `subscription_addons` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `subscription_id` bigint(20) unsigned NOT NULL,
  `addon_type` enum('MODULE','FEATURE','ENTITY_QUOTA') COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `module_id` bigint(20) unsigned DEFAULT NULL,
  `feature_id` bigint(20) unsigned DEFAULT NULL,
  `product_entity_id` bigint(20) unsigned DEFAULT NULL,
  `addon_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `extra_qty` decimal(12,2) NOT NULL DEFAULT '0.00',
  `amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `starts_at` datetime NOT NULL,
  `ends_at` datetime DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `subscription_addons` */

insert  into `subscription_addons`(`id`,`subscription_id`,`addon_type`,`product_id`,`module_id`,`feature_id`,`product_entity_id`,`addon_name`,`extra_qty`,`amount`,`currency_code`,`status`,`starts_at`,`ends_at`,`created_by`,`created_at`,`updated_at`) values 
(1,1,'MODULE',1,1,NULL,NULL,'Extra Marketing Module',0.00,499.00,'INR','ACTIVE','2026-04-15 00:00:00','2026-05-14 23:59:59',1,'2026-04-15 13:46:46','2026-04-15 13:46:46'),
(2,1,'MODULE',1,1,NULL,NULL,'Extra Marketing Module',0.00,499.00,'INR','ACTIVE','2026-04-15 00:00:00','2026-05-14 23:59:59',1,'2026-04-15 13:46:49','2026-04-15 13:46:49'),
(3,1,'ENTITY_QUOTA',1,NULL,NULL,1,'Extra Message Quota',1000.00,860.00,'INR','ACTIVE','2026-04-15 00:00:00','2026-05-14 23:59:59',1,'2026-04-15 13:47:19','2026-04-15 13:47:19');

/*Table structure for table `subscription_entitlement_snapshots` */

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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `subscription_entitlement_snapshots` */

insert  into `subscription_entitlement_snapshots`(`id`,`subscription_id`,`tenant_id`,`plan_id`,`product_id`,`module_id`,`feature_id`,`product_entity_id`,`access_type`,`access_code`,`is_enabled`,`included_qty`,`overage_allowed`,`hard_limit_enabled`,`source_type`,`created_at`) values 
(1,1,1,1,1,NULL,NULL,NULL,'PRODUCT','PRMOTO',1,0.00,0,0,'PLAN','2026-04-15 13:45:21'),
(2,1,1,1,1,1,1,NULL,'FEATURE','ADVANCED_AUTOMATION',1,0.00,0,0,'PLAN','2026-04-15 13:45:22'),
(3,1,1,1,1,NULL,NULL,1,'ENTITY','MESSAGE',1,500.00,1,0,'PLAN','2026-04-15 13:45:22');

/*Table structure for table `subscription_status_history` */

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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `subscription_status_history` */

insert  into `subscription_status_history`(`id`,`subscription_id`,`old_status`,`new_status`,`remarks`,`changed_by`,`created_at`) values 
(1,1,NULL,'ACTIVE','Subscription created',1,'2026-04-15 13:45:21');

/*Table structure for table `subscriptions` */

CREATE TABLE `subscriptions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tenant_id` bigint(20) unsigned NOT NULL,
  `plan_id` bigint(20) unsigned NOT NULL,
  `subscription_code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('DRAFT','ACTIVE','CANCELED','EXPIRED','PAUSED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `billing_cycle` enum('MONTHLY','QUARTERLY','YEARLY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `starts_at` datetime NOT NULL,
  `ends_at` datetime DEFAULT NULL,
  `renews_at` datetime DEFAULT NULL,
  `canceled_at` datetime DEFAULT NULL,
  `cancel_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `subscription_code` (`subscription_code`),
  KEY `fk_subscriptions_plan_id` (`plan_id`),
  KEY `fk_subscriptions_created_by` (`created_by`),
  KEY `idx_subscriptions_tenant_status` (`tenant_id`,`status`),
  CONSTRAINT `fk_subscriptions_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_subscriptions_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`),
  CONSTRAINT `fk_subscriptions_tenant_id` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `subscriptions` */

insert  into `subscriptions`(`id`,`tenant_id`,`plan_id`,`subscription_code`,`status`,`billing_cycle`,`base_amount`,`currency_code`,`starts_at`,`ends_at`,`renews_at`,`canceled_at`,`cancel_reason`,`created_by`,`created_at`,`updated_at`) values 
(1,1,1,'SUB-10001','ACTIVE','MONTHLY',999.00,'INR','2026-04-15 00:00:00','2026-05-14 23:59:59','2026-05-15 00:00:00',NULL,NULL,1,'2026-04-15 13:45:21','2026-04-15 13:45:21');

/*Table structure for table `tenant_user_roles` */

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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `tenant_user_roles` */

insert  into `tenant_user_roles`(`id`,`tenant_id`,`tenant_user_id`,`role_id`,`assigned_by`,`created_at`) values 
(1,1,1,1,1,'2026-04-15 12:48:57');

/*Table structure for table `tenant_users` */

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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `tenant_users` */

insert  into `tenant_users`(`id`,`tenant_id`,`user_id`,`member_code`,`membership_status`,`is_owner`,`joined_at`,`created_at`,`updated_at`) values 
(1,1,1,'OWNER-1-1','ACTIVE',1,'2026-04-14 19:25:47','2026-04-14 19:25:47','2026-04-14 19:25:47'),
(2,2,4,'OWNER-2-4','ACTIVE',1,'2026-04-16 01:20:44','2026-04-16 01:20:44','2026-04-16 01:20:44');

/*Table structure for table `tenants` */

CREATE TABLE `tenants` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tenant_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `legal_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobile` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `prmoto_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_code` (`tenant_code`),
  KEY `fk_tenants_created_by` (`created_by`),
  CONSTRAINT `fk_tenants_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `tenants` */

insert  into `tenants`(`id`,`uuid`,`tenant_code`,`tenant_name`,`legal_name`,`email`,`mobile`,`status`,`created_by`,`created_at`,`updated_at`) values 
(1,'0a3564ab-76e9-4d8f-b5d8-8d3bd13e7be0','PRMOTO-B2B-001','Astroraaga AI Solutions','Astroraaga AI Solutions Private Limited','suhas.suryavanshi@astroraag.com','9168805979','ACTIVE',1,'2026-04-14 19:25:47','2026-04-14 19:25:47'),
(2,'56026293-69b9-497c-a249-0ab31cedbf1f','Promot-145-hb','Intern','Girish Khanna','grishkhanna13@gmail.com','07678610080','ACTIVE',4,'2026-04-16 01:20:44','2026-04-16 01:20:44');

/*Table structure for table `user_sessions` */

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
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `user_sessions` */

insert  into `user_sessions`(`id`,`session_uuid`,`user_id`,`access_token_hash`,`login_ip`,`user_agent`,`expires_at`,`last_activity_at`,`is_revoked`,`created_at`,`updated_at`) values 
(1,'a4a9f526-9997-4303-b8ef-9f42541fcc2b',1,'e104b9000464dedba6ae255bbb3ba00a3dddab2a4858b5a28c9497a95014a6af','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-15 19:04:02','2026-04-14 19:04:02',0,'2026-04-14 19:04:02','2026-04-14 19:04:02'),
(2,'01574619-b89f-4242-afaa-9b9d88c2bbe5',1,'1ac0d8b6cc610552eac4282f68b8fbe6cccfd37a8a085b829a1370a6cbf28d7c','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-15 19:22:48','2026-04-14 19:22:48',0,'2026-04-14 19:22:48','2026-04-14 19:22:48'),
(3,'cc6e5513-1709-4e5a-ac54-7deef7a0139b',1,'24a9b2091ffdf005fd4f8886ec85648bed3d07956eee298bfefd53bff0cd57f5','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-16 12:45:31','2026-04-15 12:45:30',0,'2026-04-15 12:45:30','2026-04-15 12:45:30'),
(4,'d8c70a07-eec7-48d4-a4f7-f2d6ceab86b2',1,'7a9143b85aa2dfe3286c5f8790fca30edf8f9f640aaa5dac4de8713c5e1c3ba6','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-16 13:04:40','2026-04-15 13:04:39',0,'2026-04-15 13:04:39','2026-04-15 13:04:39'),
(5,'68784ec8-442d-48a1-9fe1-82bddf981016',1,'988460dd4717222b7d4b0d390c844da4bb623d7f5d4f1fefd7d2fcd0ed4b1244','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-16 13:05:19','2026-04-15 13:05:19',0,'2026-04-15 13:05:19','2026-04-15 13:05:19'),
(6,'7433d5b0-5e5c-4d4c-8987-8f07506ace1d',1,'e7d8904605f8d7eb49580c6b88878a208e464655feb71412cfaabd5d1abeb4aa','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-16 13:44:33','2026-04-15 13:44:33',0,'2026-04-15 13:44:33','2026-04-15 13:44:33'),
(7,'a3aa195a-c68d-47c1-8c1e-a61a747f8b23',1,'027ae73cd5c5a3d4a85e08a1c4afdd6b32bcb1e5ad253744b67212de95f2bf7a','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-16 22:56:36','2026-04-15 22:56:36',0,'2026-04-15 22:56:36','2026-04-15 22:56:36'),
(8,'7a0dbc59-9ded-421f-90b8-4cd9e8f930ac',1,'5a6bf06696c3bf10437d3b8bd3cffc1f9671881ee6a05fe87563f9daf4198b90','::ffff:127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36','2026-04-16 23:23:59','2026-04-15 23:23:59',1,'2026-04-15 23:23:59','2026-04-16 00:09:35'),
(9,'7b46f9ae-1149-4ae9-939b-c990fd076fcb',4,'9c912ebe1e271f70f676e3aea4c8837b279da31b8a960817fd1bbbb5db29a3f1','::ffff:127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36','2026-04-17 01:20:08','2026-04-16 01:20:08',1,'2026-04-16 01:20:08','2026-04-16 01:21:17'),
(10,'d662355e-3779-46bd-b922-00652347efba',1,'bba9f1c87816e43ba03d5b3e1bdd6fd09f8a14910c87dc569bca324676761b34','::ffff:127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36','2026-04-17 01:21:33','2026-04-16 01:21:33',1,'2026-04-16 01:21:33','2026-04-16 01:26:33'),
(11,'9bde6551-a3c1-4e00-a114-3eafabf100b3',4,'2f21be97e4514db1c379c3a79a6554b24e0152f5dca59274ebd1fc4096a0d904','::ffff:127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36','2026-04-17 01:26:48','2026-04-16 01:26:47',0,'2026-04-16 01:26:47','2026-04-16 01:26:47'),
(12,'017d4b24-6584-4f97-b22f-941781e23460',1,'b83349b02848c488f120abb38c9dde4f228d2a6edc01cc607d5288b0875c497c','::ffff:127.0.0.1','PostmanRuntime/7.51.1','2026-04-17 15:49:27','2026-04-16 15:49:26',0,'2026-04-16 15:49:26','2026-04-16 15:49:26');

/*Table structure for table `users` */

CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','INACTIVE','BLOCKED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `email_verified` tinyint(1) NOT NULL DEFAULT '0',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*Data for the table `users` */

insert  into `users`(`id`,`uuid`,`full_name`,`email`,`mobile`,`password_hash`,`status`,`email_verified`,`last_login_at`,`created_at`,`updated_at`) values 
(1,'d223e696-d5bc-4840-883d-3a6604241315','Suhas Suryavanshi','suhassuryavanshi5979@gmail.com','9168805979','$2a$10$XhKUuPo.wA8rsfq4YTpzsO1GfzhLFlsfjy7fbhIim3mOlh6U2ZHUS','ACTIVE',0,'2026-04-16 15:49:26','2026-04-14 18:57:43','2026-04-16 15:49:26'),
(2,'bb140dbf-8331-4850-8de5-5cb10f47851b','Suhas Suryavanshi','phpmysuhas@gmail.com','9168805979','$2a$10$2w/XwqJzsloiOj3g7ThYL.jf0OMKlxyHS7xlpEOqmMES5RFAAeJwW','ACTIVE',0,NULL,'2026-04-15 12:47:24','2026-04-15 12:47:24'),
(3,'a53aad99-c307-4e9d-ab13-389bee7ff8f9','Suhas Suryavanshi','ahpmysuhas@gmail.com','9168805979','$2a$10$5eyK.VP40JJxoQQ7bMjo/.k74owHU0ZGEeZ48OJE/370h5QVbyAwG','ACTIVE',0,NULL,'2026-04-15 22:57:37','2026-04-15 22:57:37'),
(4,'51db34d4-40cd-49e5-86ab-7dcb02b4432f','Girish Khanna','grishkhanna13@gmail.com','07678610080','$2a$10$uYwgcR3FuSAiOt0RkYO9Sec8GJnAQjYqHiOrBrUuvdh9s6W6UDbP6','ACTIVE',0,'2026-04-16 01:26:47','2026-04-16 01:20:02','2026-04-16 01:26:47');

/* Procedure structure for procedure `sp_audit_log_insert` */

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

/* Procedure structure for procedure `sp_auth_get_user_by_email` */

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_user_by_email`(
    IN p_email VARCHAR(150)
)
BEGIN
    SELECT
        id,
        uuid,
        full_name,
        email,
        mobile,
        password_hash,
        status,
        email_verified,
        last_login_at,
        created_at
    FROM users
    WHERE email = p_email
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_get_user_by_id` */

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_get_user_by_id`(
    IN p_user_id BIGINT UNSIGNED
)
BEGIN
    SELECT
        id,
        uuid,
        full_name,
        email,
        mobile,
        status,
        email_verified,
        last_login_at,
        created_at
    FROM users
    WHERE id = p_user_id
    LIMIT 1;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_auth_logout_session` */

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

/* Procedure structure for procedure `sp_auth_register_user` */

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_auth_register_user`(
    IN p_uuid CHAR(36),
    IN p_full_name VARCHAR(150),
    IN p_email VARCHAR(150),
    IN p_mobile VARCHAR(20),
    IN p_password_hash VARCHAR(255)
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
        uuid,
        full_name,
        email,
        mobile,
        password_hash,
        status,
        email_verified,
        created_at,
        updated_at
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
        NOW()
    );

    SELECT
        id,
        uuid,
        full_name,
        email,
        mobile,
        status,
        email_verified,
        created_at
    FROM users
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_catalog_add_plan_entitlement` */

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

/* Procedure structure for procedure `sp_catalog_attach_feature_to_plan` */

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

/* Procedure structure for procedure `sp_catalog_create_feature` */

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

/* Procedure structure for procedure `sp_entitlement_create_override` */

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
        status,
        starts_at,
        ends_at
    FROM subscription_addons
    WHERE subscription_id = p_subscription_id
      AND status = 'ACTIVE'
      AND starts_at <= NOW()
      AND (ends_at IS NULL OR ends_at >= NOW())
    ORDER BY id ASC;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_entitlement_get_active_overrides` */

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

/* Procedure structure for procedure `sp_outbox_insert_event` */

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

/* Procedure structure for procedure `sp_rbac_assign_permission_to_role` */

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

/* Procedure structure for procedure `sp_subscription_add_addon` */

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_add_addon`(
    IN p_subscription_id BIGINT UNSIGNED,
    IN p_addon_type VARCHAR(30),
    IN p_product_id BIGINT UNSIGNED,
    IN p_module_id BIGINT UNSIGNED,
    IN p_feature_id BIGINT UNSIGNED,
    IN p_product_entity_id BIGINT UNSIGNED,
    IN p_addon_name VARCHAR(150),
    IN p_extra_qty DECIMAL(12,2),
    IN p_amount DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_starts_at DATETIME,
    IN p_ends_at DATETIME,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    INSERT INTO subscription_addons (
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
        status,
        starts_at,
        ends_at,
        created_by,
        created_at,
        updated_at
    )
    VALUES (
        p_subscription_id,
        p_addon_type,
        p_product_id,
        p_module_id,
        p_feature_id,
        p_product_entity_id,
        p_addon_name,
        p_extra_qty,
        p_amount,
        p_currency_code,
        'ACTIVE',
        p_starts_at,
        p_ends_at,
        p_created_by,
        NOW(),
        NOW()
    );

    SELECT *
    FROM subscription_addons
    WHERE id = LAST_INSERT_ID();
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_cancel` */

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

DELIMITER $$

/*!50003 CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_subscription_create`(
    IN p_tenant_id BIGINT UNSIGNED,
    IN p_plan_id BIGINT UNSIGNED,
    IN p_subscription_code VARCHAR(100),
    IN p_billing_cycle VARCHAR(20),
    IN p_base_amount DECIMAL(12,2),
    IN p_currency_code VARCHAR(10),
    IN p_starts_at DATETIME,
    IN p_ends_at DATETIME,
    IN p_renews_at DATETIME,
    IN p_created_by BIGINT UNSIGNED
)
BEGIN
    DECLARE v_subscription_id BIGINT UNSIGNED;
    DECLARE v_active_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_active_count
    FROM subscriptions
    WHERE tenant_id = p_tenant_id
      AND status = 'ACTIVE';

    IF v_active_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tenant already has an active subscription.';
    END IF;

    START TRANSACTION;

    INSERT INTO subscriptions (
        tenant_id,
        plan_id,
        subscription_code,
        status,
        billing_cycle,
        base_amount,
        currency_code,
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
        p_billing_cycle,
        p_base_amount,
        p_currency_code,
        p_starts_at,
        p_ends_at,
        p_renews_at,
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

    COMMIT;

    SELECT *
    FROM subscriptions
    WHERE id = v_subscription_id;
END */$$
DELIMITER ;

/* Procedure structure for procedure `sp_subscription_generate_snapshot` */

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

/* Procedure structure for procedure `sp_subscription_get_active_by_tenant` */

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

/* Procedure structure for procedure `sp_tenant_add_user` */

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

/* Procedure structure for procedure `sp_tenant_create` */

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

/* Procedure structure for procedure `sp_tenant_get_tenant_user_by_user_id` */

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

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
