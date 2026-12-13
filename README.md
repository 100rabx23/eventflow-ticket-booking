# EventFlow — Event Ticket Booking System

A full-stack, production-hardened **Event Ticket Booking System** built with **Test-Driven Development (TDD)** for the Incubyte TDD Kata assessment, styled as a responsive BookMyShow-inspired Indian live-events platform (`₹` INR) with Razorpay Demo Checkout.

---

## 1. Project Overview

EventFlow enables users to discover upcoming live events across Indian cities, search and filter by category, city, venue, date range, and price, reserve tickets via an atomic transactional booking flow and Razorpay Demo Checkout (`UPI`, `Card`, `Netbanking`, `Wallets`), receive HMAC-signed QR ticket passes, and manage cancellations. Administrators manage events, seat inventory, revenue/payment logs, QR entry verification, and audit trails through a dedicated Admin Console.

---

## 2. Features

- **Multi-Method Authentication & Session Security**:
  - Email & Password registration/login with `bcryptjs` password hashing.
  - Mobile OTP (`+91`) login with 5-minute TTL, attempt limits, and production OTP suppression.
  - Demo Google Sign-In (`POST /api/auth/google`) restricted from hijacking `LOCAL` or `ADMIN` accounts.
  - JWT bearer tokens with `tokenVersion` revocation (`POST /api/auth/logout`) and sliding-window auth rate limiting.
- **Role-Based Access Control (RBAC)**:
  - `USER` and `ADMIN` roles enforced by `authenticate` and `authorizeAdmin` backend middleware.
  - Safe admin creation via `prisma/seed.ts` or `ADMIN_BOOTSTRAP_SECRET`.
