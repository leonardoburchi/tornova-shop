CREATE TABLE `account` (
	`id` varchar(36) NOT NULL,
	`account_id` varchar(255) NOT NULL,
	`provider_id` varchar(64) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp,
	`refresh_token_expires_at` timestamp,
	`scope` text,
	`password` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `address` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` enum('billing','shipping') NOT NULL,
	`name` varchar(255) NOT NULL,
	`company` varchar(255),
	`vat_number` varchar(32),
	`tax_code` varchar(32),
	`sdi_code` varchar(16),
	`pec` varchar(255),
	`street` varchar(255) NOT NULL,
	`street2` varchar(255),
	`city` varchar(128) NOT NULL,
	`zip` varchar(16) NOT NULL,
	`province` varchar(64),
	`country` varchar(2) NOT NULL,
	`phone` varchar(32),
	`is_default` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `address_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `board` (
	`id` varchar(64) NOT NULL,
	`entitlement` varchar(64) NOT NULL,
	`version` varchar(32) NOT NULL,
	`manifest` json NOT NULL,
	`zip_path` varchar(512) NOT NULL,
	`signature_ok` boolean NOT NULL DEFAULT false,
	`keygen_release_id` varchar(36),
	`published_at` timestamp,
	`product_id` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `board_id` PRIMARY KEY(`id`),
	CONSTRAINT `board_entitlement_idx` UNIQUE(`entitlement`)
);
--> statement-breakpoint
CREATE TABLE `job` (
	`id` varchar(36) NOT NULL,
	`type` varchar(64) NOT NULL,
	`payload` json NOT NULL,
	`status` enum('queued','running','done','failed') NOT NULL DEFAULT 'queued',
	`attempts` int NOT NULL DEFAULT 0,
	`last_error` text,
	`run_after` timestamp NOT NULL DEFAULT (now()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `job_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `license` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36),
	`keygen_license_id` varchar(36) NOT NULL,
	`key_masked` varchar(64),
	`product_name` varchar(128) NOT NULL,
	`keygen_policy_id` varchar(36),
	`status` enum('active','expiring','expired','suspended') NOT NULL DEFAULT 'active',
	`expires_at` datetime,
	`machines_used` int NOT NULL DEFAULT 0,
	`machines_max` int,
	`entitlements` json,
	`synced_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `license_id` PRIMARY KEY(`id`),
	CONSTRAINT `license_keygen_idx` UNIQUE(`keygen_license_id`)
);
--> statement-breakpoint
CREATE TABLE `license_event` (
	`id` varchar(36) NOT NULL,
	`license_id` varchar(36) NOT NULL,
	`type` enum('created','renewed','entitlement_granted','entitlement_revoked','machine_reset','suspended','note') NOT NULL,
	`order_id` varchar(36),
	`actor` varchar(128) NOT NULL,
	`payload` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `license_event_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order` (
	`id` varchar(36) NOT NULL,
	`number` varchar(32) NOT NULL,
	`user_id` varchar(36),
	`email` varchar(255) NOT NULL,
	`locale` enum('it','en') NOT NULL DEFAULT 'it',
	`status` enum('pending','paid','fulfilled','shipped','cancelled','refunded') NOT NULL DEFAULT 'pending',
	`currency` varchar(3) NOT NULL DEFAULT 'EUR',
	`subtotal_cents` int NOT NULL,
	`vat_cents` int NOT NULL,
	`shipping_cents` int NOT NULL DEFAULT 0,
	`total_cents` int NOT NULL,
	`vat_mode` enum('it','oss','reverse_charge','export') NOT NULL,
	`vat_note` varchar(255),
	`billing` json NOT NULL,
	`shipping` json,
	`stripe_session_id` varchar(255),
	`stripe_payment_intent_id` varchar(255),
	`invoice_number` varchar(32),
	`invoiced_at` datetime,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `order_id` PRIMARY KEY(`id`),
	CONSTRAINT `order_number_idx` UNIQUE(`number`)
);
--> statement-breakpoint
CREATE TABLE `order_line` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`variant_id` varchar(36),
	`kind` enum('software','board','hardware','bundle') NOT NULL,
	`description` varchar(255) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`unit_price_cents` int NOT NULL,
	`vat_rate` int NOT NULL,
	`target_license_id` varchar(36),
	`meta` json,
	CONSTRAINT `order_line_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `product` (
	`id` varchar(36) NOT NULL,
	`kind` enum('software','board','hardware','bundle') NOT NULL,
	`slug` varchar(128) NOT NULL,
	`sku` varchar(64),
	`status` enum('draft','listed','hidden','archived') NOT NULL DEFAULT 'draft',
	`collection` varchar(64),
	`sort` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `product_id` PRIMARY KEY(`id`),
	CONSTRAINT `product_slug_idx` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `product_media` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`role` enum('cover','gallery','icon','video') NOT NULL,
	`path` varchar(512) NOT NULL,
	`alt` json,
	`sort` int NOT NULL DEFAULT 0,
	CONSTRAINT `product_media_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `product_translation` (
	`product_id` varchar(36) NOT NULL,
	`locale` enum('it','en') NOT NULL,
	`name` varchar(255) NOT NULL,
	`tagline` varchar(255),
	`short_description` text,
	`description` text,
	`highlights` json,
	`faq` json,
	`seo_title` varchar(255),
	`seo_description` varchar(512),
	`slug` varchar(128),
	CONSTRAINT `product_translation_product_id_locale_pk` PRIMARY KEY(`product_id`,`locale`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL,
	`token` varchar(255) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`ip_address` varchar(64),
	`user_agent` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_idx` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `shipment` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`carrier` varchar(64) NOT NULL,
	`tracking` varchar(128),
	`shipped_at` timestamp,
	`delivered_at` timestamp,
	CONSTRAINT `shipment_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`locale` enum('it','en') NOT NULL DEFAULT 'it',
	`keygen_user_id` varchar(36),
	`role` enum('customer','staff','admin') NOT NULL DEFAULT 'customer',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_idx` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `variant` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`sku` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`price_cents` int NOT NULL,
	`currency` varchar(3) NOT NULL DEFAULT 'EUR',
	`compare_at_cents` int,
	`active` boolean NOT NULL DEFAULT true,
	`keygen_policy_id` varchar(36),
	`keygen_product_id` varchar(36),
	`duration_months` int,
	`entitlements` json,
	`board_id` varchar(64),
	`board_entitlement` varchar(64),
	`stock` int,
	`weight_grams` int,
	`hs_code` varchar(16),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `variant_id` PRIMARY KEY(`id`),
	CONSTRAINT `variant_sku_idx` UNIQUE(`sku`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_event` (
	`id` varchar(36) NOT NULL,
	`provider` enum('stripe','keygen') NOT NULL,
	`event_id` varchar(255) NOT NULL,
	`type` varchar(128) NOT NULL,
	`payload` json NOT NULL,
	`received_at` timestamp NOT NULL DEFAULT (now()),
	`processed_at` timestamp,
	CONSTRAINT `webhook_event_id` PRIMARY KEY(`id`),
	CONSTRAINT `webhook_event_idx` UNIQUE(`provider`,`event_id`)
);
--> statement-breakpoint
CREATE INDEX `account_user_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `address_user_idx` ON `address` (`user_id`);--> statement-breakpoint
CREATE INDEX `job_status_idx` ON `job` (`status`,`run_after`);--> statement-breakpoint
CREATE INDEX `license_user_idx` ON `license` (`user_id`);--> statement-breakpoint
CREATE INDEX `license_event_license_idx` ON `license_event` (`license_id`);--> statement-breakpoint
CREATE INDEX `order_user_idx` ON `order` (`user_id`);--> statement-breakpoint
CREATE INDEX `order_status_idx` ON `order` (`status`);--> statement-breakpoint
CREATE INDEX `order_line_order_idx` ON `order_line` (`order_id`);--> statement-breakpoint
CREATE INDEX `product_kind_idx` ON `product` (`kind`);--> statement-breakpoint
CREATE INDEX `product_media_product_idx` ON `product_media` (`product_id`);--> statement-breakpoint
CREATE INDEX `session_user_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `shipment_order_idx` ON `shipment` (`order_id`);--> statement-breakpoint
CREATE INDEX `variant_product_idx` ON `variant` (`product_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);