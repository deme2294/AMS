# AMS Enterprise Multi-Branch Salon Management System: Technical Assessment & Implementation Blueprint

> **Assessment Date**: November 17, 2026  
> **Status**: Phase 1 Complete (Technical Inspection & Architecture Assessment)  
> **Target Database**: `db_barber` (MySQL)  
> **Frontend Stack**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion  
> **Backend Stack**: Node.js, Express, Socket.IO, Helmet, CORS, MySQL2 Connection Pool  

---

## 1. Executive Inspection & Architecture Review

A comprehensive, line-by-line inspection of the active codebase (`backend/` and `frontend/`) and the 37 existing database tables in `backend/models/db_barber.sql` was conducted.

### 1.1 Existing Strengths & Operational Modules

| Module | Operational Status | Technical Implementation |
| :--- | :--- | :--- |
| **Authentication & RBAC** | ✅ Operational | JWT in cookies/headers, password hashing with bcrypt, role constants (`ADMIN: 1`, `BARBER: 2`, `CUSTOMER: 3`, `MANAGER: 4`, `RECEPTIONIST: 5`). |
| **Service Catalog & Categories** | ✅ Operational | `services` and `service_categories` with pricing, discount prices, duration, buffers, category icons, and responsive modals. |
| **Booking & Availability Engine** | ✅ Operational | `service_bookings` and `availability_slots` with appointment slots, buffers, and unique reference codes (`BRB-YYYY-NNNN`). |
| **Booking Approval Workflow** | ✅ Operational | `booking_workflow_history` and `workflow_state_rules` for pending review, quick accept, change requests, and rejection tracking. |
| **Live Queue Tracking** | ✅ Operational | `queues` table with ticket numbering, waiting times, and customer tracker page (`/queues/track/:ref`). |
| **Dual-Theme Engine** | ✅ Operational | Light & Dark mode toggle synced to database `system_settings` and `localStorage`. |
| **Complaints & Feedback** | ✅ Operational | `complaints`, assignees, comments, feedback ratings, and token-based client response routes. |

---

## 2. Gap Analysis: Single-Branch vs. Enterprise Multi-Branch

While the current system functions reliably for a single salon premises, expanding it into an **Enterprise Multi-Branch Platform** requires bridging several architectural gaps:

```mermaid
graph TD
    subgraph Current ["Current Architecture (Single Location)"]
        S1[All Services] --> B1[Global Bookings]
        B1 --> Q1[Single Global Queue]
        E1[Employees] --> S1
    end

    subgraph Enterprise ["Enterprise Multi-Branch Target Architecture"]
        Owner[Salon Owner Central Account]
        Owner --> Br1[Branch A: Downtown]
        Owner --> Br2[Branch B: Uptown]
        Owner --> Br3[Branch C: Airport]

        Br1 --> BS1[Branch Services & Prices]
        Br1 --> BE1[Branch Assigned Barbers]
        Br1 --> BQ1[Branch Isolated Queue]
        Br1 --> BI1[Branch Inventory & Stock]

        Br2 --> BS2[Branch Services & Prices]
        Br2 --> BE2[Branch Assigned Barbers]
        Br2 --> BQ2[Branch Isolated Queue]
        Br2 --> BI2[Branch Inventory & Stock]
    end
```

### Gap Matrix & Required Upgrades

