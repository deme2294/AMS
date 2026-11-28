-- ========================================================
-- AMS Enterprise Multi-Branch Salon Database Migration
-- Version: 002_enterprise_multi_branch.sql
-- Goal: Transform single-location AMS into Multi-Branch Enterprise
-- Safety: Preserves all existing records, backward-compatible defaults
-- ========================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------
-- 1. Table structure for `branches`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `branches` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `branch_name` VARCHAR(150) NOT NULL,
  `branch_code` VARCHAR(50) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `email` VARCHAR(100) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `city` VARCHAR(100) DEFAULT 'Addis Ababa',
  `is_main_branch` TINYINT(1) DEFAULT 0,
  `status` ENUM('active', 'inactive') DEFAULT 'active',
  `opening_time` TIME DEFAULT '08:00:00',
  `closing_time` TIME DEFAULT '20:00:00',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `branch_code_unique` (`branch_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Seed Default Branches if not already present
INSERT INTO `branches` (`id`, `branch_name`, `branch_code`, `phone`, `email`, `address`, `city`, `is_main_branch`, `status`, `opening_time`, `closing_time`)
VALUES
  (1, 'Main Branch / Headquarters', 'BR-HQ-001', '+251 911 234567', 'hq@salonams.com', 'Bole Atlas Road, Building 4A', 'Addis Ababa', 1, 'active', '08:00:00', '21:00:00'),
  (2, 'Bole Medhanealem Luxury Lounge', 'BR-BL-002', '+251 922 345678', 'bole@salonams.com', 'Cameroon St, Next to Medhanealem Mall', 'Addis Ababa', 0, 'active', '09:00:00', '21:30:00'),
  (3, 'Kazanchis Executive Grooming Spa', 'BR-KZ-003', '+251 933 456789', 'kazanchis@salonams.com', 'Jomo Kenyatta Ave, Guinea Conakry St', 'Addis Ababa', 0, 'active', '08:30:00', '20:30:00')
ON DUPLICATE KEY UPDATE `branch_name` = VALUES(`branch_name`);

-- --------------------------------------------------------
-- 2. Table structure for `employee_branch_assignments`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `employee_branch_assignments` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `employee_id` INT(11) NOT NULL,
  `branch_id` INT(11) NOT NULL,
  `is_primary` TINYINT(1) DEFAULT 1,
  `commission_rate` DECIMAL(5,2) DEFAULT 15.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_emp_branch` (`employee_id`, `branch_id`),
  KEY `idx_eba_branch` (`branch_id`),
  CONSTRAINT `fk_eba_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_eba_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 3. Table structure for `branch_services` (Branch Custom Pricing & Status)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `branch_services` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `branch_id` INT(11) NOT NULL,
  `service_id` INT(11) NOT NULL,
  `custom_price` DECIMAL(10,2) DEFAULT NULL,
  `custom_discount_price` DECIMAL(10,2) DEFAULT NULL,
  `is_available` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_branch_service` (`branch_id`, `service_id`),
  KEY `idx_bs_service` (`service_id`),
  CONSTRAINT `fk_bs_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bs_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 4. Inventory Categories & Items
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inventory_categories` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `inventory_categories` (`id`, `name`, `description`)
VALUES
  (1, 'Hair Care & Shampoos', 'Shampoos, conditioners, and hair treatments'),
  (2, 'Styling Pomades & Gels', 'Hair waxes, gels, sprays, and clays'),
  (3, 'Beard Grooming & Oils', 'Beard balms, growth oils, and softening foams'),
  (4, 'Coloring & Bleaching', 'Hair dyes, developer creams, and foils'),
  (5, 'Sanitation & Disposables', 'Barbicide, neck strips, gloves, and razor blades')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

CREATE TABLE IF NOT EXISTS `inventory_items` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `category_id` INT(11) DEFAULT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `sku` VARCHAR(50) NOT NULL,
  `unit_of_measure` VARCHAR(30) DEFAULT 'piece',
  `minimum_stock_alert` INT(11) DEFAULT 5,
  `cost_per_unit` DECIMAL(10,2) DEFAULT 0.00,
  `supplier_name` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku_unique` (`sku`),
  KEY `idx_item_category` (`category_id`),
  CONSTRAINT `fk_item_category` FOREIGN KEY (`category_id`) REFERENCES `inventory_categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `inventory_items` (`id`, `category_id`, `item_name`, `sku`, `unit_of_measure`, `minimum_stock_alert`, `cost_per_unit`, `supplier_name`)
VALUES
  (1, 1, 'Argan Oil Deep Cleansing Shampoo (1L)', 'SKU-SHMP-001', 'bottle', 5, 450.00, 'Addis Beauty Supplies'),
  (2, 2, 'Matte Clay High Hold Hair Pomade (150g)', 'SKU-POM-002', 'jar', 10, 320.00, 'Crown Barber Imports'),
  (3, 3, 'Cedarwood & Bergamot Beard Conditioning Oil', 'SKU-BRD-003', 'bottle', 8, 280.00, 'Ethiopian Organic Oils'),
  (4, 5, 'Hospital-Grade Disinfectant Solution (5L)', 'SKU-SNT-004', 'canister', 3, 650.00, 'MediClean Pharma'),
  (5, 5, 'Single-Use Barber Neck Strips (Roll of 100)', 'SKU-NCK-005', 'roll', 15, 120.00, 'Star Barber Ware')
ON DUPLICATE KEY UPDATE `item_name` = VALUES(`item_name`);

-- --------------------------------------------------------
-- 5. Branch Inventory Stock Balances
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `branch_inventory` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `branch_id` INT(11) NOT NULL,
  `item_id` INT(11) NOT NULL,
  `quantity` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `reorder_level` DECIMAL(10,2) DEFAULT 5.00,
  `last_restocked_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_branch_item` (`branch_id`, `item_id`),
  KEY `idx_bi_item` (`item_id`),
  CONSTRAINT `fk_bi_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bi_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 6. Inventory Transactions (Purchases, Transfers, Adjustments, Consumption)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inventory_transactions` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `transaction_type` ENUM('purchase', 'adjustment', 'transfer_out', 'transfer_in', 'consumption', 'return', 'damaged', 'expired') NOT NULL,
  `item_id` INT(11) NOT NULL,
  `from_branch_id` INT(11) DEFAULT NULL,
  `to_branch_id` INT(11) DEFAULT NULL,
  `quantity` DECIMAL(10,2) NOT NULL,
  `previous_balance` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `new_balance` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `reference_id` VARCHAR(100) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `recorded_by` INT(11) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_it_item` (`item_id`),
  KEY `idx_it_type` (`transaction_type`),
  KEY `idx_it_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 7. Service Material Consumption Definition
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `service_material_requirements` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `service_id` INT(11) NOT NULL,
  `item_id` INT(11) NOT NULL,
  `quantity_required` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_service_material` (`service_id`, `item_id`),
  CONSTRAINT `fk_smr_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_smr_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 8. Financial Payments & Barber Commissions
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `booking_id` BIGINT(20) UNSIGNED DEFAULT NULL,
  `branch_id` INT(11) NOT NULL,
  `customer_id` INT(11) DEFAULT NULL,
  `amount_paid` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('cash', 'bank_transfer', 'card', 'telebirr', 'cbe_birr') DEFAULT 'cash',
  `payment_status` ENUM('pending', 'completed', 'partially_paid', 'refunded') DEFAULT 'completed',
  `transaction_reference` VARCHAR(100) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `recorded_by` INT(11) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pay_branch` (`branch_id`),
  KEY `idx_pay_booking` (`booking_id`),
  KEY `idx_pay_created` (`created_at`),
  CONSTRAINT `fk_pay_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `barber_commissions` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `booking_id` BIGINT(20) UNSIGNED NOT NULL,
  `barber_id` INT(11) NOT NULL,
  `branch_id` INT(11) NOT NULL,
  `service_amount` DECIMAL(10,2) NOT NULL,
  `commission_rate` DECIMAL(5,2) NOT NULL DEFAULT 15.00,
  `commission_amount` DECIMAL(10,2) NOT NULL,
  `status` ENUM('pending', 'approved', 'paid') DEFAULT 'pending',
  `payout_date` DATE DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bc_barber` (`barber_id`),
  KEY `idx_bc_branch` (`branch_id`),
  KEY `idx_bc_booking` (`booking_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 9. Staff Scheduling & Attendance
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `employee_shifts` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `employee_id` INT(11) NOT NULL,
  `branch_id` INT(11) NOT NULL,
  `day_of_week` ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday') NOT NULL,
  `start_time` TIME NOT NULL DEFAULT '08:30:00',
  `end_time` TIME NOT NULL DEFAULT '18:30:00',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_es_emp` (`employee_id`),
  KEY `idx_es_branch` (`branch_id`),
  CONSTRAINT `fk_es_emp` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_es_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `employee_attendance` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `employee_id` INT(11) NOT NULL,
  `branch_id` INT(11) NOT NULL,
  `attendance_date` DATE NOT NULL,
  `check_in_time` DATETIME DEFAULT NULL,
  `check_out_time` DATETIME DEFAULT NULL,
  `status` ENUM('present', 'absent', 'late', 'half_day', 'on_leave') DEFAULT 'present',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_emp_date` (`employee_id`, `attendance_date`),
  KEY `idx_ea_branch` (`branch_id`),
  CONSTRAINT `fk_ea_emp` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ea_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- 10. Customer Memberships & Loyalty Points
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customer_memberships` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `customer_id` INT(11) NOT NULL,
  `tier_name` ENUM('Standard', 'Silver', 'Gold', 'VIP') DEFAULT 'Standard',
  `discount_percent` DECIMAL(5,2) DEFAULT 0.00,
  `points_balance` INT(11) DEFAULT 0,
  `status` ENUM('active', 'expired', 'suspended') DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_customer_member` (`customer_id`),
  CONSTRAINT `fk_cm_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `loyalty_transactions` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `customer_id` INT(11) NOT NULL,
  `booking_id` BIGINT(20) UNSIGNED DEFAULT NULL,
  `points_change` INT(11) NOT NULL,
  `balance_after` INT(11) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lt_customer` (`customer_id`),
  CONSTRAINT `fk_lt_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

SET FOREIGN_KEY_CHECKS = 1;
