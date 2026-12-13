# EventFlow — Event Ticket Booking System

A full-stack, production-quality **Event Ticket Booking System** built with **Test-Driven Development (TDD)** for the Incubyte TDD Kata assessment.

---

## 1. Project Overview

EventFlow enables users to discover upcoming live events, search and filter by category, venue, date range, and price, reserve tickets with atomic seat-inventory protection, and manage cancellations. Administrators can create, update, delete, and add seats to events through a dedicated Admin Console.

---

## 2. Features

- **JWT Authentication & RBAC**: Secure registration and login with `bcryptjs` password hashing, JWT bearer tokens, and `USER` / `ADMIN` role-based access control.
- **Admin Bootstrap**: Safe admin account creation via database seeding (`prisma/seed.ts`) or `ADMIN_BOOTSTRAP_SECRET` during registration.
- **Event Management (Admin)**: Create, update, delete events, and add seat inventory with unique `eventCode` enforcement.
- **Event Discovery & Search**: List upcoming events sorted chronologically, and filter by keyword, name, venue, category, date range, and price range.
- **Transactional Ticket Booking**:
  - Enforces whole-number ticket quantities (`>= 1`).
  - Prevents booking past or already-started events.
  - Prevents overselling under concurrent booking requests using atomic Prisma SQLite transactions.
  - Preserves `ticketPriceAtBooking` and `totalPrice` even if event pricing changes later.
- **Booking Cancellation**:
  - Owner-only cancellation before event start time.
  - Prevents duplicate cancellations and guarantees exact-once seat restoration.
- **Minimalist Responsive UI**: Built with React, TypeScript, Tailwind CSS, and Lucide icons with loading skeletons, accessible modals, and confirmation dialogs.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons, Fetch API |
| **Backend** | Node.js, TypeScript, Express.js, Zod, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database** | Prisma ORM v6, SQLite (persistent file-based `dev.db` & `test.db`) |
| **Testing** | Vitest, Supertest, React Testing Library, `@vitest/coverage-v8` |

---

## 4. Architecture Overview

- **Backend (`backend/`)**: Modular layered architecture separating HTTP routing (`*.routes.ts`), request validation (`*.schema.ts`), HTTP controllers (`*.controller.ts`), transactional business logic (`*.service.ts`), middleware (`auth.ts`, `errorHandler.ts`), and Prisma data access (`config/prisma.ts`).
- **Frontend (`frontend/`)**: SPA using `AuthContext` for JWT session management, a typed `services/api.ts` Fetch client, reusable UI components (`Navbar`, `EventCard`, `BookingModal`, `ConfirmDialog`, `Skeletons`), and route-guarded pages (`EventsPage`, `MyBookingsPage`, `AdminDashboardPage`, `LoginPage`, `RegisterPage`).

---

## 5. Project Folder Structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Prisma SQLite migrations
│   │   ├── schema.prisma        # User, Event, Booking models
│   │   └── seed.ts              # Seeds admin, user, and sample events
│   ├── src/
│   │   ├── config/              # env.ts, prisma.ts
│   │   ├── middleware/          # auth.ts (JWT/RBAC), errorHandler.ts
│   │   ├── modules/
│   │   │   ├── auth/            # register, login
│   │   │   ├── bookings/        # book, add-seats, myBookings, cancel
│   │   │   └── events/          # CRUD, upcoming list, search/filter
│   │   ├── utils/               # AppError hierarchy
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                   # Supertest + Vitest TDD suites
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.ts
├── frontend/
│   ├── src/
│   │   ├── components/          # Navbar, EventCard, BookingModal, ConfirmDialog, Skeletons
│   │   ├── context/             # AuthContext
│   │   ├── pages/               # Login, Register, Events, MyBookings, AdminDashboard
│   │   ├── services/            # Typed Fetch API client
│   │   ├── test/                # React Testing Library suite
│   │   ├── types/               # TypeScript domain interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── prompts/                     # Unedited AI session history
├── screenshots/                 # Application screenshots
├── test-report/                 # Executed test & coverage report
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

The backend uses **Prisma ORM** with a persistent **SQLite** database (`backend/prisma/dev.db` for development and `backend/prisma/test.db` for automated tests).

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
```

---

## 10. Environment Variable Setup

Copy the example environment files and customize secrets as needed:

**Backend (`backend/.env`):**
```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="change-this-to-a-long-random-secret-in-production"
JWT_EXPIRES_IN="7d"
ADMIN_BOOTSTRAP_SECRET="change-this-admin-bootstrap-secret"
CORS_ORIGIN="http://localhost:5173"
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:4000/api
```

---

## 11. Database Seeding

Seed an initial Admin account, a regular User account, and 6 upcoming sample events:

```bash
cd backend
npm run prisma:seed
```

Default seeded credentials:
- **Admin:** `admin@eventflow.io` / `Admin@12345`
- **User:** `alex@eventflow.io` / `User@12345`

---

## 12. How to Run the Application

Open two terminals:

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

### Authentication

#### `POST /api/auth/register`
Request:
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "Password123!"
}
```
Response (`201 Created`):
```json
{
  "user": {
    "id": "uuid",
    "name": "Alex Rivera",
    "email": "alex@example.com",
    "role": "USER",
    "createdAt": "2026-12-13T06:00:00.000Z"
  },
  "token": "eyJhbGciOi..."
}
```

