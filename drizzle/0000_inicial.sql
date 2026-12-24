CREATE TABLE `audit_logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned,
	`user_id` bigint unsigned,
	`action` varchar(64) NOT NULL,
	`entity` varchar(32),
	`entity_id` bigint unsigned,
	`details` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clinic_batch_study_file` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`batch_studies_id` bigint unsigned NOT NULL,
	`file_name` varchar(255) NOT NULL,
	`patient_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
	`patient_name` varchar(255) NOT NULL,
	`studies_by_file` int NOT NULL DEFAULT 0,
	`status` enum('pending','fail','complete') NOT NULL DEFAULT 'pending',
	`already_registered` boolean NOT NULL DEFAULT false,
	`errors_message` text,
	`source_paths` json NOT NULL DEFAULT (json_array()),
	`orthanc_uids` json NOT NULL DEFAULT (json_array()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clinic_batch_study_file_id` PRIMARY KEY(`id`),
	CONSTRAINT `batch_files_patient` UNIQUE(`batch_studies_id`,`patient_id`)
);
--> statement-breakpoint
CREATE TABLE `clinic_batch_studies` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`uuid` char(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`status` enum('pending','processing','fail','complete') NOT NULL DEFAULT 'pending',
	`files` int NOT NULL DEFAULT 0,
	`error_message` text,
	`notified_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clinic_batch_studies_id` PRIMARY KEY(`id`),
	CONSTRAINT `batches_clinic_id` UNIQUE(`clinic_id`,`id`),
	CONSTRAINT `batches_clinic_uuid` UNIQUE(`clinic_id`,`uuid`)
);
--> statement-breakpoint
CREATE TABLE `clinics` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` varchar(255) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clinics_id` PRIMARY KEY(`id`),
	CONSTRAINT `clinics_user_id_unique` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `doctors` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `doctors_id` PRIMARY KEY(`id`),
	CONSTRAINT `doctors_user_id_unique` UNIQUE(`user_id`),
	CONSTRAINT `doctors_clinic_id` UNIQUE(`clinic_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `user_notification` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`type` enum('info','warning','error') NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`readed` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_notification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `studies_orthanc` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`study_id` bigint unsigned NOT NULL,
	`uid` varchar(64) NOT NULL,
	`external_study_id` varchar(255) NOT NULL DEFAULT '',
	`institution_name` varchar(255),
	`referring_physician_name` varchar(255),
	`requested_procedure_description` varchar(255),
	`requesting_physician` varchar(255),
	`study_date` varchar(255),
	`study_description` varchar(255) NOT NULL DEFAULT '',
	`study_instance_uid` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `studies_orthanc_id` PRIMARY KEY(`id`),
	CONSTRAINT `studies_orthanc_uid_unique` UNIQUE(`uid`),
	CONSTRAINT `studies_orthanc_study_instance_uid_unique` UNIQUE(`study_instance_uid`)
);
--> statement-breakpoint
CREATE TABLE `doctor_report_templates` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`name` varchar(255) NOT NULL,
	`content` mediumtext NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `doctor_report_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` char(64) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`remember` boolean NOT NULL DEFAULT false,
	`last_activity` timestamp NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `studies` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`doctor_id` bigint unsigned,
	`priority` int NOT NULL DEFAULT 0,
	`patient_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
	`patient_name` varchar(255) NOT NULL,
	`modality` varchar(255) NOT NULL DEFAULT '',
	`type` varchar(255),
	`status` enum('unassigned','uninformed','informed','incidence','rejected') NOT NULL DEFAULT 'unassigned',
	`birth_date` date,
	`sex` varchar(16) NOT NULL DEFAULT '',
	`max_resolution_date` timestamp,
	`deleting_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `studies_id` PRIMARY KEY(`id`),
	CONSTRAINT `studies_clinic_id` UNIQUE(`clinic_id`,`id`),
	CONSTRAINT `studies_clinic_patient` UNIQUE(`clinic_id`,`patient_id`)
);
--> statement-breakpoint
CREATE TABLE `study_clinic_history_attachment` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`study_clinic_history_id` bigint unsigned NOT NULL,
	`name` varchar(255) NOT NULL,
	`file_path` varchar(255) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_clinic_history_attachment_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_deletions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`study_id` bigint unsigned NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`doctor_id` bigint unsigned,
	`status` varchar(32),
	`deleted_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_deletions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_clinic_history` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`study_id` bigint unsigned NOT NULL,
	`description` text NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_clinic_history_id` PRIMARY KEY(`id`),
	CONSTRAINT `study_clinic_history_study_id_unique` UNIQUE(`study_id`),
	CONSTRAINT `history_clinic_id` UNIQUE(`clinic_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `study_incidences` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`study_id` bigint unsigned NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`message` text NOT NULL,
	`read_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_incidences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_reports` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`clinic_id` bigint unsigned NOT NULL,
	`doctor_id` bigint unsigned NOT NULL,
	`study_id` bigint unsigned NOT NULL,
	`content` mediumtext NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `study_reports_study_id_unique` UNIQUE(`study_id`)
);
--> statement-breakpoint
CREATE TABLE `user_email_verifications` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`hash` char(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_email_verifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_verifications_hash_unique` UNIQUE(`hash`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`first_name` varchar(255) NOT NULL,
	`last_name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`role` enum('admin','medico') NOT NULL,
	`email_verified_at` timestamp,
	`password` varchar(255) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `clinic_batch_study_file` ADD CONSTRAINT `batch_files_batch_fk` FOREIGN KEY (`clinic_id`,`batch_studies_id`) REFERENCES `clinic_batch_studies`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `clinic_batch_studies` ADD CONSTRAINT `clinic_batch_studies_clinic_id_clinics_id_fk` FOREIGN KEY (`clinic_id`) REFERENCES `clinics`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `clinics` ADD CONSTRAINT `clinics_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doctors` ADD CONSTRAINT `doctors_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doctors` ADD CONSTRAINT `doctors_clinic_id_clinics_id_fk` FOREIGN KEY (`clinic_id`) REFERENCES `clinics`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_notification` ADD CONSTRAINT `user_notification_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studies_orthanc` ADD CONSTRAINT `orthanc_study_fk` FOREIGN KEY (`clinic_id`,`study_id`) REFERENCES `studies`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doctor_report_templates` ADD CONSTRAINT `doctor_report_templates_clinic_id_clinics_id_fk` FOREIGN KEY (`clinic_id`) REFERENCES `clinics`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studies` ADD CONSTRAINT `studies_clinic_id_clinics_id_fk` FOREIGN KEY (`clinic_id`) REFERENCES `clinics`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studies` ADD CONSTRAINT `studies_doctor_fk` FOREIGN KEY (`clinic_id`,`doctor_id`) REFERENCES `doctors`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_clinic_history_attachment` ADD CONSTRAINT `attachment_history_fk` FOREIGN KEY (`clinic_id`,`study_clinic_history_id`) REFERENCES `study_clinic_history`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_clinic_history` ADD CONSTRAINT `history_study_fk` FOREIGN KEY (`clinic_id`,`study_id`) REFERENCES `studies`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_incidences` ADD CONSTRAINT `study_incidences_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_incidences` ADD CONSTRAINT `incidences_study_fk` FOREIGN KEY (`clinic_id`,`study_id`) REFERENCES `studies`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_reports` ADD CONSTRAINT `reports_study_fk` FOREIGN KEY (`clinic_id`,`study_id`) REFERENCES `studies`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_reports` ADD CONSTRAINT `reports_doctor_fk` FOREIGN KEY (`clinic_id`,`doctor_id`) REFERENCES `doctors`(`clinic_id`,`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_email_verifications` ADD CONSTRAINT `user_email_verifications_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_clinic` ON `audit_logs` (`clinic_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `batches_created` ON `clinic_batch_studies` (`clinic_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `notifications_user` ON `user_notification` (`user_id`,`id`);--> statement-breakpoint
CREATE INDEX `orthanc_study` ON `studies_orthanc` (`clinic_id`,`study_id`);--> statement-breakpoint
CREATE INDEX `sessions_user` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires` ON `sessions` (`expires_at`);--> statement-breakpoint
CREATE INDEX `studies_clinic_status` ON `studies` (`clinic_id`,`status`);--> statement-breakpoint
CREATE INDEX `deletions_clinic` ON `study_deletions` (`clinic_id`);--> statement-breakpoint
CREATE INDEX `tokens_user` ON `user_email_verifications` (`user_id`);