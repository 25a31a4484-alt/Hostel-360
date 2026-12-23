-- =====================================================================
-- HOSTEL 360 - Centralized Multi-Hostel Management Platform
-- Relational MySQL Schema: hostel360_db (16 Core Tables)
-- Compatible with MySQL 8.0+ / MariaDB 10.4+ (XAMPP & phpMyAdmin)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `hostel360_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `hostel360_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. users (authentication data separated from student/warden profiles)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('union_leader','warden','student') NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `reset_token_hash` VARCHAR(255) NULL,
  `reset_expires_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB;

-- 2. hostels (10 connected hostels)
CREATE TABLE IF NOT EXISTS `hostels` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(16) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `hostel_type` ENUM('Men','Women','Co-Ed Postgraduate') NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `zone` VARCHAR(80) NOT NULL,
  `capacity` INT UNSIGNED NOT NULL DEFAULT 0,
  `occupied` INT UNSIGNED NOT NULL DEFAULT 0,
  `monthly_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `facilities` TEXT NULL,
  `food_plan` VARCHAR(255) NULL,
  `status` ENUM('Active','Maintenance','Inactive') NOT NULL DEFAULT 'Active',
  `description` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. wardens
CREATE TABLE IF NOT EXISTS `wardens` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL UNIQUE,
  `hostel_id` INT UNSIGNED NOT NULL,
  `phone` VARCHAR(32) NOT NULL,
  `office_hours` VARCHAR(80) NOT NULL DEFAULT '9:00 AM - 6:00 PM',
  `joined_at` DATE NOT NULL,
  `last_activity_at` DATETIME NULL,
  CONSTRAINT `fk_wardens_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_wardens_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. rooms
CREATE TABLE IF NOT EXISTS `rooms` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `hostel_id` INT UNSIGNED NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `floor_number` INT NOT NULL DEFAULT 1,
  `capacity` TINYINT UNSIGNED NOT NULL,
  `occupied` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `room_type` ENUM('Single','Twin Sharing','Triple Sharing','Quad') NOT NULL,
  `monthly_rent` DECIMAL(10,2) NOT NULL,
  `status` ENUM('Available','Full','Maintenance') NOT NULL DEFAULT 'Available',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_hostel_room` (`hostel_id`, `room_number`),
  CONSTRAINT `fk_rooms_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_room_occupancy` CHECK (`occupied` <= `capacity`)
) ENGINE=InnoDB;

-- 5. students (globally unique & permanent Student ID)
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `permanent_student_id` VARCHAR(32) NOT NULL UNIQUE,
  `user_id` INT UNSIGNED NOT NULL UNIQUE,
  `current_hostel_id` INT UNSIGNED NULL,
  `current_room_id` INT UNSIGNED NULL,
  `phone` VARCHAR(32) NOT NULL,
  `emergency_contact_name` VARCHAR(150) NOT NULL,
  `emergency_contact_phone` VARCHAR(32) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `year_of_study` VARCHAR(40) NOT NULL,
  `date_of_birth` DATE NULL,
  `home_city` VARCHAR(100) NULL,
  `photo_path` VARCHAR(255) NULL,
  `verification_token` VARCHAR(64) NOT NULL UNIQUE,
  `joining_date` DATE NOT NULL,
  `status` ENUM('Active','Inactive','Graduated') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_students_hostel` (`current_hostel_id`),
  CONSTRAINT `fk_students_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_students_hostel` FOREIGN KEY (`current_hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_students_room` FOREIGN KEY (`current_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. student_hostel_history (never deleted; preserves full transfer chronology)
