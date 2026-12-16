CREATE TABLE `fan_cards` (
	`member` text NOT NULL,
	`bout` text NOT NULL,
	`season` integer NOT NULL,
	`rounds` text NOT NULL,
	`judge_matches` integer DEFAULT 0 NOT NULL,
	`judge_compared` integer DEFAULT 0 NOT NULL,
	`updated` integer NOT NULL,
	PRIMARY KEY(`member`, `bout`)
);
--> statement-breakpoint
CREATE INDEX `fan_cards_bout` ON `fan_cards` (`bout`);--> statement-breakpoint
CREATE TABLE `fan_members` (
	`id` text PRIMARY KEY NOT NULL,
	`secret_hash` text NOT NULL,
	`name` text NOT NULL,
	`joined` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_picks` (
	`member` text NOT NULL,
	`bout` text NOT NULL,
	`season` integer NOT NULL,
	`winner` text NOT NULL,
	`method` text NOT NULL,
	`round` integer,
	`points` integer,
	`created` integer NOT NULL,
	PRIMARY KEY(`member`, `bout`)
);
--> statement-breakpoint
CREATE INDEX `fan_picks_season` ON `fan_picks` (`season`);