#### `POST /api/auth/login`
Request:
```json
{
  "email": "alex@example.com",
  "password": "Password123!"
}
```
Response (`200 OK`): Returns `{ "user": {...}, "token": "..." }`.

### Events

- `GET /api/events` — List all upcoming events (`dateTime >= now`).
- `GET /api/events/search?q=&name=&venue=&category=&minPrice=&maxPrice=&startDate=&endDate=` — Search & filter events.
- `POST /api/events` *(Admin only)* — Create an event (enforces unique `eventCode`).
- `PUT /api/events/:id` *(Admin only)* — Update an event.
- `DELETE /api/events/:id` *(Admin only)* — Delete an event.

### Bookings

- `POST /api/events/:id/book` — Book `{ "tickets": 2 }` for an upcoming event. Returns `201 Created` with `booking` (`ticketPriceAtBooking`, `totalPrice`, `status: "CONFIRMED"`).
- `POST /api/events/:id/add-seats` *(Admin only)* — Add `{ "seats": 50 }` to an event.
- `GET /api/bookings/me` — List logged-in user's bookings.
- `POST /api/bookings/:id/cancel` — Cancel a booking (owner only, before event start; restores seats once).

---

## 14. Testing Instructions

**Backend (Vitest + Supertest + Coverage):**
```bash
cd backend
npm test
npm run test:coverage
```

**Frontend (Vitest + React Testing Library):**
```bash
cd frontend
npm test
```

---

## 15. Test Execution Results

All **46 tests** pass across both suites:
- **Backend:** 40 / 40 passed (`auth.test.ts`: 12, `events.test.ts`: 13, `bookings.test.ts`: 15) with **100%** statement coverage in `src/modules/auth`, **93.36%** in `src/modules/bookings`, and **91.50%** in `src/modules/events`.
- **Frontend:** 6 / 6 passed (`src/test/app.test.tsx`).

Full execution details and coverage tables are recorded in [`test-report/test-results.md`](test-report/test-results.md).

---

## 16. Screenshots

Screenshots of the application are stored in the [`screenshots/`](screenshots/) directory. *(See `screenshots/README.md` for the expected captures when running locally.)*

---

## 17. Deployment

1. **Backend:** Run `npm run build` in `backend/` to compile TypeScript to `dist/`, run `npx prisma migrate deploy`, set production `JWT_SECRET` and `CORS_ORIGIN`, and start with `npm start`.
2. **Frontend:** Set `VITE_API_URL` to your deployed backend URL, run `npm run build` in `frontend/`, and serve the static `dist/` bundle on Vercel, Netlify, or Cloudflare Pages.

---

## 18. My AI Usage

### AI Tools Used
- **Google Antigravity** (powered by Gemini 4 Hydrogen) was used as the primary AI engineering assistant inside the IDE/workspace.

### Tasks AI Helped With
- **Architecture & Schema Design:** Structuring the Prisma SQLite schema (`User`, `Event`, `Booking`), REST API modules, and Zod validation schemas.
- **Test-Driven Development (TDD):** Authoring Red-Green-Refactor test suites first in Vitest + Supertest (including concurrent booking race-condition tests) and React Testing Library component tests.
- **Backend & Frontend Implementation:** Implementing Express controllers/services, atomic Prisma transactions, and the minimalist React + Tailwind CSS UI.
- **Debugging:** Diagnosing and resolving a Node v25 `localStorage` polyfill issue in Vitest `jsdom` tests and TypeScript `vite/client` type definitions.

### How Generated Code & Suggestions Were Reviewed
- Every generated file was inspected, tested against real SQLite migrations and Supertest HTTP assertions, and verified with `tsc -b && vite build` and `vitest run --coverage`.
- Concurrency and cancellation edge cases (atomic `updateMany` seat decrements, conditional `CONFIRMED` -> `CANCELLED` transitions, and historical price preservation) were explicitly verified via automated tests.

### Reflection on Workflow Impact
- Following strict Red-Green-Refactor cycles with AI assistance accelerated boilerplate and test authoring while keeping business rules verifiable at every commit.