CREATE TABLE IF NOT EXISTS `student_hostel_history` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `permanent_student_id` VARCHAR(32) NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `joining_date` DATE NOT NULL,
  `leaving_date` DATE NULL,
  `transfer_reason` TEXT NULL,
  `approved_by_user_id` INT UNSIGNED NULL,
  `status` ENUM('Active','Transferred','Completed') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_history_student` (`permanent_student_id`, `status`),
  CONSTRAINT `fk_history_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_history_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_history_approver` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. joining_requests
CREATE TABLE IF NOT EXISTS `joining_requests` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(32) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `year_of_study` VARCHAR(40) NOT NULL,
  `preferred_hostel_id` INT UNSIGNED NOT NULL,
  `emergency_contact_name` VARCHAR(150) NOT NULL,
  `emergency_contact_phone` VARCHAR(32) NOT NULL,
  `document_path` VARCHAR(255) NULL,
  `statement` TEXT NULL,
  `status` ENUM('Pending','Under Review','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  `reviewed_by_user_id` INT UNSIGNED NULL,
  `remarks` TEXT NULL,
  `generated_student_id` VARCHAR(32) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_joining_email` (`email`),
  CONSTRAINT `fk_joining_hostel` FOREIGN KEY (`preferred_hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_joining_reviewer` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 8. transfer_requests
CREATE TABLE IF NOT EXISTS `transfer_requests` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `permanent_student_id` VARCHAR(32) NOT NULL,
  `source_hostel_id` INT UNSIGNED NOT NULL,
  `destination_hostel_id` INT UNSIGNED NOT NULL,
  `allocated_room_id` INT UNSIGNED NULL,
  `reason` TEXT NOT NULL,
  `status` ENUM('Pending','Under Review','Approved','Rejected','Completed') NOT NULL DEFAULT 'Pending',
  `reviewed_by_user_id` INT UNSIGNED NULL,
  `remarks` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_transfer_dest` (`destination_hostel_id`, `status`),
  CONSTRAINT `fk_transfer_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_transfer_source` FOREIGN KEY (`source_hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_transfer_dest` FOREIGN KEY (`destination_hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_transfer_room` FOREIGN KEY (`allocated_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfer_reviewer` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 9. complaints
CREATE TABLE IF NOT EXISTS `complaints` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `category` ENUM('Food','Cleanliness','Maintenance','Facilities','Security','Other') NOT NULL,
  `priority` ENUM('Low','Medium','High','Urgent') NOT NULL DEFAULT 'Medium',
  `description` TEXT NOT NULL,
  `attachment_path` VARCHAR(255) NULL,
  `status` ENUM('Pending','In Progress','Escalated','Resolved') NOT NULL DEFAULT 'Pending',
  `warden_remarks` TEXT NULL,
  `ai_classified` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_complaints_hostel` (`hostel_id`, `status`),
  CONSTRAINT `fk_complaints_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_complaints_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. payments
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `billing_month` VARCHAR(40) NOT NULL,
  `fee_type` ENUM('Hostel Fee','Mess Fee','Maintenance','Security Deposit') NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `due_date` DATE NOT NULL,
  `paid_date` DATE NULL,
  `payment_method` ENUM('UPI','Bank Transfer','Card','Counter Cash') NULL,
  `status` ENUM('Paid','Pending','Overdue') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_payments_hostel` (`hostel_id`, `status`),
  CONSTRAINT `fk_payments_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_payments_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 11. payment_receipts
CREATE TABLE IF NOT EXISTS `payment_receipts` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `payment_id` INT UNSIGNED NOT NULL UNIQUE,
  `receipt_number` VARCHAR(40) NOT NULL UNIQUE,
  `issued_by_user_id` INT UNSIGNED NULL,
  `issued_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_receipt_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_receipt_user` FOREIGN KEY (`issued_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. reviews
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `food_rating` TINYINT UNSIGNED NOT NULL,
  `cleanliness_rating` TINYINT UNSIGNED NOT NULL,
  `facility_rating` TINYINT UNSIGNED NOT NULL,
  `comment` TEXT NOT NULL,
  `warden_response` TEXT NULL,
  `responded_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_reviews_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_reviews_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 13. notifications
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `target_role` ENUM('union_leader','warden','student','all') NOT NULL,
  `target_user_id` INT UNSIGNED NULL,
  `target_hostel_id` INT UNSIGNED NULL,
  `category` ENUM('Transfer','Joining','Complaint','Payment','Announcement') NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_notif_user` (`target_user_id`, `is_read`)
) ENGINE=InnoDB;

-- 14. announcements
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `hostel_id` INT UNSIGNED NULL COMMENT 'NULL means all 10 hostels',
  `author_user_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `body` TEXT NOT NULL,
  `priority` ENUM('Standard','Important') NOT NULL DEFAULT 'Standard',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_announcements_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_announcements_author` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 15. activity_logs
CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `actor_user_id` INT UNSIGNED NULL,
  `actor_role` VARCHAR(32) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_ref` VARCHAR(64) NOT NULL,
  `details` TEXT NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_logs_created` (`created_at`)
) ENGINE=InnoDB;

