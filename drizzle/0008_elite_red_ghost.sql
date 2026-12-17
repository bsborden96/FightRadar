CREATE TABLE `fr_deleted_accounts` (
	`provider_hash` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`deleted_at` integer NOT NULL,
	`avatar_key` text
);
