# 🎟️ BookMyTickets
### College Fest Ticket Booking and Management Platform

**BookMyTickets** is a full-stack web application developed to simplify ticket booking and event management for college festivals. It provides a platform where attendees can discover events, reserve tickets, complete online payments, and access QR-based digital tickets. Administrators can manage events, monitor bookings, track revenue, and validate tickets through QR scanning.

The application focuses on reliable seat reservation, secure payment verification, database consistency, and prevention of duplicate ticket usage.

<p align="center">
  <a href="https://bookmytickets-g1ksqnbwf-nonno1.vercel.app">
    <strong>🌐 View Live Application</strong>
  </a>
  &nbsp; | &nbsp;
  <a href="https://github.com/ashimasingh014-collab/bookmytickets">
    <strong>💻 GitHub Repository</strong>
  </a>
</p>

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [Features](#-features)
3. [Technology Stack](#-technology-stack)
4. [Application Architecture](#-application-architecture)
5. [Booking Workflow](#-booking-workflow)
6. [Database Design](#-database-design)
7. [Technical Decisions](#-technical-decisions-and-trade-offs)
8. [Edge Cases and Error Handling](#-edge-cases-and-error-handling)
9. [Security Considerations](#-security-considerations)
10. [Project Structure](#-project-structure)
11. [Installation and Setup](#-installation-and-setup)
12. [Environment Variables](#-environment-variables)
13. [Deployment](#-deployment)
14. [Testing and Validation](#-testing-and-validation)
15. [Limitations and Future Improvements](#-limitations-and-future-improvements)

---

## 🎯 Project Overview

Traditional college fest ticket booking can involve manual registrations, payment tracking, seat availability management, and entry verification.

BookMyTickets addresses these challenges by providing a centralized digital ticketing system.

The application supports two primary roles:

| Role | Responsibilities |
|---|---|
| Attendee | Browse events, reserve tickets, make payments, view bookings and access QR tickets |
| Administrator | Manage events, monitor bookings, view attendees, track revenue and verify tickets |

### Main Objectives

- Simplify the event ticket booking process.
- Prevent event capacity from being exceeded.
- Automatically release seats from abandoned reservations.
- Verify payments before confirming bookings.
- Generate unique QR-based tickets.
- Prevent duplicate ticket check-ins.
- Provide administrators with centralized event and booking management.

---

## ✨ Features

### 👤 Attendee Features

- User registration and login.
- Secure password storage using hashing.
- Browse active college fest events.
- View event details, pricing and availability.
- Select ticket quantities.
- Reserve tickets temporarily for five minutes.
- Complete payment using Razorpay Test Mode.
- View booking history through My Bookings.
- Access individual QR-based digital tickets.
- Track reservation and ticket status.

### 🛠️ Administrator Features

- Protected administrator dashboard.
- Overview of total bookings and confirmed reservations.
- Revenue and payment statistics.
- Event creation and editing.
- Event activation and deactivation.
- Event capacity and pricing management.
- Attendee search.
- Attendee profiles and booking history.
- Reservation and payment monitoring.
- Camera-based QR ticket scanning.
- Ticket validation and check-in management.
- Duplicate check-in prevention.

---

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack application framework |
| React 19 | Component-based frontend |
| TypeScript | Static typing and maintainability |
| Tailwind CSS | UI styling |
| PostgreSQL | Relational database |
| Neon | Hosted PostgreSQL database |
| Prisma ORM | Database access and schema management |
| NextAuth.js | Authentication and session management |
| bcryptjs | Password hashing |
| Razorpay | Payment gateway integration |
| qrcode | QR ticket generation |
| html5-qrcode | QR code scanning |
| Vercel | Hosting and deployment |
| Git and GitHub | Version control |

---

## 🏗️ Application Architecture

BookMyTickets uses a full-stack architecture with frontend pages, backend API routes, authentication, external payment integration, and a relational database.

### Architecture Overview

```text
                 ATTENDEE / ADMIN
                        |
                        v
                 NEXT.JS FRONTEND
                        |
                        v
                 NEXT.JS API ROUTES
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
      AUTHENTICATION  RESERVATION   ADMIN APIs
          |             |             |
          +-------------+-------------+
                        |
                        v
                  PRISMA ORM
                        |
                        v
                 NEON POSTGRESQL
                        |
             +----------+----------+
             |                     |
             v                     v
       RAZORPAY PAYMENT       QR TICKETING
       INTEGRATION            AND CHECK-IN
```

### Architectural Components

**Frontend Layer**

- Next.js pages and React components.
- Client-side booking interactions.
- Event listing and booking interfaces.
- Attendee and administrator dashboards.
- QR ticket display and scanning interface.

**Backend Layer**

- Authentication and authorization.
- Reservation creation and expiry.
- Payment order creation and verification.
- Event and attendee management.
- QR ticket validation and check-in.

**Database Layer**

- PostgreSQL stores users, events, reservations, payments and tickets.
- Prisma ORM provides structured database queries.
- Database transactions and conditional updates protect important booking operations.

**External Services**

- Neon provides hosted PostgreSQL.
- Razorpay handles test payment processing.
- Vercel hosts the deployed application.

---

## 🔄 Booking Workflow

The application follows a structured booking lifecycle.

1. An attendee registers or logs in.
2. The application retrieves active events.
3. The attendee selects an event and ticket quantity.
4. The backend validates availability.
5. A pending reservation is created with a five-minute expiry.
6. The attendee proceeds to Razorpay checkout.
7. The backend verifies the payment signature and transaction details.
8. After successful verification, the reservation is confirmed.
9. Individual ticket records are created.
10. Each ticket receives a unique QR token.
11. An administrator scans the QR code during event entry.
12. The backend validates the ticket and marks it as used.

### Seat Availability Calculation

The application tracks booked and temporarily reserved seats separately.

```text
Available Seats =
Event Capacity - Booked Seats - Reserved Seats
```

This ensures that pending reservations are also considered when determining availability.

### Reservation Lifecycle

```text
       PENDING
          |
          +------ Successful payment ------> CONFIRMED
          |
          +------ Time expires ------------> EXPIRED
          |
          +------ Cancellation ------------> CANCELLED
```

---

## 🗄️ Database Design

The application uses PostgreSQL with Prisma ORM.

### Main Database Models

| Model | Description |
|---|---|
| User | Stores user information and role |
| Event | Stores event details, pricing and capacity |
| Reservation | Stores ticket quantity and reservation status |
| Payment | Stores payment order and transaction details |
| Ticket | Stores individual ticket tokens and check-in status |

### Important Status Enums

**User Roles**

- `ATTENDEE`
- `ADMIN`

**Reservation Status**

- `PENDING`
- `CONFIRMED`
- `EXPIRED`
- `CANCELLED`

**Payment Status**

- `PENDING`
- `SUCCESS`
- `FAILED`
- `REFUNDED`

**Ticket Status**

- `VALID`
- `USED`
- `CANCELLED`

### Database Relationships

- A user can have multiple reservations.
- An event can have multiple reservations.
- A reservation belongs to one user and one event.
- A reservation can contain multiple tickets.
- Payment records are associated with reservations.
- Each ticket belongs to a reservation and has a unique QR token.

---

## 🧠 Technical Decisions and Trade-offs

### 1. Next.js Instead of Separate Frontend and Backend Applications

**Decision:** Next.js was selected as the full-stack framework.

**Reasoning:**
- Supports frontend rendering and backend API routes.
- Provides structured routing.
- Allows server-side database operations.
- Simplifies deployment through Vercel.

**Trade-off:** Frontend and backend share one codebase, reducing deployment complexity, but require clear separation between server-side and client-side operations.

### 2. PostgreSQL Instead of a NoSQL Database

**Decision:** PostgreSQL was selected as the primary database.

**Reasoning:**
- The application contains strongly related entities.
- Booking and payment records require consistency.
- Relational constraints help protect data integrity.
- Transactions support critical operations.

**Trade-off:** Schema changes require database migrations or synchronization, but relational integrity is valuable for ticket booking.

### 3. Prisma ORM

**Decision:** Prisma was selected for database interaction.

**Reasoning:**
- Type-safe database queries.
- Structured schema management.
- Easier relationship handling.
- Transaction support.

**Trade-off:** Prisma introduces an ORM abstraction and requires generated client management during deployment.

### 4. Five-Minute Temporary Reservation

**Decision:** Reservations remain pending for five minutes before expiry.

**Reasoning:**
- Prevents abandoned bookings from blocking seats indefinitely.
- Gives attendees time to complete payment.
- Separates temporary seat allocation from confirmed bookings.

**Trade-off:** Expiry handling must be coordinated with payment verification to avoid inconsistent reservation and payment states.

### 5. Razorpay for Payment Processing

**Decision:** Razorpay was integrated for payment processing.

**Reasoning:**
- Supports online checkout.
- Provides payment order creation.
- Supports server-side signature verification.
- Provides webhook notifications.

**Trade-off:** Payment processing depends on an external service. Network failures, delayed notifications and repeated verification requests must be handled carefully.

**Current configuration:** Razorpay Test Mode. Live payment processing is not enabled.

### 6. Unique QR Tokens Instead of Simple Booking IDs

**Decision:** Each individual ticket receives a unique randomly generated QR token.

**Reasoning:**
- Each ticket can be independently verified.
- Multiple tickets within one reservation can be checked in separately.
- Ticket authenticity can be validated against database records.

**Trade-off:** QR tokens must be protected and checked against current database status. A QR image alone cannot guarantee ticket validity.

### 7. Role-Based Access Control

**Decision:** Two application roles are supported: attendee and administrator.

**Reasoning:**
- Separates normal booking operations from administrative operations.
- Protects attendee information.
- Restricts event management and check-in functionality.

**Trade-off:** Role checks must be consistently applied to backend APIs, not just frontend navigation.

---

## ⚠️ Edge Cases and Error Handling

Ticket booking involves several situations that can cause incorrect seat counts, payment discrepancies or invalid entry.

The following cases were considered during implementation.

| Edge Case | Handling / Consideration |
|---|---|
| Two users attempt to reserve the final seats | Conditional database updates and transactions protect capacity. |
| User abandons checkout | Pending reservation expires after five minutes and seats are released. |
| User requests more tickets than available | Backend availability validation rejects the reservation. |
| User tries booking without logging in | Protected API returns an unauthorized response. |
| Attendee accesses admin functionality | Role-based authorization rejects the request. |
| Payment signature is invalid | Server-side payment verification rejects the transaction. |
| Payment amount or currency differs | Payment details are checked before confirmation. |
| Payment verification is repeated | Existing successful payment and reservation states are checked to avoid duplicate ticket generation. |
| Invalid QR code is scanned | Backend rejects tokens that do not match a ticket. |
| Already-used ticket is scanned | Ticket status prevents a second check-in. |
| Two administrators scan the same ticket simultaneously | Atomic conditional updates ensure only one successful check-in. |
| Inactive event is requested | Backend validates event active status before allowing booking. |
| Event capacity is reduced below existing commitments | Capacity updates are validated against booked and reserved seats. |
| Payment notification is delayed | Payment and reservation states must be reconciled before confirmation. |

### Concurrency Handling

Two important operations require protection against simultaneous requests:

**Seat Reservation**

A conditional database update ensures that available capacity is checked while seats are being reserved.

**Ticket Check-in**

An atomic update changes the ticket from `VALID` to `USED` only if it is still valid.

This prevents two simultaneous scans from successfully checking in the same ticket.

### Payment and Reservation Reconciliation

A payment may be completed near or after the reservation expiry time.

This requires careful reconciliation between the payment gateway and the application's reservation records. Such exceptional cases should not automatically be treated as confirmed bookings without validating the payment and reservation state.

---

## 🔐 Security Considerations

The application implements the following security measures:

- Password hashing using bcryptjs.
- Authentication through NextAuth.js.
- Protected API routes.
- Role-based authorization for administrative operations.
- Backend payment signature verification.
- Unique randomly generated QR tokens.
- Database validation during ticket check-in.
- Environment variables for sensitive credentials.
- Exclusion of `.env` files from Git version control.
- Server-side ownership checks for attendee booking information.

Payment and administrative operations are not trusted solely on the basis of frontend requests.

---

## 📂 Project Structure

The main application structure is organized as follows:

```text
bookmytickets/
│
├── app/
│   ├── admin/
│   │   ├── attendees/
│   │   ├── check-in/
│   │   ├── events/
│   │   └── page.tsx
│   │
│   ├── api/
│   │   ├── admin/
│   │   ├── events/
│   │   ├── payments/
│   │   ├── reservations/
│   │   ├── my-bookings/
│   │   ├── webhooks/
│   │   └── cron/
│   │
│   ├── book/
│   ├── login/
│   ├── register/
│   ├── my-bookings/
│   ├── generated/
│   └── page.tsx
│
├── components/
├── lib/
├── prisma/
│   └── schema.prisma
│
├── public/
├── auth.ts
├── prisma.config.ts
├── package.json
├── package-lock.json
└── README.md
```

*Note: This is a high-level representation of the application structure.*

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js 20 or later.
- npm.
- Git.
- PostgreSQL database or Neon account.
- Razorpay account for test credentials.

### Step 1: Clone the Repository

```bash
git clone https://github.com/ashimasingh014-collab/bookmytickets.git

cd bookmytickets
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root.

Add the required environment variables using your own credentials.

See the [Environment Variables](#-environment-variables) section below.

### Step 4: Generate Prisma Client

```bash
npx prisma generate
```

Ensure your PostgreSQL database is configured and synchronized with the Prisma schema.

### Step 5: Start the Development Server

```bash
npm run dev
```

Open the application at:

http://localhost:3000

### Step 6: Create a Production Build

```bash
npm run build
```

This verifies that the application can compile for production deployment.

---

## 🔑 Environment Variables

The application uses environment variables to configure its database, authentication, payment integration and scheduled tasks.

Create a `.env` file with the following structure:

```env
DATABASE_URL="your_postgresql_connection_string"

AUTH_SECRET="your_auth_secret"

CRON_SECRET="your_cron_secret"

RAZORPAY_KEY_ID="your_razorpay_test_key_id"

RAZORPAY_KEY_SECRET="your_razorpay_test_key_secret"

RAZORPAY_WEBHOOK_SECRET="your_razorpay_webhook_secret"
```

### Important Security Notes

- Replace placeholder values with your own credentials.
- Use Razorpay Test Mode credentials for local testing.
- Never commit `.env` to GitHub.
- Configure production environment variables through Vercel project settings.
- Never share database URLs, authentication secrets or payment credentials publicly.

---

## ☁️ Deployment

The application is deployed using Vercel and connected to GitHub.

### Deployment Configuration

| Component | Service |
|---|---|
| Application Hosting | Vercel |
| Source Code | GitHub |
| Database | Neon PostgreSQL |
| Payment Gateway | Razorpay Test Mode |

### Deployment Workflow

```text
Local Development
       |
       v
    Git Commit
       |
       v
   GitHub Main
       |
       v
 Vercel Deployment
       |
       v
  Live Application
```

Changes pushed to the connected GitHub branch trigger a new Vercel deployment.

### Live Application

https://bookmytickets-g1ksqnbwf-nonno1.vercel.app

### Source Code

https://github.com/ashimasingh014-collab/bookmytickets

---

## 🧪 Testing and Validation

The following workflows have been tested during development:

| Test Area | Validation |
|---|---|
| Authentication | Registration and login |
| Event Listing | Active event retrieval |
| Reservation | Ticket quantity and availability |
| Reservation Expiry | Five-minute reservation handling |
| Payment | Razorpay Test Mode checkout |
| Payment Verification | Signature and transaction validation |
| Booking Confirmation | Confirmed reservation state |
| QR Generation | Individual QR ticket generation |
| My Bookings | Booking and ticket history |
| Admin Dashboard | Booking and revenue statistics |
| Event Management | Event creation, editing and deactivation |
| Attendee Management | Search and booking history |
| QR Check-in | Valid, invalid and duplicate ticket scans |

The application has been deployed and its hosted booking and administrative workflows have also been tested.

---

## 📸 Application Screenshots

Screenshots of the actual deployed application can be added to the repository under:

```text
public/screenshots/
```

Suggested screenshot collection:

| Screenshot | File Name |
|---|---|
| Homepage | `homepage.png` |
| Booking Page | `booking.png` |
| My Bookings | `my-bookings.png` |
| Digital QR Ticket | `qr-ticket.png` |
| Admin Dashboard | `admin-dashboard.png` |
| Event Management | `event-management.png` |
| QR Check-in | `qr-checkin.png` |

Once the screenshots are added, they can be displayed in this section using Markdown image links.

---

## 🚧 Limitations and Future Improvements

The current implementation provides the core event booking and ticket management workflow. Some areas can be enhanced further.

### Current Limitations

- Razorpay is configured in Test Mode; live payment processing is not enabled.
- Payment reconciliation for delayed or expired reservations requires additional hardening.
- Automated end-to-end test coverage can be expanded.
- Persistent webhook event tracking can improve duplicate notification handling.

### Future Improvements

- Enable Razorpay Live Mode after completing payment gateway onboarding.
- Improve payment failure and refund reconciliation.
- Add persistent webhook event processing records.
- Introduce automated unit and integration tests.
- Add email notifications for booking confirmation.
- Provide downloadable reports for administrators.
- Improve monitoring and error reporting.
- Add additional event analytics.

---

## 🎓 Learning Outcomes

Developing BookMyTickets provided practical experience with:

- Full-stack web application development.
- Authentication and role-based authorization.
- Relational database design.
- Type-safe database operations using Prisma.
- Transactional seat reservation.
- Handling concurrent booking requests.
- External payment gateway integration.
- Backend payment verification.
- QR code generation and validation.
- Secure administrative operations.
- Deployment and environment configuration.

---

## 🏁 Conclusion

BookMyTickets demonstrates how a real-world event ticketing platform can be designed and implemented using modern full-stack technologies.

It combines event management, temporary seat reservations, payment verification, unique QR-based tickets and administrative check-in functionality into a single application.

The project emphasizes important engineering concepts such as data consistency, concurrency control, secure authorization, payment validation and reliable ticket verification.

**The goal is to provide a reliable, secure and manageable digital ticket booking solution for college festivals.**

---

### 👩‍💻 Project Repository

**BookMyTickets**

- Live Application: https://bookmytickets-g1ksqnbwf-nonno1.vercel.app
- GitHub: https://github.com/ashimasingh014-collab/bookmytickets

⭐ If you find this project interesting, consider starring the repository!