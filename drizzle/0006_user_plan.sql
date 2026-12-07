ALTER TABLE `users` ADD COLUMN `plan` enum('free','pro') NOT NULL DEFAULT 'free';
