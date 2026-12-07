-- Consumption statements (RA bill format) — replaces material calculation history
CREATE TABLE IF NOT EXISTS `consumption_statements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` varchar(20) NOT NULL,
	`raBillNo` varchar(60) NOT NULL,
	`rows` json NOT NULL,
	`norms` json NOT NULL,
	`royaltyRates` json NOT NULL,
	`remarks` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `consumption_statements_id` PRIMARY KEY(`id`)
);
