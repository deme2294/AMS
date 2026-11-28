# AMS (Appointment & Salon Management System) - Local System Overview

> **Generated**: November 17, 2026  
> **Status**: Operational & Verified Locally  
> **Repository Path**: `C:\Users\hp\Desktop\AMS`

---

## 1. Executive Summary

**AMS (Appointment & Operational Management System)** is an enterprise full-stack platform designed for modern salons, barbershops, and grooming spas. It provides a dual experience:

1. **Customer-Facing Public Web Portal**: Enables visitors to browse the luxury service catalogue, view detailed specifications, check stylist availability, book appointments, track live queue positions, and rate past services.
2. **Operational & Administration Control Center**: Provides role-based access control (Admin, Manager, Receptionist, Barber) for real-time queue orchestration, booking approval workflows, service catalogue management, staff scheduling, revenue analytics, and client feedback management.

---

## 2. Local Architecture & Environment Matrix

```mermaid
flowchart TD
    subgraph Client ["Client Browser (Port 3034 / 5173)"]
        PublicApp["Public Portal (/ & /services)"]
        AuthApp["Role-Based Dashboard (/admin, /barber, /customer)"]
        ThemeEngine["Theme Service (Light / Dark)"]
    end

    subgraph Backend ["Node.js Express Backend (Port 5005)"]
        AuthRoutes["/api/auth & /api/users"]
        ServiceRoutes["/api/services & /api/service-categories"]
        BookingEngine["/api/service_bookings & /api/booking_workflow"]
        QueueEngine["/api/queues"]
        AvailabilityEngine["/api/availability"]
        AnalyticsEngine["/api/analytics"]
        StaticUploads["/uploads (Static assets)"]
    end

    subgraph Database ["MySQL Database (Port 3306)"]
        DB[(db_barber)]
    end

    Client -->|Axios REST / JSON| Backend
    Client <-->|Socket.io Real-time| Backend
    Backend -->|Connection Pool| Database
```

### Local Runtime Configuration

