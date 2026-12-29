# BookMyTickets – College Fest Ticket Booking Platform

**BookMyTickets** is a full-stack web application designed to simplify ticket booking and event management for college festivals. It provides attendees with an easy way to discover events, reserve tickets, make payments, and access QR-based tickets. Administrators can manage events, monitor bookings, track payments, and verify tickets during entry.

The application focuses on reliable seat reservation, payment verification, prevention of duplicate bookings, and secure ticket validation.

## 🌐 Project Links

- **Live Application:** https://bookmytickets-qbg3z022v-nonno1.vercel.app
- **GitHub Repository:** https://github.com/ashimasingh014-collab/bookmytickets

---

## 1. Key Features

### Attendee

- User registration and login.
- Browse available and active events.
- Select the number of tickets to reserve.
- Temporarily reserve seats for 5 minutes.
- Complete checkout through Razorpay (Test Mode).
- View booking history and reservation status.
- Generate and view unique QR-based tickets after successful payment.
- View individual ticket status.

### Administrator

- Secure administrator authentication and role-based access.
- Dashboard displaying booking statistics and revenue.
- Create, edit, and deactivate events.
- Manage event pricing and capacity.
- Search registered attendees.
- View attendee profiles and booking history.
- Monitor reservations and payment information.
- Scan QR tickets to verify entry.
- Prevent duplicate ticket check-ins.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack framework and application routing |
| React 19 | Component-based user interface |
| TypeScript | Static typing and improved maintainability |
| Tailwind CSS | User interface styling |
| PostgreSQL (Neon) | Relational database |
| Prisma ORM | Database queries and schema management |
| NextAuth.js | Authentication and session management |
| bcryptjs | Password hashing |
| Razorpay | Payment gateway integration |
| qrcode | QR ticket generation |
| html5-qrcode | Camera-based QR scanning |
| Vercel | Application hosting and deployment |
| Git and GitHub | Version control and source management |

---

## 3. Technical Architecture

The application follows a full-stack architecture in which the frontend, backend API routes, authentication layer, and database work together.

### Application Flow

1. An attendee registers or logs into the application.
2. The application retrieves active events from the database.
3. The attendee selects an event and ticket quantity.
4. The backend validates availability and creates a temporary reservation.
5. The attendee completes payment through Razorpay.
6. The backend verifies the payment signature and payment details.
7. After successful verification, the reservation is confirmed and unique ticket records are generated.
8. Each ticket receives a unique QR token.
9. An administrator scans the QR code to validate the ticket and record check-in.

### Main Components

- **Frontend:** Next.js pages and React components.
- **Backend:** Next.js API routes for reservations, payments, event management, and ticket verification.
- **Authentication:** NextAuth.js with role-based authorization.
- **Database:** PostgreSQL accessed through Prisma ORM.
- **Payment:** Razorpay order creation and payment verification.
- **Ticketing:** Unique QR tokens associated with individual ticket records.
- **Deployment:** Vercel connected to the GitHub repository.

---

## 4. Important Technical Decisions

### 4.1 Next.js for Full-Stack Development

Next.js was selected because it supports frontend rendering and backend API routes within a single project.

**Reasoning:**
- Avoids maintaining separate frontend and backend applications.
- Supports server-side database operations.
- Provides structured routing and API handling.
- Simplifies deployment through Vercel.

**Implication:** Frontend and backend share a codebase, making development and deployment simpler. However, server-side operations must be carefully separated from client-side components.

### 4.2 PostgreSQL with Prisma ORM

PostgreSQL was selected as the relational database because the application contains interconnected entities such as users, events, reservations, payments, and tickets.

Prisma provides a type-safe way to interact with the database.

**Reasoning:**
- Maintains relationships between booking records and users.
- Supports database transactions.
- Helps enforce unique constraints.
- Makes database queries easier to maintain.

**Implication:** Database schema changes require migrations and careful synchronization between the application and database.

### 4.3 Temporary Seat Reservation

A reservation is initially created with a `PENDING` status and a five-minute expiry time.

The system tracks booked and reserved seats separately.

Available seats are calculated as:

`Available Seats = Capacity - Booked Seats - Reserved Seats`

Expired pending reservations are released so that seats become available again.

**Reasoning:** This prevents abandoned reservations from permanently blocking event capacity.

**Implication:** Reservation expiry must be handled reliably, and seat counters must remain consistent when reservations expire, are cancelled, or become confirmed.

### 4.4 Payment Verification with Razorpay

Razorpay was selected to handle payment processing.

The application uses Razorpay Test Mode for development and testing.

The backend verifies payment signatures using HMAC SHA-256 and checks relevant payment details, including the order, amount, currency, and captured payment status.

**Reasoning:** Payment verification must happen on the backend rather than trusting a successful frontend checkout response.

**Implication:** Payment processing involves an external service, so network failures, delayed callbacks, and repeated notifications must be considered.

### 4.5 Unique QR-Based Tickets

Each confirmed ticket receives a unique, randomly generated token.

The QR code represents this token and is associated with an individual ticket in the database.

**Reasoning:** Every ticket needs an independently verifiable identity, including when a reservation contains multiple tickets.

**Implication:** QR codes must be validated against database records. A QR image alone should never be treated as proof of a valid ticket.

### 4.6 Role-Based Access Control

The application supports two roles:

- `ATTENDEE`
- `ADMIN`

Administrative pages and APIs check the authenticated user's role before allowing access.

**Reasoning:** Event management, attendee information, and check-in operations should not be available to ordinary attendees.

**Implication:** Authorization must be enforced on the backend as well as in the user interface.

---

## 5. Database Design

The application uses the following main entities:

