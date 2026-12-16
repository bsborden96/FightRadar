CREATE TABLE `fan_discord_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_discord_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`target` text NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`created` integer NOT NULL,
	`sent` integer,
	`attempts` integer DEFAULT 0 NOT NULL,
	`retry_after` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_discord_personal_alerts` (
	`member` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_discord_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`bot_cipher` text,
	`odds_cipher` text,
	`last_run` integer,
	`last_status` text,
	`lock_until` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_discord_subscriptions` (
	`guild` text PRIMARY KEY NOT NULL,
	`channel` text NOT NULL,
	`sport` text NOT NULL,
	`created` integer NOT NULL
);
