import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { app } from '../src/app';

describe('Events API', () => {
  let adminToken: string;
  let userToken: string;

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
      name: 'Regular User',
      email: 'user@example.com',
      password: 'UserPassword123!',
    });
    userToken = userRes.body.token;
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create a new event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONC-2026-01',
          name: 'Symphony Night',
          venue: 'Grand Opera House',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 75.5,
          availableSeats: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONC-2026-01',
        name: 'Symphony Night',
        venue: 'Grand Opera House',
        category: 'concert',
        ticketPrice: 75.5,
        availableSeats: 200,
      });
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('rejects duplicate event codes with 409 Conflict', async () => {
      const payload = {
        eventCode: 'DUP-001',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureDate(5),
        ticketPrice: 50,
        availableSeats: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...payload,
          name: 'Second Event Same Code',
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/event code|already exists/i);
    });

    it('rejects non-admin users with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'UNAUTH-01',
          name: 'Unauthorized Event',
          venue: 'Hall B',
          category: 'sports',
          dateTime: futureDate(3),
          ticketPrice: 25,
          availableSeats: 50,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events sorted by dateTime ascending', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Event',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastDate(2),
          ticketPrice: 40,
          availableSeats: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-02',
          name: 'Later Event',
          venue: 'Arena B',
          category: 'sports',
          dateTime: futureDate(20),
          ticketPrice: 60,
          availableSeats: 120,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-01',
          name: 'Sooner Event',
          venue: 'Arena A',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 30,
          availableSeats: 80,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-01');
      expect(res.body.events[1].eventCode).toBe('FUT-02');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'SRCH-01',
          name: 'Jazz Under Stars',
          venue: 'Blue Note Club',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 45,
          availableSeats: 100,
        },
        {
          eventCode: 'SRCH-02',
          name: 'React Summit',
          venue: 'Tech Convention Center',
          category: 'conference',
          dateTime: futureDate(15),
          ticketPrice: 199,
          availableSeats: 300,
        },
        {
          eventCode: 'SRCH-03',
          name: 'City Marathon Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureDate(30),
          ticketPrice: 25,
          availableSeats: 500,
        },
      ];

      for (const evt of seedEvents) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name', async () => {
      const res = await request(app)
        .get('/api/events/search?name=Jazz')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('SRCH-01');
    });

    it('filters by venue and category', async () => {
      const res = await request(app)
        .get('/api/events/search?venue=Convention&category=conference')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('SRCH-02');
    });

    it('filters by price range (minPrice and maxPrice)', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=30&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('SRCH-01');
    });

    it('filters by date range (startDate and endDate)', async () => {
      const start = futureDate(10);
      const end = futureDate(20);
      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('SRCH-02');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates an existing event for ADMIN', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'theatre',
          dateTime: futureDate(7),
          ticketPrice: 50,
          availableSeats: 60,
        });

      const eventId = created.body.event.id;
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Name',
          ticketPrice: 65,
        });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Updated Name');
      expect(res.body.event.ticketPrice).toBe(65);
    });

    it('rejects updating eventCode to a code already used by another event', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CODE-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'concert',
          dateTime: futureDate(7),
          ticketPrice: 50,
          availableSeats: 60,
        });

      const eventB = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CODE-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'concert',
          dateTime: futureDate(8),
          ticketPrice: 50,
          availableSeats: 60,
        });

      const res = await request(app)
        .put(`/api/events/${eventB.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A' });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/event code|already exists/i);
    });

    it('rejects non-admin update attempts with 403', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-02',
          name: 'Protected Event',
          venue: 'Venue 2',
          category: 'concert',
          dateTime: futureDate(7),
          ticketPrice: 50,
          availableSeats: 60,
        });

      const res = await request(app)
        .put(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows ADMIN to delete an event', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'Delete Me',
          venue: 'Hall X',
          category: 'sports',
          dateTime: futureDate(12),
          ticketPrice: 35,
          availableSeats: 40,
        });

      const eventId = created.body.event.id;
      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);
    });

    it('rejects non-admin delete attempts with 403', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-02',
          name: 'Cannot Delete',
          venue: 'Hall Y',
          category: 'sports',
          dateTime: futureDate(12),
          ticketPrice: 35,
          availableSeats: 40,
        });

      const res = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });
});