- **Event Management & Discovery**:
  - Admin CRUD (`POST`, `PUT`, `DELETE /api/events`) and `+ Seats` (`POST /api/events/:id/add-seats`) with unique `eventCode` enforcement.
  - Upcoming events list (`GET /api/events`) and multi-criteria search (`GET /api/events/search` by `q`, `name`, `venue`, `city`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`).
- **Transactional Ticket Booking & Razorpay Demo Checkout (INR `₹`)**:
  - Enforces whole-number ticket quantities (`>= 1`), blocks past/started events, preserves `ticketPriceAtBooking` and `totalPrice`, and prevents concurrent overselling via atomic Prisma `$transaction` + conditional `updateMany`.
  - Persistent `PaymentOrder` idempotency (`CREATED` → `PAID`) and HMAC-SHA256 signature verification (`POST /api/payments/create-order`, `verify-and-book`, `demo-checkout`, `simulate-failure`).
- **Signed QR Ticket Passes & Cancellation**:
  - Generates HMAC-SHA256 signed `ticketCode` (`EF-...`) rendered as an SVG QR pass.
  - Admin QR check-in verification (`POST /api/bookings/verify-ticket`) prevents fake or cancelled tickets and blocks duplicate check-in scans (`checkedInAt`).
  - Owner-only cancellation (`POST /api/bookings/:id/cancel`) before event start with exact-once seat restoration.
- **Responsive UI & Accessibility**:
  - Full-width BookMyShow-inspired layout, desktop filter sidebar, mobile filter drawer, `ErrorBoundary`, animated toasts, and `@media (prefers-reduced-motion: reduce)` support.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons, Fetch API |
| **Backend** | Node.js, TypeScript, Express.js, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Node `crypto` |
| **Database** | Prisma ORM v6, SQLite (persistent file-based `dev.db` & `test.db`) |
| **Testing** | Vitest, Supertest, React Testing Library, `jsdom` |

---

## 4. Architecture Overview

- **Backend (`backend/`)**: Modular layered architecture separating HTTP routing (`*.routes.ts`), Zod request validation (`*.schema.ts`), controllers (`*.controller.ts`), transactional services (`*.service.ts`), security/auth middleware (`auth.ts`, `security.ts`, `errorHandler.ts`), crypto/audit helpers (`ticketCrypto.ts`, `auditLog.ts`), and Prisma ORM (`config/prisma.ts`).
- **Frontend (`frontend/`)**: SPA using `ErrorBoundary`, `ToastProvider`, `AuthContext` (persisted JWT session + server-side logout revocation), typed `services/api.ts`, reusable components (`Navbar`, `EventCard`, `BookingModal`, `TicketQrPass`, `ConfirmDialog`, `Skeletons`), and route-guarded pages.

---

## 5. Project Folder Structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # 5 Prisma SQLite migrations
│   │   ├── schema.prisma        # User, OtpVerification, Event, Booking, PaymentOrder, AuditLog
│   │   └── seed.ts              # Seeds admin, user, and 8 Indian-mode upcoming events
│   ├── src/
│   │   ├── config/              # env.ts, prisma.ts
│   │   ├── middleware/          # auth.ts, security.ts, errorHandler.ts
│   │   ├── modules/
│   │   │   ├── admin/           # /api/admin/overview
│   │   │   ├── auth/            # register, login, otp/send, otp/verify, google, logout
│   │   │   ├── bookings/        # book, add-seats, me, cancel, verify-ticket
│   │   │   ├── events/          # CRUD, upcoming list, search/filter
│   │   │   └── payments/        # create-order, verify-and-book, demo-checkout, simulate-failure
│   │   ├── utils/               # errors.ts, ticketCrypto.ts, auditLog.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                   # auth, events, bookings, payments, security suites
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.ts
├── frontend/
│   ├── public/logo.jpg          # Generated EventFlow brand logo
│   ├── src/
│   │   ├── components/          # Navbar, EventCard, BookingModal, TicketQrPass, ConfirmDialog, ErrorBoundary, Skeletons
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── pages/               # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminDashboardPage
│   │   ├── services/            # Typed Fetch API client
│   │   ├── test/                # React Testing Library suite
│   │   ├── types/               # TypeScript domain interfaces
│   │   ├── utils/               # currency.ts (INR formatting)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── prompts/                     # Complete unedited AI session history
├── screenshots/                 # Application screenshots
├── test-report/                 # Executed test report
└── README.md
```

---

## 6. Prerequisites

- **Node.js** >= 20.x (tested on v25.1.0)
- **npm** >= 10.x (tested on v11.6.2)
- **Git**

---

## 7. Backend Installation

```bash
cd backend
npm install
```

---

## 8. Frontend Installation

```bash
cd frontend
npm install
```

---

## 9. Database Configuration & Migrations

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

---

## 10. Environment Variable Setup

**Backend (`backend/.env`):**
```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="change-this-to-a-long-random-secret-in-production"
JWT_EXPIRES_IN="7d"
ADMIN_BOOTSTRAP_SECRET="change-this-admin-bootstrap-secret"
CORS_ORIGIN="http://localhost:5173"
RAZORPAY_KEY_ID="rzp_test_eventflow_demo"
RAZORPAY_KEY_SECRET="change-this-razorpay-secret"
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:4000/api
```

---

## 11. Database Seeding

```bash
cd backend
npm run prisma:seed
```

Seeded accounts:
- **Admin:** `admin@eventflow.io` / `Admin@12345`
- **Customer:** `alex@eventflow.io` / `User@12345`

---

## 12. How to Run the Application

**Terminal 1 — Backend API (`http://localhost:4000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend SPA (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

## 13. API Documentation

All protected endpoints require `Authorization: Bearer <jwt_token>`.

### Auth
- `POST /api/auth/register` — Register a `USER` (or `ADMIN` with valid `adminSecret`).
- `POST /api/auth/login` — Authenticate with email & password, returns `{ user, token }`.
- `POST /api/auth/otp/send` & `POST /api/auth/otp/verify` — Indian mobile `+91` OTP flow.
- `POST /api/auth/google` — Demo Google Sign-In (non-production, non-admin/non-local only).
- `POST /api/auth/logout` — Revokes active JWT via `tokenVersion` increment.

### Events
- `GET /api/events` — List upcoming events sorted by `dateTime` ascending.
- `GET /api/events/search?q=&name=&venue=&city=&category=&minPrice=&maxPrice=&startDate=&endDate=` — Search & filter events.
- `POST /api/events` *(Admin only)* — Create event (enforces unique `eventCode`).
- `PUT /api/events/:id` *(Admin only)* — Update event.
- `DELETE /api/events/:id` *(Admin only)* — Delete event.

### Bookings & Payments
- `POST /api/events/:id/book` — Book `{ "tickets": 2 }` atomically.
- `POST /api/events/:id/add-seats` *(Admin only)* — Add `{ "seats": 50 }` to an event.
- `GET /api/bookings/me` — List logged-in user's bookings and signed `ticketCode`.
- `POST /api/bookings/:id/cancel` — Owner-only cancellation before event start; restores seats once.
- `POST /api/bookings/verify-ticket` *(Admin only)* — Single-use HMAC QR ticket verification (`checkedInAt`).
- `POST /api/payments/create-order`, `/verify-and-book`, `/demo-checkout`, `/simulate-failure` — Razorpay INR Demo Checkout endpoints.
- `GET /api/admin/overview` *(Admin only)* — Revenue stats, recent bookings, and `AuditLog`.

---

## 14. Testing Instructions

```bash
# Backend (56 tests across 5 suites)
cd backend
npm test

# Frontend (7 tests + TypeScript & Vite production build)
cd frontend
npm test
npm run build
```

---

## 15. Test Execution Results

All **63 automated tests** pass:
- **Backend (`backend/tests/`):** **56 / 56 passed** (`auth.test.ts`: 15, `events.test.ts`: 13, `bookings.test.ts`: 15, `payments.test.ts`: 5, `security.test.ts`: 8).
- **Frontend (`frontend/src/test/app.test.tsx`):** **7 / 7 passed**, and `tsc -b && vite build` succeeded cleanly.

Full details are recorded in [`test-report/test-results.md`](test-report/test-results.md).

---

## 16. Screenshots

See [`screenshots/README.md`](screenshots/README.md) for the list of application screenshots to capture locally from `http://localhost:5173`.

---

## 17. Deployment

1. **Backend:** Run `npm run build` in `backend/`, `npx prisma migrate deploy`, set `NODE_ENV=production` with strong `JWT_SECRET`, `RAZORPAY_KEY_SECRET`, and `CORS_ORIGIN`, then `npm start`.
2. **Frontend:** Set `VITE_API_URL` to your deployed backend URL, run `npm run build` in `frontend/`, and deploy `dist/` to Vercel, Netlify, or Cloudflare Pages.

---

## 18. My AI Usage

### AI Tools Used
- **Google Antigravity** (powered by Gemini 4 Hydrogen) was used inside the IDE for development, testing, and security auditing, including its image generation capability for the EventFlow logo (`frontend/public/logo.jpg`).

### Tasks AI Helped With
- **Architecture & Schema Design:** Designing Prisma SQLite models (`User`, `OtpVerification`, `Event`, `Booking`, `PaymentOrder`, `AuditLog`) and Zod schemas.
- **Test-Driven Development (TDD):** Writing Red-Green test suites first in Vitest + Supertest (auth, events, booking concurrency, Razorpay idempotency, security regression tests) and React Testing Library tests.
- **Full-Stack Implementation & UI Redesign:** Implementing Express controllers/services, atomic Prisma transactions, and the BookMyShow-inspired React + Tailwind CSS frontend with Razorpay Demo Checkout and SVG QR ticket passes.
- **Independent Security Auditing:** Identifying and fixing real vulnerabilities (Google demo account takeover, single-use QR check-in enforcement, `PaymentOrder` replay idempotency, JWT `tokenVersion` revocation, and production OTP suppression).

### How Generated Code & Suggestions Were Reviewed
- Every generated module was verified against real SQLite migrations, Supertest HTTP assertions, and `tsc -b && vite build`.
- An independent re-audit was executed to expose and patch regressions with failing-first tests before re-running the full 63-test suite.

### Reflection on Workflow Impact
- Combining Red-Green TDD with AI assistance accelerated boilerplate and edge-case test generation, while requiring strict verification to catch security assumptions (such as demo OAuth account matching and single-use QR validation).
