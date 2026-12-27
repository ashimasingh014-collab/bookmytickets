# 🎟️ BookMyTickets

### A Full-Stack Event Ticket Booking Platform

BookMyTickets is a web-based event ticket booking application designed to simplify event reservations and ticket management.

The platform aims to provide attendees with a smooth booking experience while helping organizers manage events, reservations, payments, and ticket verification.

## 🚀 Project Overview

BookMyTickets is being developed using modern web technologies, with a focus on secure authentication, reliable reservation management, database consistency, and QR-based ticketing.

## ✨ Features

### Implemented Features

- User registration and login.
- Secure password hashing using bcryptjs.
- Role-based user structure (Attendee and Admin).
- Event listing and event information.
- Ticket reservation system.
- Temporary seat reservation with a 5-minute expiry.
- Automatic expiration of pending reservations.
- Automatic release of seats after reservation expiry.
- Protected booking routes.
- My Bookings page.
- Unique QR ticket token generation infrastructure.
- QR code image generation for confirmed tickets.

### Planned Features

- Razorpay payment gateway integration.
- Payment verification and webhook handling.
- Automatic ticket confirmation after successful payment.
- Admin dashboard.
- Event creation and management.
- QR code scanning and attendee check-in.
- Transaction history.
- Email booking confirmations.
- Production deployment.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| PostgreSQL | Database |
| Neon | Hosted database |
| Prisma ORM | Database management |
| NextAuth.js | Authentication |
| bcryptjs | Password hashing |
| QRCode | QR code generation |
| Git & GitHub | Version control |
| Vercel | Planned hosting |

## 🏗️ Booking Workflow

1. The user registers or logs in.
2. The user views available events.
3. The user selects the required ticket quantity.
4. The system checks available event capacity.
5. A reservation is created.
6. Reserved seats are temporarily held for five minutes.
7. If the reservation expires, the seats are released.
8. After payment integration, successful payments will confirm reservations.
9. Unique QR tickets will be issued for confirmed bookings.

## 🗄️ Database Models

The application uses PostgreSQL and Prisma ORM.

The main database models include:

- **User:** Stores user information and account roles.
- **Event:** Stores event details, pricing, and capacity.
- **Reservation:** Stores booking quantity, status, and expiry time.
- **Payment:** Stores payment information and transaction status.
- **Ticket:** Stores individual ticket details and unique QR tokens.

## 🔐 Security Features

- Password hashing.
- Authentication using NextAuth.js.
- Protected booking and ticket endpoints.
- Server-side session validation.
- Unique QR ticket tokens.
- Database-backed reservation management.
- Reservation expiry handling.

Further production safeguards, including payment verification and stronger concurrency handling, are still under development.

## ⚙️ Installation and Setup

### Prerequisites

- Node.js 22 or later
- npm
- PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/ashimasingh014-collab/bookmytickets.git
```

### 2. Navigate to the project

```bash
cd bookmytickets
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

```env
DATABASE_URL="YOUR_DATABASE_CONNECTION_STRING"
AUTH_SECRET="YOUR_AUTH_SECRET"
CRON_SECRET="YOUR_CRON_SECRET"
```

Use your own credentials. Never upload your actual `.env` file to GitHub.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Apply database migrations

```bash
npx prisma migrate deploy
```

### 7. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## 📌 Project Status

**Currently under active development.**

The core application, authentication, event listing, reservation workflow, booking history, and QR generation infrastructure have been implemented.

Payment integration, production ticket issuance, organizer features, and deployment are planned next.

**Important:** This project is not yet ready for public paid bookings. Payment verification must be implemented before accepting real payments.

## 🎯 Future Scope

- Complete Razorpay integration.
- Build an event organizer dashboard.
- Implement QR-based ticket scanning.
- Add automated email notifications.
- Improve booking concurrency and payment reliability.
- Deploy the application using Vercel.

## 👩‍💻 Project Information

**Project Name:** BookMyTickets  
**Project Type:** Full-Stack Web Application  
**Development Status:** In Progress

---

<<<<<<< HEAD
*BookMyTickets — Making event booking simpler, smarter, and more convenient.*
=======
*BookMyTickets — Making event booking simpler, smarter, and more convenient.*
>>>>>>> aab0014 (Update project README)
