# Test Execution Report

**Execution Date:** 2026-12-13  
**Total Suites:** 6 test files (5 Backend, 1 Frontend)  
**Total Tests:** 63 passed, 0 failed  

---

## 1. Backend API & Security Integration Tests (Vitest + Supertest + SQLite)

Command: `cd backend && npm test`

- **Test Files:** 5 passed (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`, `payments.test.ts`, `security.test.ts`)
- **Tests:** 56 passed (56)
- **Duration:** 46.07s

### Suite Breakdown

- `tests/auth.test.ts` — **15 passed**
  - Registration, duplicate email (`409`), validation (`400`), admin bootstrap secret (`403` without secret), login (`200`/`401`), JWT RBAC, Mobile OTP (`+91`) send/verify, and Google Sign-In.
- `tests/events.test.ts` — **13 passed**
  - Admin CRUD, unique `eventCode` enforcement (`409`), upcoming event sorting, multi-criteria search/filter, and non-admin RBAC (`403`).
- `tests/bookings.test.ts` — **15 passed**
  - Ticket validation (`0`, negative, decimal rejected), past-event rejection, historical price preservation, concurrent booking oversell protection, admin `add-seats`, owner-only cancellation, duplicate cancel rejection, and exact-once seat restoration.
- `tests/payments.test.ts` — **5 passed**
  - Razorpay INR order creation (`amountPaise`), seat availability check, HMAC-SHA256 signature verification, tampered signature rejection, and `402 PAYMENT_FAILED` simulation.
- `tests/security.test.ts` — **8 passed**
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`), JWT revocation on `POST /api/auth/logout`, `PaymentOrder` replay idempotency (`409`) & cross-user hijacking (`403`), HMAC-signed QR `ticketCode` verification + single-use check-in (`409` on second scan) + cancelled ticket rejection, Google demo account-takeover block (`403`), `429` auth rate limiting, and `GET /api/admin/overview` audit logs.

---

## 2. Frontend Component & Interaction Tests (Vitest + React Testing Library)

Command: `cd frontend && npm test && npm run build`

- **Test Files:** 1 passed (`src/test/app.test.tsx`)
- **Tests:** 7 passed (7)
- **Production Build:** `tsc -b && vite build` succeeded cleanly.
