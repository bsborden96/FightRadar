CREATE TABLE `fan_discord_codes` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_discord_links` (
	`member` text PRIMARY KEY NOT NULL,
	`discord_id` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fan_discord_links_discord_id_unique` ON `fan_discord_links` (`discord_id`);