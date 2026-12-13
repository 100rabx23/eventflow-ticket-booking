import crypto from 'crypto';
import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { app } from '../src/app';
import { env } from '../src/config/env';

describe('Razorpay Demo Payment API (INR)', () => {
  let adminToken: string;
  let userToken: string;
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

    const evtRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'MUM-CONC-01',
        name: 'Arijit Singh Live in Mumbai',
        venue: 'Jio World Garden, BKC',
        city: 'Mumbai',
        category: 'concert',
        language: 'Hindi',
        ticketPrice: 1499,
        availableSeats: 15,
        dateTime: futureDate(10),
      });
    eventId = evtRes.body.event.id;
  });

  describe('POST /api/payments/create-order', () => {
    it('creates a Razorpay INR order with amount in paise', async () => {
      const res = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.order).toMatchObject({
        currency: 'INR',
        tickets: 2,
        amountInr: 2998,
        amountPaise: 299800,
        demoMode: true,
      });
      expect(res.body.order.orderId).toMatch(/^order_rzp_/);
      expect(res.body.order.keyId).toBeTypeOf('string');
    });

    it('rejects order creation when requested tickets exceed available seats', async () => {
      const res = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 50 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/seat|available/i);
    });
  });

  describe('POST /api/payments/verify-and-book', () => {
    it('verifies valid Razorpay signature, books tickets, and records payment metadata', async () => {
      const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 3 });

      const { orderId } = orderRes.body.order;
      const paymentId = 'pay_rzp_demo_998877';
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const verifyRes = await request(app)
        .post('/api/payments/verify-and-book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventId,
          tickets: 3,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          paymentMethod: 'UPI',
        });

      expect(verifyRes.status).toBe(201);
      expect(verifyRes.body.booking).toMatchObject({
        eventId,
        tickets: 3,
        totalPrice: 4497,
        currency: 'INR',
        paymentOrderId: orderId,
        paymentId,
        paymentMethod: 'UPI',
        paymentStatus: 'PAID',
        status: 'CONFIRMED',
      });

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(12);
    });

    it('rejects tampered Razorpay signature and keeps available seats unchanged', async () => {
      const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 2 });

      const verifyRes = await request(app)
        .post('/api/payments/verify-and-book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventId,
          tickets: 2,
          razorpay_order_id: orderRes.body.order.orderId,
          razorpay_payment_id: 'pay_tampered_123',
          razorpay_signature: 'invalid_signature_hash',
          paymentMethod: 'CARD',
        });

      expect(verifyRes.status).toBe(400);
      expect(verifyRes.body.message).toMatch(/signature|verification/i);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(15);
    });
  });

  describe('POST /api/payments/simulate-failure', () => {
    it('returns a structured 402 payment gateway failure for exception handling testing', async () => {
      const res = await request(app)
        .post('/api/payments/simulate-failure')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ orderId: 'order_rzp_test_1', reason: 'UPI_DECLINED' });

      expect(res.status).toBe(402);
      expect(res.body.code).toBe('PAYMENT_FAILED');
      expect(res.body.message).toBeDefined();
    });
  });
});
