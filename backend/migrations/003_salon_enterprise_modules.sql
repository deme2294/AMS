-- =====================================================================
-- AMS SALON ENTERPRISE EXTENSION MIGRATION
-- Adds POS Billing Orders, Multi-Channel Notification Logs, 
-- Marketing Campaigns, and Salon Blog & SEO CMS.
-- =====================================================================

-- 1. POS Billing Orders Table
CREATE TABLE IF NOT EXISTS `pos_orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `invoice_number` VARCHAR(50) NOT NULL UNIQUE,
  `branch_id` INT NOT NULL DEFAULT 1,
  `customer_id` INT NULL,
  `customer_name` VARCHAR(150) NULL,
  `customer_phone` VARCHAR(50) NULL,
  `cashier_id` INT NOT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `discount_type` ENUM('percentage', 'fixed') DEFAULT 'fixed',
  `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `tax_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `payment_method` ENUM('cash', 'card', 'bank_transfer', 'telebirr', 'cbe_birr', 'other') NOT NULL DEFAULT 'cash',
  `payment_status` ENUM('paid', 'partial', 'pending', 'refunded') NOT NULL DEFAULT 'paid',
  `amount_paid` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `change_due` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_pos_orders_branch` (`branch_id`),
  INDEX `idx_pos_orders_customer` (`customer_id`),
  INDEX `idx_pos_orders_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. POS Order Line Items Table
CREATE TABLE IF NOT EXISTS `pos_order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `item_type` ENUM('service', 'product', 'package') NOT NULL DEFAULT 'service',
  `item_id` INT NOT NULL,
  `item_name` VARCHAR(200) NOT NULL,
  `stylist_id` INT NULL,
  `quantity` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  `unit_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `subtotal` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_pos_items_order` (`order_id`),
  INDEX `idx_pos_items_stylist` (`stylist_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Multi-Channel Notification Logs Table
CREATE TABLE IF NOT EXISTS `notification_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `recipient_type` ENUM('customer', 'employee', 'admin') DEFAULT 'customer',
  `recipient_id` INT NULL,
  `recipient_phone` VARCHAR(50) NULL,
  `recipient_email` VARCHAR(150) NULL,
  `channel` ENUM('whatsapp', 'sms', 'email', 'in_app') NOT NULL DEFAULT 'in_app',
  `event_type` ENUM('booking_confirmation', 'reminder_24h', 'reminder_2h', 'rescheduled', 'cancellation', 'queue_alert', 'promotional', 'receipt') NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('pending', 'sent', 'delivered', 'failed') NOT NULL DEFAULT 'pending',
  `error_message` TEXT NULL,
  `scheduled_at` TIMESTAMP NULL,
  `sent_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_notif_status` (`status`),
  INDEX `idx_notif_channel` (`channel`),
  INDEX `idx_notif_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Customer Marketing Campaigns Table
CREATE TABLE IF NOT EXISTS `marketing_campaigns` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `campaign_type` ENUM('inactive_customers', 'frequent_visitors', 'high_value', 'all_subscribers') NOT NULL DEFAULT 'inactive_customers',
  `channel` ENUM('whatsapp', 'sms', 'email') NOT NULL DEFAULT 'whatsapp',
  `criteria_days_inactive` INT DEFAULT 60,
  `promo_code` VARCHAR(50) NULL,
  `discount_percentage` DECIMAL(5,2) DEFAULT 0.00,
  `message_template` TEXT NOT NULL,
  `target_count` INT DEFAULT 0,
  `sent_count` INT DEFAULT 0,
  `status` ENUM('draft', 'scheduled', 'running', 'completed', 'cancelled') NOT NULL DEFAULT 'draft',
  `created_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Salon Blog Posts & CMS Table
CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `summary` TEXT NULL,
  `content` LONGTEXT NOT NULL,
  `featured_image` VARCHAR(500) NULL,
  `author_id` INT NULL,
  `author_name` VARCHAR(150) DEFAULT 'Salon Editorial',
  `category` VARCHAR(100) DEFAULT 'Hair Care & Styling',
  `tags` VARCHAR(255) DEFAULT 'salon,grooming,styling',
  `seo_meta_title` VARCHAR(255) NULL,
  `seo_meta_description` TEXT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `views_count` INT DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_blog_slug` (`slug`),
  INDEX `idx_blog_published` (`is_published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial Seed Blog Posts if empty
INSERT IGNORE INTO `blog_posts` (`id`, `title`, `slug`, `summary`, `content`, `author_name`, `category`, `tags`, `is_published`)
VALUES 
(1, 'Top 5 Hair & Beard Trends for Modern Gentlemen in 2026', 'top-5-hair-and-beard-trends-2026', 'Discover the premier trending haircuts and beard grooming styles that combine classic sophistication with sharp modern styling.', 'A modern gentleman understands that a tailored haircut and sculpted beard are the quintessential cornerstones of presence and confidence. In this guide, our master barbers walk through fade textures, classic tapers, and organic beard care.', 'Master Stylist Demeke', 'Trends & Grooming', 'haircut,beard,fade,styling', 1),
(2, 'The Essential Salon Grooming Regimen: From Scalp to Skin', 'essential-salon-grooming-regimen', 'Expert tips on keeping your scalp invigorated, your hair nourished, and your skin calm after precision cuts and hot towel treatments.', 'Quality salon care begins before you sit in the chair and continues long after you leave. Maintaining a healthy scalp environment with clarifying shampoos, scalp serums, and hydrating post-shave moisturizers guarantees lasting shine and vigor.', 'Senior Barber Alex', 'Hair & Scalp Health', 'grooming,haircare,skin', 1);
