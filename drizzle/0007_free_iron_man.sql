CREATE TABLE `fr_provider_budget` (
	`day` text NOT NULL,
	`provider` text NOT NULL,
	`used` integer NOT NULL,
	PRIMARY KEY(`day`, `provider`)
);
--> statement-breakpoint
CREATE TABLE `fr_security_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`operation` text NOT NULL,
	`target` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fr_security_audit_created` ON `fr_security_audit` (`created`);--> statement-breakpoint
CREATE TABLE `fr_security_metrics` (
	`day` text NOT NULL,
	`route` text NOT NULL,
	`kind` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `route`, `kind`)
);
