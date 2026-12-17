CREATE TABLE `fan_bug_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`created` integer NOT NULL,
	`status` text DEFAULT 'open' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fan_bug_reports_member` ON `fan_bug_reports` (`member`,`created`);--> statement-breakpoint
CREATE INDEX `fan_bug_reports_status` ON `fan_bug_reports` (`status`,`created`);--> statement-breakpoint
CREATE TABLE `fan_daily_activity` (
	`member` text NOT NULL,
	`day` text NOT NULL,
	PRIMARY KEY(`member`, `day`)
);
--> statement-breakpoint
CREATE INDEX `fan_daily_activity_day` ON `fan_daily_activity` (`day`);--> statement-breakpoint
CREATE TABLE `fan_notification_reads` (
	`member` text PRIMARY KEY NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
