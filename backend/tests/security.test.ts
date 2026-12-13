import crypto from 'crypto';
import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { app } from '../src/app';
import { env } from '../src/config/env';

describe('Security Hardening, Idempotency, QR Verification & Admin Audit', () => {
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let eventId: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPassword123!',
      role: 'ADMIN',
      adminSecret: 'test-admin-bootstrap-secret',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Rohan Sharma',
      email: 'rohan@example.com',
      password: 'UserPassword123!',
    });
    userToken = userRes.body.token;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Neha Verma',
      email: 'neha@example.com',
      password: 'UserPassword123!',
    });
    otherUserToken = otherRes.body.token;

    const evtRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SEC-2026-01',
        name: 'Security Verified Concert',
        venue: 'NSCI Dome',
        city: 'Mumbai',
        category: 'concert',
        ticketPrice: 1200,
        availableSeats: 20,
        dateTime: futureDate(10),
      });
    eventId = evtRes.body.event.id;
  });

  it('includes security headers on API responses', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  it('revokes JWT immediately upon POST /api/auth/logout', async () => {
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${userToken}`);
    expect(logoutRes.status).toBe(200);

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.status).toBe(401);
  });

  it('prevents payment order replay (idempotency) and cross-user order hijacking', async () => {
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, tickets: 2 });

    const { orderId } = orderRes.body.order;
    const paymentId = 'pay_rzp_replay_test_1';
    const signature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    // Cross-user attempt must fail with 403
    const hijackRes = await request(app)
      .post('/api/payments/verify-and-book')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        eventId,
        tickets: 2,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
        paymentMethod: 'UPI',
      });
    expect(hijackRes.status).toBe(403);

    // Legitimate first verification succeeds
    const firstPay = await request(app)
      .post('/api/payments/verify-and-book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId,
        tickets: 2,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
        paymentMethod: 'UPI',
      });
    expect(firstPay.status).toBe(201);

    // Replay of same orderId must fail with 409 Conflict
    const replayPay = await request(app)
      .post('/api/payments/verify-and-book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId,
        tickets: 2,
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_rzp_replay_test_2',
        razorpay_signature: crypto
          .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
          .update(`${orderId}|pay_rzp_replay_test_2`)
          .digest('hex'),
        paymentMethod: 'UPI',
      });
    expect(replayPay.status).toBe(409);

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body.events[0].availableSeats).toBe(18);
  });

  it('generates signed QR ticketCode and verifies/rejects cancelled tickets', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const { id: bookingId, ticketCode } = bookRes.body.booking;
    expect(ticketCode).toMatch(/^EF-[A-F0-9]{8}-[A-F0-9]{12}$/);

    // Non-admin cannot verify tickets
    const userVerify = await request(app)
      .post('/api/bookings/verify-ticket')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ ticketCode });
    expect(userVerify.status).toBe(403);

    // Admin verifies valid confirmed ticket
    const adminVerify = await request(app)
      .post('/api/bookings/verify-ticket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketCode });
    expect(adminVerify.status).toBe(200);
    expect(adminVerify.body.valid).toBe(true);

    // Fake QR code rejected
    const fakeVerify = await request(app)
      .post('/api/bookings/verify-ticket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketCode: 'EF-FAKE1234-ABCDEF123456' });
    expect(fakeVerify.status).toBe(404);

    // Cancelled ticket rejected
    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const cancelledVerify = await request(app)
      .post('/api/bookings/verify-ticket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketCode });
    expect(cancelledVerify.status).toBe(400);
  });

  it('protects GET /api/admin/overview and returns audit logs for admin', async () => {
    const userRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(403);

    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.stats.totalEvents).toBe(1);
    expect(adminRes.body.auditLogs.length).toBeGreaterThanOrEqual(1);
    expect(adminRes.body.auditLogs[0].action).toBe('CREATE_EVENT');
  });
});