| Requirement Domain | Current State | Required Enterprise State |
| :--- | :--- | :--- |
| **1. Multi-Branch Support** | ❌ No `branches` table. All services, queues, and bookings belong to one global salon. | Create `branches`, `branch_services`, and `branch_settings`. Add global Branch Switcher (`All Branches`, `Main Branch`, `Branch X`). |
| **2. Staff & Barber Assignments** | ⚠️ Barbers are linked to services globally via `service_barber_assignments`. | Support assignment of employees to one or multiple branches (`employee_branch_assignments`), track shifts, attendance, and commission rates. |
| **3. Branch-Specific Pricing & Availability** | ❌ Prices and availability are fixed globally. | Enable branches to set custom prices, promotional rates, and operating hours for identical services. |
| **4. Customer Booking Workflow** | ⚠️ Direct booking assumes single location. | Step 1 must prompt for Branch selection, filtering subsequent services, eligible barbers, and time slots. Support multiple services per visit. |
| **5. Queue Management & Socket.IO** | ⚠️ Single global queue. Real-time socket events in `socketHandler.js` are minimal/unconnected. | Branch-isolated queues (`branch_id` partition). Socket.IO rooms partitioned by `branch-{branchId}` and `barber-{barberId}`. Automated next-customer notification upon service completion. |
| **6. Inventory & Material Management** | ❌ Completely absent. No tables for inventory, suppliers, or stock. | Implement `inventory_items`, `branch_inventory`, `inventory_transactions`, and automatic service material consumption (e.g. shampoo/cream deduction). |
| **7. Financial & Payments** | ❌ No `payments` or `commissions` tables. Booking completion does not record financial settlement. | Create `payments`, `barber_commissions`, and `expenses` tables. Track cash, bank transfer, and digital payments with partial payments and refunds. |
| **8. Customer Relationship Management (CRM)** | ⚠️ Basic user profiles and reviews exist. | Add customer visit history, preferred branch/barber, loyalty points, and membership packages. |
| **9. Staff Scheduling & Attendance** | ❌ Fixed working days; no shift scheduling or clock-in/out tracking. | Implement `employee_shifts`, `employee_attendance`, and leave request workflows. |
| **10. Dynamic Granular RBAC** | ⚠️ Numeric roles 1–5 exist with static routes. | Add granular permission keys (e.g. `branches.create`, `queues.manage`, `inventory.transfer`) with branch-level scoping. |

---

## 3. Database Migration Strategy (`db_barber`)

All database changes will be introduced through **additive, backward-compatible SQL migrations**. Existing tables, customer accounts, past bookings, and service records will remain fully intact.

### 3.1 New Core Tables (Phase 2)

```sql
-- 1. Branches Table
CREATE TABLE IF NOT EXISTS `branches` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `branch_name` VARCHAR(150) NOT NULL,
  `branch_code` VARCHAR(50) UNIQUE NOT NULL,
  `phone` VARCHAR(30) NULL,
  `email` VARCHAR(100) NULL,
  `address` TEXT NULL,
  `city` VARCHAR(100) DEFAULT 'Addis Ababa',
  `is_main_branch` TINYINT(1) DEFAULT 0,
  `status` ENUM('active','inactive') DEFAULT 'active',
  `opening_time` TIME DEFAULT '08:00:00',
  `closing_time` TIME DEFAULT '20:00:00',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2. Employee Branch Assignments (Many-to-Many)
CREATE TABLE IF NOT EXISTS `employee_branch_assignments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `branch_id` INT NOT NULL,
  `is_primary` TINYINT(1) DEFAULT 1,
  `commission_rate` DECIMAL(5,2) DEFAULT 0.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `emp_branch_unique` (`employee_id`, `branch_id`),
  FOREIGN KEY (`employee_id`) REFERENCES `employees`(`employee_id`) ON DELETE CASCADE,
  FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 3. Branch Specific Service Overrides (Optional branch pricing/availability)
CREATE TABLE IF NOT EXISTS `branch_services` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `branch_id` INT NOT NULL,
  `service_id` INT NOT NULL,
  `custom_price` DECIMAL(10,2) NULL,
  `custom_discount_price` DECIMAL(10,2) NULL,
  `is_available` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `branch_service_unique` (`branch_id`, `service_id`),
  FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 4. Inventory Items & Branch Stock
CREATE TABLE IF NOT EXISTS `inventory_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT NULL
);

CREATE TABLE IF NOT EXISTS `inventory_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `sku` VARCHAR(50) UNIQUE NOT NULL,
  `unit_of_measure` VARCHAR(30) DEFAULT 'piece',
  `minimum_stock_alert` INT DEFAULT 5,
  FOREIGN KEY (`category_id`) REFERENCES `inventory_categories`(`id`) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS `branch_inventory` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `branch_id` INT NOT NULL,
  `item_id` INT NOT NULL,
  `quantity` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `reorder_level` DECIMAL(10,2) DEFAULT 5.00,
  UNIQUE KEY `branch_item_unique` (`branch_id`, `item_id`),
  FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE CASCADE
);

-- 5. Service Material Consumption
CREATE TABLE IF NOT EXISTS `service_material_requirements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `service_id` INT NOT NULL,
  `item_id` INT NOT NULL,
  `quantity_required` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE CASCADE
);

-- 6. Financial Payments
CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `booking_id` BIGINT UNSIGNED NULL,
  `branch_id` INT NOT NULL,
  `customer_id` INT NULL,
  `amount_paid` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('cash','bank_transfer','card','telebirr','cbe_birr') DEFAULT 'cash',
  `payment_status` ENUM('pending','completed','partially_paid','refunded') DEFAULT 'completed',
  `transaction_reference` VARCHAR(100) NULL,
  `recorded_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`)
);
```

