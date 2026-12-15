-- Introduces challenges with an archive. Existing data becomes challenge 1:
-- the period settings move to `challenges`, teams get a challenge,
-- and users.team_id becomes a row in `team_members`.
-- Foreign keys are switched off by the migrator (see db/index.ts) while tables are rebuilt.
CREATE TABLE `challenges` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`max_team_size` integer NOT NULL,
	`entry_locked` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
INSERT INTO `challenges` (`id`, `name`, `start_date`, `end_date`, `max_team_size`, `entry_locked`)
SELECT 1, 'Stappenchallenge ' || substr(`start_date`, 1, 4), `start_date`, `end_date`, `max_team_size`, `entry_locked`
FROM `settings` WHERE `id` = 1;
--> statement-breakpoint
INSERT INTO `challenges` (`id`, `name`, `start_date`, `end_date`, `max_team_size`, `entry_locked`)
SELECT 1, 'Stappenchallenge ' || strftime('%Y', 'now'), date('now'), date('now', '+27 days'), 5, 0
WHERE NOT EXISTS (SELECT 1 FROM `challenges`) AND EXISTS (SELECT 1 FROM `teams`);
--> statement-breakpoint
CREATE TABLE `__new_teams` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`challenge_id` integer NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`challenge_id`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_teams` (`id`, `challenge_id`, `name`, `created_at`)
SELECT `id`, 1, `name`, `created_at` FROM `teams`;
--> statement-breakpoint
DROP TABLE `teams`;
--> statement-breakpoint
ALTER TABLE `__new_teams` RENAME TO `teams`;
--> statement-breakpoint
CREATE UNIQUE INDEX `teams_challenge_name_unique` ON `teams` (`challenge_id`,`name`);
--> statement-breakpoint
CREATE TABLE `team_members` (
	`challenge_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`team_id` integer NOT NULL,
	PRIMARY KEY(`challenge_id`, `user_id`),
	FOREIGN KEY (`challenge_id`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `team_members` (`challenge_id`, `user_id`, `team_id`)
SELECT 1, `id`, `team_id` FROM `users` WHERE `team_id` IS NOT NULL;
--> statement-breakpoint
CREATE TABLE `__new_users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`is_admin` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_users` (`id`, `name`, `email`, `password_hash`, `is_admin`, `created_at`)
SELECT `id`, `name`, `email`, `password_hash`, `is_admin`, `created_at` FROM `users`;
--> statement-breakpoint
DROP TABLE `users`;
--> statement-breakpoint
ALTER TABLE `__new_users` RENAME TO `users`;
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);
--> statement-breakpoint
ALTER TABLE `settings` DROP COLUMN `max_team_size`;
--> statement-breakpoint
ALTER TABLE `settings` DROP COLUMN `start_date`;
--> statement-breakpoint
ALTER TABLE `settings` DROP COLUMN `end_date`;
--> statement-breakpoint
ALTER TABLE `settings` DROP COLUMN `entry_locked`;
