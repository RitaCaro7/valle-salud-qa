ALTER TABLE `accounts` ADD `surname` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `username` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `country` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `identification_number` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `age` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `dependents` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `phone` text;--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_username_unique` ON `accounts` (`username`);