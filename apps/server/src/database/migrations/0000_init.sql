CREATE TABLE `action_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`device_id` text,
	`button_id` text,
	`button_label` text NOT NULL,
	`action_type` text NOT NULL,
	`ok` integer NOT NULL,
	`error_code` text,
	`duration_ms` integer,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `action_logs_at` ON `action_logs` (`at`);--> statement-breakpoint
CREATE TABLE `admin_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `buttons` (
	`id` text PRIMARY KEY NOT NULL,
	`page_id` text NOT NULL,
	`row` integer NOT NULL,
	`col` integer NOT NULL,
	`label` text NOT NULL,
	`icon_kind` text NOT NULL,
	`icon_ref` text NOT NULL,
	`color` text NOT NULL,
	`gradient` integer DEFAULT false NOT NULL,
	`label_color` text,
	`action_json` text NOT NULL,
	`library_key` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `buttons_cell` ON `buttons` (`page_id`,`row`,`col`);--> statement-breakpoint
CREATE TABLE `devices` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_seen_at` integer,
	`revoked_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `devices_token_hash_unique` ON `devices` (`token_hash`);--> statement-breakpoint
CREATE TABLE `library_items` (
	`key` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`icon_kind` text NOT NULL,
	`icon_ref` text NOT NULL,
	`color` text NOT NULL,
	`gradient` integer DEFAULT false NOT NULL,
	`label_color` text,
	`action_json` text,
	`template` text,
	`custom` integer NOT NULL,
	`favorite` integer DEFAULT false NOT NULL,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`rows` integer NOT NULL,
	`cols` integer NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
