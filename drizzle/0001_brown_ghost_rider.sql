CREATE TABLE `fan_accounts` (
	`member` text PRIMARY KEY NOT NULL,
	`provider_id` text NOT NULL,
	`handle` text NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`avatar` text,
	`favorites` text DEFAULT '[]' NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`suspended` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fan_accounts_provider_id_unique` ON `fan_accounts` (`provider_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `fan_accounts_handle_unique` ON `fan_accounts` (`handle`);--> statement-breakpoint
CREATE TABLE `fan_league_members` (
	`league` text NOT NULL,
	`member` text NOT NULL,
	`joined` integer NOT NULL,
	PRIMARY KEY(`league`, `member`)
);
--> statement-breakpoint
CREATE TABLE `fan_leagues` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`invite` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fan_leagues_invite_unique` ON `fan_leagues` (`invite`);--> statement-breakpoint
CREATE TABLE `fan_login_codes` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`provider_id` text NOT NULL,
	`state` text NOT NULL,
	`admin` integer DEFAULT 0 NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`channel` text NOT NULL,
	`body` text NOT NULL,
	`created` integer NOT NULL,
	`hidden` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fan_posts_channel` ON `fan_posts` (`channel`,`created`);--> statement-breakpoint
CREATE INDEX `fan_posts_member` ON `fan_posts` (`member`,`created`);--> statement-breakpoint
CREATE TABLE `fan_relations` (
	`source` text NOT NULL,
	`target` text NOT NULL,
	`kind` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`source`, `target`, `kind`)
);
--> statement-breakpoint
CREATE INDEX `fan_relations_target` ON `fan_relations` (`target`);--> statement-breakpoint
CREATE TABLE `fan_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`reporter` text NOT NULL,
	`post` text NOT NULL,
	`reason` text NOT NULL,
	`created` integer NOT NULL,
	`status` text DEFAULT 'open' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fan_reports_status` ON `fan_reports` (`status`,`created`);--> statement-breakpoint
CREATE UNIQUE INDEX `fan_reports_unique` ON `fan_reports` (`reporter`,`post`);--> statement-breakpoint
CREATE TABLE `fan_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fan_sessions_member` ON `fan_sessions` (`member`);