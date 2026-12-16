DROP TABLE `action_logs`;--> statement-breakpoint
DROP TABLE `admin_sessions`;--> statement-breakpoint
DROP TABLE `buttons`;--> statement-breakpoint
DROP TABLE `devices`;--> statement-breakpoint
DROP TABLE `library_items`;--> statement-breakpoint
DROP TABLE `pages`;--> statement-breakpoint
-- O PIN e a revisão do deck local deixam de existir: a conta e o deck agora são da nuvem.
DELETE FROM `settings`;
