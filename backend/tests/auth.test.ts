import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../src/app';

describe('Authentication & Authorization API', () => {
  const validUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Password123!',
  };

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT without exposing passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: validUser.name,
        email: validUser.email,
        role: 'USER',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send(validUser);
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already exists|already registered/i);
    });

    it('rejects invalid registration input (short password, invalid email)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    it('rejects privilege escalation to ADMIN without valid adminSecret', async () => {
      const res = await request(app).post('/api/auth/register').send({
        ...validUser,
        role: 'ADMIN',
      });

      expect(res.status).toBe(403);
    });

    it('allows creating an ADMIN account when valid adminSecret is provided', async () => {
      const res = await request(app).post('/api/auth/register').send({
        ...validUser,
        email: 'admin@example.com',
        role: 'ADMIN',
        adminSecret: 'test-admin-bootstrap-secret',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('ADMIN');
      expect(res.body.user.passwordHash).toBeUndefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user with valid credentials and returns JWT', async () => {
      await request(app).post('/api/auth/register').send(validUser);

      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        email: validUser.email,
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects login with incorrect password', async () => {
      await request(app).post('/api/auth/register').send(validUser);

      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
    });

    it('rejects login for non-existent email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('Protected Endpoints & RBAC', () => {
    it('rejects access to protected endpoint without JWT', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects access with an invalid/malformed JWT', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('allows access to protected endpoint with a valid JWT', async () => {
      const reg = await request(app).post('/api/auth/register').send(validUser);
      const token = reg.body.token;

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('rejects USER role from admin-only endpoints with 403 Forbidden', async () => {
      const reg = await request(app).post('/api/auth/register').send(validUser);
      const userToken = reg.body.token;

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Tech Conf',
          venue: 'Main Hall',
          category: 'conference',
          dateTime: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 50,
          availableSeats: 100,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('Mobile OTP & Google Sign-In', () => {
    it('sends and verifies an Indian mobile OTP to register/login a user', async () => {
      const sendRes = await request(app)
        .post('/api/auth/otp/send')
        .send({ phone: '9876543210' });

      expect(sendRes.status).toBe(200);
      expect(sendRes.body.demoOtp).toMatch(/^\d{6}$/);

      const verifyRes = await request(app)
        .post('/api/auth/otp/verify')
        .send({
          phone: '9876543210',
          otp: sendRes.body.demoOtp,
          name: 'Priya Nair',
        });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.token).toBeTypeOf('string');
      expect(verifyRes.body.user).toMatchObject({
        name: 'Priya Nair',
        phone: '+919876543210',
        role: 'USER',
      });
    });

    it('rejects invalid mobile OTP with 401', async () => {
      await request(app).post('/api/auth/otp/send').send({ phone: '9876543210' });

      const verifyRes = await request(app)
        .post('/api/auth/otp/verify')
        .send({ phone: '9876543210', otp: '000000' });

      expect(verifyRes.status).toBe(401);
    });

    it('authenticates a user via Google Sign-In', async () => {
      const res = await request(app).post('/api/auth/google').send({
        email: 'ananya.rao@gmail.com',
        name: 'Ananya Rao',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        email: 'ananya.rao@gmail.com',
        name: 'Ananya Rao',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });
  });
});
