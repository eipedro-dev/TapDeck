CREATE TABLE `activity_outbox` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entry_json` text NOT NULL
);
