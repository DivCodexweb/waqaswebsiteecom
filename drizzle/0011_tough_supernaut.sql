CREATE TABLE `hunttome` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_name` text NOT NULL,
	`description` text,
	`first_name` text NOT NULL,
	`company_name` text,
	`country` text DEFAULT 'Pakistan' NOT NULL,
	`address` text NOT NULL,
	`address_two` text,
	`town` text DEFAULT 'N/A' NOT NULL,
	`phone` text NOT NULL,
	`whatsapp` text NOT NULL,
	`email` text DEFAULT 'no-email@example.com' NOT NULL,
	`notes` text,
	`quantity` integer DEFAULT 1 NOT NULL,
	`image` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
DROP TABLE `blog_items`;