-- 16. system_settings
CREATE TABLE IF NOT EXISTS `system_settings` (
  `setting_key` VARCHAR(100) PRIMARY KEY,
  `setting_value` TEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- CLEARLY MARKED DEMO SEED DATA (DO NOT USE DEFAULT PASSWORDS IN PROD)
-- Sample password hashes below are generated for demo password: ChangeMe@360
-- Run php-backend/scripts/seed_passwords.php after import to set real bcrypt hashes.
-- =====================================================================

INSERT INTO `hostels` (`code`,`name`,`hostel_type`,`location`,`zone`,`capacity`,`occupied`,`monthly_fee`,`facilities`,`food_plan`,`status`,`description`) VALUES
('H01','Emerald Residency','Women','North Campus Avenue, Block A','North Campus',120,102,6800.00,'Wi-Fi,Study Hall,24/7 Security,Laundry,Solar Hot Water,Gym','Veg & Non-Veg 4-Meal Mess','Active','Flagship northern residence with silent reading rooms.'),
('H02','Sapphire Hall','Men','Engineering Quad, Road 2','Central Campus',140,126,6500.00,'Wi-Fi,Indoor Sports,CCTV,Power Backup,Bike Parking','South & North Indian Mess','Active','Adjacent to engineering labs with twin/triple rooms.'),
('H03','Cedar Scholars House','Co-Ed Postgraduate','Research Park Lane, Sector 3','Research Zone',90,74,8200.00,'Single Rooms,Wi-Fi,Conference Pod,Security,Kitchenette','Optional Flexible Meal Plan','Active','Quiet residence for postgraduate scholars.'),
('H04','Lotus Courtyard Hostel','Women','East Garden Street, Block D','East Campus',110,94,6400.00,'Wi-Fi,Clinic Access,Security,Solar Hot Water,Reading Room','Regional Balanced Veg Mess','Active','Courtyard residence near campus health clinic.'),
('H05','Vanguard Men''s Hostel','Men','Stadium Bypass Road','South Campus',150,138,6000.00,'Gym,Volleyball Court,Wi-Fi,CCTV,Power Backup','High-Protein Sports Mess','Active','Preferred by athletes near the sports complex.'),
('H06','Horizon International Wing','Co-Ed Postgraduate','Global Plaza, Gate 4','West Campus',80,62,9500.00,'AC Rooms,Wi-Fi,Laundry,Lounge,Elevator','Continental & Indian Buffet','Active','AC wing for exchange scholars and fellows.'),
('H07','Banyan Heritage Hall','Men','Old Library Road, Block G','Central Campus',100,86,5800.00,'Library Access,Wi-Fi,Common TV,Bike Stand','Home-Style Mess','Active','Classic residence steps from the main library.'),
('H08','Aurora Women''s Block','Women','Science Park Avenue','North Campus',115,108,7000.00,'Wi-Fi,Biometric Entry,Study Hall,Elevator,Gym','Multi-Cuisine Diet Desk Mess','Active','Modern science-zone women''s block.'),
('H09','Summit Annex Hostel','Men','Tech Corridor, East Gate','East Campus',130,97,6300.00,'Wi-Fi,Co-Working Desk,Security,Laundry,Power Backup','3-Meal Dining + Evening Tea','Active','Built for computer science and maker students.'),
('H10','Willow Grove Residence','Women','Lakeside Drive, Sector 10','West Campus',105,81,6700.00,'Lakeside Garden,Wi-Fi,Yoga Studio,Study Hall','Fresh Produce Mess','Active','Calm lakeside residence with yoga studio.');

-- 1 Union Leader + 10 Wardens (replace placeholder hashes via seed_passwords.php before production)
INSERT INTO `users` (`email`,`password_hash`,`role`,`full_name`) VALUES
('admin@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','union_leader','Dr. Rameshwar Iyer'),
('warden.emerald@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Dr. Kavitha Nair'),
('warden.sapphire@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Mr. Rajesh Menon'),
('warden.cedar@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Dr. Arvind Subramanian'),
('warden.lotus@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Ms. Meera Krishnan'),
('warden.vanguard@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Mr. Sandeep Kulkarni'),
('warden.horizon@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Dr. Farah Siddiqui'),
('warden.banyan@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Mr. Prakash Deshmukh'),
('warden.aurora@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Mrs. Priya Raghavan'),
('warden.summit@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Mr. Vikramaditya Rao'),
('warden.willow@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','warden','Dr. Anjali Verma'),
('aaliya.student@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','student','Aaliya Thakhseen'),
('rohan.kumar@hostel360.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','student','Rohan Kulkarni');

INSERT INTO `wardens` (`user_id`,`hostel_id`,`phone`,`joined_at`) VALUES
(2,1,'+91 98401 10001','2022-07-01'),
(3,2,'+91 98401 10002','2021-07-01'),
(4,3,'+91 98401 10003','2022-07-01'),
(5,4,'+91 98401 10004','2023-07-01'),
(6,5,'+91 98401 10005','2021-07-01'),
(7,6,'+91 98401 10006','2024-07-01'),
(8,7,'+91 98401 10007','2022-07-01'),
(9,8,'+91 98401 10008','2023-07-01'),
(10,9,'+91 98401 10009','2024-07-01'),
(11,10,'+91 98401 10010','2023-07-01');

INSERT INTO `rooms` (`hostel_id`,`room_number`,`floor_number`,`capacity`,`occupied`,`room_type`,`monthly_rent`,`status`) VALUES
(1,'A-101',1,2,2,'Twin Sharing',6800.00,'Full'),
(1,'A-102',1,2,1,'Twin Sharing',6800.00,'Available'),
(2,'S-203',2,3,2,'Triple Sharing',6000.00,'Available'),
(3,'C-301',3,1,1,'Single',8200.00,'Full'),
(4,'L-105',1,2,1,'Twin Sharing',6400.00,'Available'),
(9,'SM-304',3,2,1,'Twin Sharing',6300.00,'Available');

INSERT INTO `students` (`permanent_student_id`,`user_id`,`current_hostel_id`,`current_room_id`,`phone`,`emergency_contact_name`,`emergency_contact_phone`,`department`,`year_of_study`,`verification_token`,`joining_date`,`status`) VALUES
('H360-2024-0001',12,1,2,'+91 98765 21001','Khadar Meeran','+91 98765 11001','Computer Science & Engineering','3rd Year','VRF-7F9A-2024-0001','2024-08-12','Active'),
('H360-2024-0002',13,2,3,'+91 98765 21002','Sunil Kulkarni','+91 98765 11002','Mechanical Engineering','3rd Year','VRF-3C2B-2024-0002','2024-08-14','Active');

INSERT INTO `student_hostel_history` (`student_id`,`permanent_student_id`,`hostel_id`,`room_number`,`joining_date`,`leaving_date`,`transfer_reason`,`approved_by_user_id`,`status`) VALUES
(1,'H360-2024-0001',4,'L-201','2024-08-12','2025-07-31','Closer to Computer Science lab block.',2,'Transferred'),
(1,'H360-2024-0001',1,'A-102','2025-08-01',NULL,'Approved inter-hostel transfer.',2,'Active'),
(2,'H360-2024-0002',2,'S-203','2024-08-14',NULL,'Initial admission.',3,'Active');

INSERT INTO `joining_requests` (`full_name`,`email`,`password_hash`,`phone`,`department`,`year_of_study`,`preferred_hostel_id`,`emergency_contact_name`,`emergency_contact_phone`,`document_path`,`statement`,`status`) VALUES
('Niharika Sharma','niharika.s@university.demo','$2y$10$REPLACE_WITH_PASSWORD_HASH_VIA_SETUP_SCRIPT','+91 98220 44110','Electrical Engineering','1st Year',1,'Rajiv Sharma','+91 98220 44111','uploads/demo_admission.pdf','Seeking quiet north campus wing.','Pending');

INSERT INTO `complaints` (`student_id`,`hostel_id`,`room_number`,`title`,`category`,`priority`,`description`,`status`,`warden_remarks`) VALUES
(1,1,'A-102','Wi-Fi signal drops in East Wing after 9 PM','Facilities','High','Corridor router disconnects during evening lectures.','In Progress','Technician scheduled AP update.'),
(2,2,'S-203','Hot water tap leaking in second floor washroom','Maintenance','Medium','Steady leak near basin 2.','Escalated','Escalated to central plumbing desk.');

INSERT INTO `system_settings` (`setting_key`,`setting_value`) VALUES
('network_name','HOSTEL 360'),
('academic_year','2026-2027'),
('id_prefix','H360'),
('support_email','helpdesk@hostel360.demo'),
('transfer_cooldown_days','30');

SET FOREIGN_KEY_CHECKS = 1;
