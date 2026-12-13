import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { app } from '../src/app';

describe('Bookings & Cancellation API', () => {
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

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
      name: 'Alice',
      email: 'alice@example.com',
      password: 'UserPassword123!',
    });
    userToken = userRes.body.token;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'UserPassword123!',
    });
    otherUserToken = otherRes.body.token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-001',
        name: 'Indie Rock Live',
        venue: 'Metro Arena',
        category: 'concert',
        dateTime: futureDate(10),
        ticketPrice: 50,
        availableSeats: 10,
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-001',
        name: 'Yesterday Show',
        venue: 'Old Theater',
        category: 'theatre',
        dateTime: pastDate(1),
        ticketPrice: 40,
        availableSeats: 20,
      });
    pastEventId = pastRes.body.event.id;
  });

  describe('POST /api/events/:id/book', () => {
    it('books a single ticket and decrements available seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 1,
        ticketPriceAtBooking: 50,
        totalPrice: 50,
        status: 'CONFIRMED',
      });
      expect(res.body.booking.userId).toBeTypeOf('string');
      expect(res.body.booking.bookedAt).toBeDefined();

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(9);
    });

    it('books multiple tickets and calculates total price accurately', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(201);
      expect(res.body.booking.tickets).toBe(4);
      expect(res.body.booking.totalPrice).toBe(200);
    });

    it('preserves historical ticket price even if event price changes later', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.ticketPriceAtBooking).toBe(50);
      expect(bookRes.body.booking.totalPrice).toBe(100);

      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].ticketPriceAtBooking).toBe(50);
      expect(myBookings.body.bookings[0].totalPrice).toBe(100);
    });

    it('rejects zero tickets and keeps available seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });

      expect(res.status).toBe(400);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects negative tickets and keeps available seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: -3 });

      expect(res.status).toBe(400);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects decimal ticket quantities and keeps available seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1.5 });

      expect(res.status).toBe(400);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects booking exceeding available seats and keeps seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/seat|available/i);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects booking for past events', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/past|already started/i);
    });

    it('prevents overselling seats under concurrent booking requests', async () => {
      // Event has 10 seats; 5 concurrent requests each asking for 3 tickets (15 total)
      // At most 3 requests (9 tickets) can succeed; at least 2 must fail cleanly
      const requests = Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? userToken : otherUserToken}`)
          .send({ tickets: 3 })
      );

      const results = await Promise.all(requests);
      const successes = results.filter((r) => r.status === 201);
      const failures = results.filter((r) => r.status === 400);

      expect(successes.length).toBe(3);
      expect(failures.length).toBe(2);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats to an event', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.availableSeats).toBe(60);
    });

    it('rejects non-admin users from adding seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking and restores available seats', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects cancellation by another user with 403 Forbidden', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(cancelRes.status).toBe(403);
    });

    it('rejects duplicate cancellation and restores seats exactly once', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.booking.id;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(400);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].availableSeats).toBe(10);
    });

    it('rejects cancellation after the event has started', async () => {
      // Create an event starting in 10 seconds, book it, then move its dateTime to the past
      const soonRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Starting Soon',
          venue: 'Club A',
          category: 'concert',
          dateTime: futureDate(1),
          ticketPrice: 30,
          availableSeats: 10,
        });
      const soonEventId = soonRes.body.event.id;

      const bookRes = await request(app)
        .post(`/api/events/${soonEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      await request(app)
        .put(`/api/events/${soonEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastDate(1) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.message).toMatch(/started|past/i);
    });
  });
});