| Component | Technology | Local Port / Host | Configuration Source |
| :--- | :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion | `http://localhost:3034` (or `5173`) | [frontend/.env](file:///c:/Users/hp/Desktop/AMS/frontend/.env) / [vite.config.ts](file:///c:/Users/hp/Desktop/AMS/frontend/vite.config.ts) |
| **Backend API** | Node.js (Express), Helmet, CORS, Socket.io | `http://localhost:5005` | [backend/.env](file:///c:/Users/hp/Desktop/AMS/backend/.env) |
| **Database** | MySQL | `localhost:3306` (`db_barber`) | [backend/models/db.js](file:///c:/Users/hp/Desktop/AMS/backend/models/db.js) |
| **Static Storage**| Express Static Uploads | `http://localhost:5005/uploads` | `backend/uploads/` |

---

## 3. Core Functional Workflows

### 3.1. Public Service Catalogue & Dynamic Viewport Modals
- **Browse & Filter**: Customers can filter by category, search by keyword, or toggle "Featured Only".
- **Responsive Quick View Modal**: Clicking any service card displays a zero-overlap modal ([PublicHomepage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/PublicHomepage.tsx)) with:
  - Adaptive header banner with service fee badge and category indicators.
  - 4-card metric grid (Duration, Service Type, Buffer Time, Assigned Specialist).
  - Pricing overview with promotional discounts and customer satisfaction star ratings.
  - Sticky footer with pinned actions (**"Book Appointment"**, **"Rate Service"**, **"Share"**, **"Close"**).
  - Widescreen expander toggle (`FaExpand` / `FaCompress`) adapting to tablets, laptops, and mobile viewports.

### 3.2. Appointment Booking & Availability Engine
- **Slot Selection**: Customers pick their preferred specialist, date, and appointment slot ([ServiceBookingPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/ServiceBookingPage.tsx)).
- **Buffer & Duration Rules**: The backend ensures slots account for service duration plus preparation and cleanup buffers.
- **Reference Code Generation**: Once submitted, a unique reference number (e.g. `BRB-2026-0001`) is generated for queue and status tracking.

### 3.3. Admin Booking Review & Approval Engine
- **Review Dashboard**: Accessible to Admins, Managers, and Receptionists ([ReviewBookingsPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/services/ReviewBookingsPage.tsx)).
- **Quick Accept Widget**: Staff can enter or scan a reference code to approve appointments in one click.
- **Queue Automation**: Approving an appointment automatically assigns the customer a ticket and enqueues them in the live queue.

### 3.4. Live Queue Orchestration & Real-Time Tracking
- **Public Queue Tracker**: Clients track their live queue position, estimated wait time, and assigned barber via [QueueTracking.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/dashboard/QueueTracking.tsx) using their reference number.
- **Staff Queue Management**: Receptionists and barbers can update ticket statuses (`waiting` &rarr; `in_progress` &rarr; `completed` / `no_show`).

### 3.5. Universal Dual-Theme System (Light & Dark)
- Built-in theme service syncing user preferences with both `localStorage` and database persistence.
- High-contrast controls in [EnhancedTopNavbar.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/components/nav/EnhancedTopNavbar.tsx) with theme switchers, full-screen toggles, notification badges, and customization settings.

---

## 4. Frontend Route Reference

### 4.1. Public Routes (No Login Required)

| Route Path | Component | Description |
| :--- | :--- | :--- |
| `/` | [PublicHomepage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/PublicHomepage.tsx) | Main landing page and interactive service catalogue |
| `/services` | [ServicesListingPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/ServicesListingPage.tsx) | Complete services directory with search & filters |
| `/services/:id` | [ServiceDetailsPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/services/ServiceDetailsPage.tsx) | Dedicated service details page with reviews & mobile bar |
| `/services/book/:serviceId`| [ServiceBookingPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/ServiceBookingPage.tsx) | Multi-step appointment booking flow |
| `/queues/track/:ref` | [QueueTracking.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/dashboard/QueueTracking.tsx) | Live queue tracker for customers |
| `/rate-service/:id` | [RateServicePage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/RateServicePage.tsx) | Star rating and review submission |
| `/complaints` | [PublicComplaintPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/PublicComplaintPage.tsx) | Public feedback & dispute portal |
| `/login` | `LoginPage.tsx` | Staff and customer login portal |
| `/register` | [CustomerRegister.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/standalone/CustomerRegister.tsx) | Customer account sign-up |

### 4.2. Authenticated Routes (Role-Prefixed)

Format: `/:rolePrefix/<route>` (e.g. `/admin/dashboard/overview`, `/barber/services/queue`)

| Role-Prefixed Route | Component | Permitted Roles |
| :--- | :--- | :--- |
| `/:role/dashboard/overview` | `DashboardOverview.tsx` | Admin, Manager, Receptionist, Barber, Customer |
| `/:role/dashboard/analytics`| [DashboardAnalytics.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/dashboard/DashboardAnalytics.tsx) | Admin, Manager |
| `/:role/services` | [ServicesPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/services/ServicesPage.tsx) | Admin, Manager, Receptionist, Barber |
| `/:role/services/review` | [ReviewBookingsPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/services/ReviewBookingsPage.tsx) | Admin, Manager, Receptionist |
| `/:role/services/categories`| [ServiceCategoriesPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/services/ServiceCategoriesPage.tsx) | Admin, Manager |
| `/:role/services/availability`| `AvailabilityManagementPage.tsx` | Admin, Manager, Barber, Receptionist |
| `/:role/services/queue` | `QueueManagementPage.tsx` | Admin, Manager, Receptionist, Barber |
| `/:role/users/all` | [AllUsersPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/users/AllUsersPage.tsx) | Admin, Manager |
| `/:role/users/manage-employees`| [ManageEmployeesPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/users/ManageEmployeesPage.tsx) | Admin, Manager |
| `/:role/users/roles` | [RolesPermissionsPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/users/RolesPermissionsPage.tsx) | Admin |
| `/:role/complaints/manage` | [ComplaintsManagementPage.tsx](file:///c:/Users/hp/Desktop/AMS/frontend/src/pages/complaints/ComplaintsManagementPage.tsx) | Admin, Manager |

---

## 5. Backend REST API Endpoints Summary

| Endpoint Prefix | Primary Controller / Handler | Description |
| :--- | :--- | :--- |
| `/api/auth` | `authRoutes.js` | Login, token verification, session tracking |
| `/api/services` | `serviceRoutes.js` | CRUD for salon services, pricing, and uploads |
| `/api/service-categories` | `serviceCategoryRoutes.js` | Categories management & filtering |
| `/api/service_bookings` | `service_bookingsRoutes.js` | Booking creation, customer bookings list |
| `/api/booking_workflow` | `bookingWorkflowRoutes.js` | Approval state machine, Quick Accept, rejection reasons |
| `/api/availability` | `availabilityRoutes.js` | Slot generator, buffer schedules, stylist shifts |
| `/api/queues` | `queueRoutes.js` | Live waiting queue, ticket updates, wait-time estimation |
| `/api/analytics` | `analyticsRoutes.js` | Revenue, bookings velocity, stylist performance |
| `/api/employees` | `employeeRoutes.js` | Staff roster, specialization, working days |
| `/api/complaints` | `complaintRoutes.js` | Client feedback tracking, resolution logging |
| `/api/settings` | `settingsRoutes.js` | System preferences and theme persistence |

---

## 6. How to Run & Verify Locally

### 1. Database Check
Ensure your local MySQL service is running:
- Host: `localhost`
- User: `root`
- Password: (blank / as configured in [backend/.env](file:///c:/Users/hp/Desktop/AMS/backend/.env))
- Database: `db_barber`

To test database connectivity:
```powershell
node backend/diagnostic.js
```

### 2. Running the Backend Server
```powershell
cd c:\Users\hp\Desktop\AMS\backend
npm start
# or with auto-restart on changes:
npm run dev
```
The API server will listen on `http://localhost:5005`. Verify with `http://localhost:5005/health`.

### 3. Running the Frontend Development Server
```powershell
cd c:\Users\hp\Desktop\AMS\frontend
npm run dev
```
The client app will launch at `http://localhost:3034` (or Vite's active local port).

### 4. Compiling the Production Build
```powershell
npm --prefix frontend run build
```
*(Verified: compiles cleanly into `frontend/dist` with 0 errors).*
