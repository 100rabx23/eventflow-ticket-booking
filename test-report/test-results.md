# Test Execution Report

**Execution Date:** 2026-12-13  
**Total Suites:** 4 test files (3 Backend, 1 Frontend)  
**Total Tests:** 46 passed, 0 failed  

---

## 1. Backend API & Integration Tests (Vitest + Supertest + SQLite)

Command: `cd backend && npm run test:coverage`

- **Test Files:** 3 passed (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`)
- **Tests:** 40 passed (40)
- **Duration:** 29.60s

### Suite Breakdown

- `tests/auth.test.ts` — **12 passed**
  - Successful user registration without exposing `passwordHash`
  - Duplicate email rejection (`409 Conflict`)
  - Input validation (`400 Bad Request`)
  - Privilege escalation rejection (`403 Forbidden`) & bootstrap admin creation
  - Login with valid/invalid credentials (`200` / `401`)
  - Protected route JWT enforcement (`401` missing/invalid, `200` valid)
  - Admin RBAC enforcement (`403` for `USER` role)
- `tests/events.test.ts` — **13 passed**
  - Admin event creation (`201`) & non-admin rejection (`403`)
  - Duplicate `eventCode` rejection on create and update (`409`)
  - Listing upcoming events sorted ascending by `dateTime` (excluding past events)
  - Search & filter by `name`, `venue`, `category`, `minPrice`/`maxPrice`, `startDate`/`endDate`
  - Admin update (`200`) and delete (`200`) with RBAC checks (`403`)
- `tests/bookings.test.ts` — **15 passed**
  - Single & multiple ticket booking with seat decrement and total price calculation
  - Historical `ticketPriceAtBooking` preservation after event price changes
  - Rejection of `0`, negative, and decimal ticket quantities without modifying seats
  - Rejection of bookings exceeding `availableSeats` and past/started events
  - Concurrent booking oversell protection (`Promise.all` race test)
  - Admin `add-seats` (`200`) & non-admin rejection (`403`)
  - Owner-only cancellation (`200`), non-owner rejection (`403`), duplicate cancel rejection (`400`), post-start cancel rejection (`400`), and exact-once seat restoration

### V8 Code Coverage (Backend)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
|---|---:|---:|---:|---:|
| `src/modules/auth` | 100.00 | 95.23 | 100.00 | 100.00 |
| `src/modules/bookings` | 93.36 | 78.37 | 100.00 | 93.36 |
| `src/modules/events` | 91.50 | 69.23 | 100.00 | 91.50 |
| `src/utils/errors.ts` | 94.11 | 100.00 | 85.71 | 94.11 |
| `src/middleware/auth.ts` | 86.66 | 81.81 | 100.00 | 86.66 |
| **All files (incl. seed & server entry)** | **76.28** | **73.94** | **92.30** | **76.28** |

---

## 2. Frontend Component & Interaction Tests (Vitest + React Testing Library)

Command: `cd frontend && npm test`

- **Test Files:** 1 passed (`src/test/app.test.tsx`)
- **Tests:** 6 passed (6)
- **Duration:** 5.43s

### Test Cases

1. `LoginPage`: Validates empty submission and displays accessible alert message.
2. `RegisterPage`: Toggles password visibility and validates minimum password length.
3. `EventCard`: Disables "Book Now" button for sold-out and already-started events.
4. `EventsPage`: Renders upcoming events and triggers `eventsApi.search` on category filter selection.
5. `BookingModal`: Dynamically recalculates total price when ticket quantity changes and submits booking.
6. `MyBookingsPage`: Displays `CONFIRMED` / `CANCELLED` status and cancels a booking via `ConfirmDialog`.