### 3.2 Additive Column Upgrades on Existing Tables
- `service_bookings`: Add `branch_id INT NULL` (defaults to default branch `1`).
- `queues`: Add `branch_id INT NULL`.
- `availability_slots`: Add `branch_id INT NULL`.

---

## 4. Phased Development Roadmap

The project will proceed across disciplined, sequential phases. Each phase concludes with automated verification and documentation updates before continuing:

```mermaid
flowchart LR
    P1[Phase 1: Inspection & Blueprint] --> P2[Phase 2: DB Migrations]
    P2 --> P3[Phase 3: Multi-Branch Core & Switcher]
    P3 --> P4[Phase 4: Staff & Service Assignment]
    P4 --> P5[Phase 5: Advanced Booking Engine]
    P5 --> P6[Phase 6: Real-Time Queue & Sockets]
    P6 --> P7[Phase 7: Inventory & Consumption]
    P7 --> P8[Phase 8: Financials & Commissions]
    P8 --> P9[Phase 9: CRM & Loyalty]
    P9 --> P10[Phase 10: Scheduling & Attendance]
    P10 --> P11[Phase 11: Multi-Branch Analytics]
    P11 --> P12[Phase 12: Production Hardening & E2E Tests]
```

### Phase Schedule & Focus Areas

1. **Phase 1: Architecture & Technical Assessment** *(Completed)*
   - In-depth inspection of routes, database schemas, and dependencies.
   - Deliverable: [AMS_ENTERPRISE_TECHNICAL_ASSESSMENT.md](file:///c:/Users/hp/Desktop/AMS/AMS_ENTERPRISE_TECHNICAL_ASSESSMENT.md).

2. **Phase 2: Database Design & Safe Migrations**
   - Execute safe additive migration scripts creating `branches`, `employee_branch_assignments`, `branch_services`, `branch_inventory`, and payment models.
   - Seed default headquarters branch and safely backfill existing booking records.

3. **Phase 3: Multi-Branch Management & Global Branch Switcher**
   - Backend: CRUD endpoints (`/api/branches`) with branch status toggles.
   - Frontend: Owner branch management page and universal Top Navbar Branch Switcher (`All Branches` | `Branch Select`).

4. **Phase 4: Employee, Barber & Service Assignment**
   - Multi-branch staff assignment UI, barber service qualification matrix, commission rates.

5. **Phase 5: Advanced Appointment Booking Module**
   - Step 1 branch selector, multi-service cart, double-booking transaction isolation.

6. **Phase 6: Real-Time Queue Management & Socket.IO Automation**
   - Partitioned branch queue rooms, automated next-customer notifications, barber completion automation.

7. **Phase 7: Inventory & Service Material Consumption**
   - Branch stock balances, transfer between branches, automated shampoo/cream usage deduction upon service completion.

8. **Phase 8: Financial Management & Barber Commissions**
   - Multi-tender payment recording (Cash, Bank, Telebirr), automated commission accrual, P&L reporting.

9. **Phase 9: Customer Relationship Management (CRM)**
   - Customer profile history, preferred branch/stylist, loyalty points.

10. **Phase 10: Staff Scheduling & Attendance**
    - Shifts, clock-in/out, leave requests and availability sync.

11. **Phase 11: Centralized & Branch-Level Analytics**
    - Revenue, wait times, barber utilization, branch comparison graphs.

12. **Phase 12: End-to-End Verification, Security & Production Readiness**
    - End-to-end user journeys, role isolation tests, Vite compilation, and deployment guide.

---

## 5. Potential Compatibility Risks & Mitigation

| Risk | Mitigation |
| :--- | :--- |
| **Breaking Existing Single-Branch Bookings** | All existing rows in `service_bookings`, `queues`, and `availability_slots` will be backfilled to `branch_id = 1` (Main Branch). Foreign keys will use `ON DELETE SET NULL` or sensible defaults. |
| **Concurrent Barber Queue Collisions** | Separate queue ticket sequences by `(branch_id, DATE(created_at))` so multiple barbers across branches advance independently. |
| **Double Bookings in Multi-Service Appointments** | Wrap slot validation and booking insertion inside a MySQL transaction with `SELECT ... FOR UPDATE` row-level locks. |
| **Socket.IO Event Leaks Across Branches** | Use Socket.IO rooms (`branch-${branchId}`) so receptionists and barbers only receive real-time notifications for their own branch. |
