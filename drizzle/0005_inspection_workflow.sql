-- Inspection workflow (DigiQM pattern, original RDx): road segments,
-- crust provision vs progress, layer-wise photo checklist.
CREATE TABLE IF NOT EXISTS `road_segments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`projectId` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`roadName` varchar(200),
	`chainageFrom` varchar(60),
	`chainageTo` varchar(60),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `road_segments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `crust_provisions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`segmentId` int NOT NULL,
	`layer` varchar(40) NOT NULL,
	`designThicknessMm` int,
	`designWidthM` double,
	`remarks` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `crust_provisions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `inspection_checks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`segmentId` int NOT NULL,
	`layer` varchar(40) NOT NULL,
	`checkDate` varchar(20) NOT NULL,
	`item` varchar(120) NOT NULL,
	`result` enum('Pass','Fail','N/A') NOT NULL DEFAULT 'Pass',
	`measuredValue` varchar(60),
	`unit` varchar(20),
	`remarks` text,
	`photos` json NOT NULL DEFAULT ('[]'),
	`checkedBy` varchar(120),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inspection_checks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `road_segments_projectId_idx` ON `road_segments` (`projectId`);
--> statement-breakpoint
CREATE INDEX `crust_provisions_segmentId_idx` ON `crust_provisions` (`segmentId`);
--> statement-breakpoint
CREATE INDEX `inspection_checks_segmentId_idx` ON `inspection_checks` (`segmentId`);
