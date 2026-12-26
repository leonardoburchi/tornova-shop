ALTER TABLE `license` ADD `order_line_id` varchar(36);--> statement-breakpoint
ALTER TABLE `license` ADD CONSTRAINT `license_order_line_idx` UNIQUE(`order_line_id`);