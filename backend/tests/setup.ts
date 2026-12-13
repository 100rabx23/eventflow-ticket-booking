import { execSync } from 'child_process';
import { beforeAll, beforeEach, afterAll } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.JWT_EXPIRES_IN = '1h';
process.env.ADMIN_BOOTSTRAP_SECRET = 'test-admin-bootstrap-secret';

import { prisma } from '../src/config/prisma';

beforeAll(async () => {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'pipe',
  });
  await prisma.$connect();
});

beforeEach(async () => {
  await prisma.auditLog.deleteMany();
  await prisma.paymentOrder.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.otpVerification.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