| Model | Responsibility |
|---|---|
| User | Stores user information and roles |
| Event | Stores event details, price, and capacity |
| Reservation | Tracks ticket quantities and reservation status |
| Payment | Stores payment order and transaction information |
| Ticket | Stores individual ticket records, QR tokens, and check-in status |

### Important Status Values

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

These statuses help distinguish between a temporary reservation, a completed payment, and a ticket that has already been used.

---

## 6. Identified Edge Cases and Handling

A ticket booking system must account for more than the normal successful booking flow.

The following edge cases were considered during implementation:

| Edge Case | Handling |
|---|---|
| Two users attempt to reserve the last available seats | Conditional database updates and transactions protect event capacity. |
| User abandons a reservation | Pending reservations expire after five minutes and reserved seats are released. |
| User attempts to reserve more tickets than available | Backend availability validation prevents the reservation. |
| Unauthenticated user attempts booking | Protected APIs reject the request. |
| Attendee attempts administrative actions | Role-based authorization rejects unauthorized access. |
| Payment signature is invalid | Backend payment verification rejects the transaction. |
| Payment amount or currency does not match | Payment verification checks transaction details before confirmation. |
| Payment is repeated or verification is retried | Existing successful payment and confirmed reservation states are checked to avoid duplicate ticket creation. |
| Invalid QR code is scanned | The check-in API rejects tokens that do not match a ticket. |
| Ticket is scanned more than once | Ticket status and an atomic database update prevent duplicate check-ins. |
| Inactive event is requested for booking | The backend checks event availability and active status. |
| Event capacity is reduced below existing commitments | Event updates are validated against booked and reserved seats. |
| Payment notification arrives after reservation expiry | The payment and reservation state must be reconciled; such cases require careful handling rather than automatically assuming a valid booking. |

### Concurrency Considerations

Seat reservation and ticket check-in are operations where simultaneous requests can cause inconsistent results if implemented incorrectly.

The application uses database transactions and conditional updates for critical operations such as reserving seats and marking tickets as used.

This helps prevent overbooking and duplicate check-ins.

---

## 7. Security Considerations

- Passwords are hashed using bcryptjs rather than stored as plain text.
- Authentication is handled through NextAuth.js.
- Sensitive operations require authenticated sessions.
- Administrator operations require the `ADMIN` role.
- Payment signatures are verified on the backend.
- QR tokens are randomly generated and validated against database records.
- Database credentials and payment secrets are configured through environment variables.
- Secret environment files are excluded from version control.

---

## 8. Local Setup Instructions

### Prerequisites

Make sure the following are installed:

- Node.js 20 or later.
- npm.
- Git.
- A PostgreSQL database (Neon can be used).
- Razorpay test account credentials.

### Step 1: Clone the repository

```bash
git clone https://github.com/ashimasingh014-collab/bookmytickets.git
cd bookmytickets
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Configure environment variables

Create a `.env` file in the root directory.

Add the following variables using your own credentials:

```env
DATABASE_URL="your_postgresql_connection_string"
AUTH_SECRET="your_auth_secret"
CRON_SECRET="your_cron_secret"

RAZORPAY_KEY_ID="your_razorpay_test_key_id"
RAZORPAY_KEY_SECRET="your_razorpay_test_key_secret"
RAZORPAY_WEBHOOK_SECRET="your_razorpay_webhook_secret"
```

**Important:** Never commit the `.env` file or publish actual credentials in the repository.

### Step 4: Generate Prisma Client

```bash
npx prisma generate
```

Ensure the database schema is synchronized with your configured PostgreSQL database using the project's Prisma migration or synchronization workflow.

### Step 5: Start the development server

```bash
npm run dev
```

Open:

http://localhost:3000

### Step 6: Create a production build

```bash
npm run build
```

This checks whether the application can be compiled for production.

---

## 9. Deployment

The application is deployed on Vercel.

The GitHub repository is connected to Vercel so that changes pushed to the configured branch can trigger new deployments.

### Deployment Components

- **Source Code:** GitHub
- **Hosting:** Vercel
- **Database:** Neon PostgreSQL
- **Payment Gateway:** Razorpay Test Mode

Environment variables must also be configured in the Vercel project settings.

---

## 10. Testing and Validation

The following application workflows have been tested:

- User registration and authentication.
- Event listing and booking.
- Ticket quantity and pricing calculations.
- Temporary reservation and expiry handling.
- Razorpay Test Mode checkout.
- Payment verification and booking confirmation.
- QR ticket generation.
- Admin dashboard statistics.
- Event creation, editing, and deactivation.
- Attendee search and booking history.
- Valid, invalid, and duplicate QR check-in attempts.

The application has also been deployed and tested through its hosted Vercel URL.

---

## 11. Limitations and Future Improvements

The current application uses Razorpay Test Mode. Live payment processing has not been enabled.

Potential future improvements include:

- Enable live payments after completing payment gateway onboarding and production configuration.
- Improve payment reconciliation for delayed or expired payments.
- Add persistent webhook event tracking for stronger duplicate-event handling.
- Add automated integration and end-to-end tests.
- Add email notifications for booking confirmation.
- Improve reporting and downloadable event analytics.
- Add more advanced monitoring and operational error reporting.

---

## 12. Conclusion

BookMyTickets demonstrates the implementation of a full-stack event ticketing platform with authentication, temporary seat reservation, payment verification, QR-based ticket generation, and administrator-controlled check-in.

The project explores important real-world application concerns such as database consistency, concurrent reservations, payment validation, access control, and duplicate ticket prevention.

**The main objective is to provide a reliable and manageable ticket booking solution for college festivals.**