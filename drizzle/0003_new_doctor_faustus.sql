CREATE TABLE `fan_discord_app` (
	`id` integer PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`public_key` text NOT NULL,
	`name` text NOT NULL,
	`ready` integer DEFAULT 0 NOT NULL,
	`updated` integer NOT NULL
);
