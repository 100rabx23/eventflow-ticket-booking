import dotenv from 'dotenv';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET || 'dev-jwt-secret-key-incubyte-kata-2026';
const razorpaySecret = process.env.RAZORPAY_KEY_SECRET || 'rzp_demo_secret_key_2026';

if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || jwtSecret.includes('dev-jwt-secret')) {
    throw new Error('FATAL: JWT_SECRET must be explicitly set in production');
  }
  if (!process.env.RAZORPAY_KEY_SECRET || razorpaySecret.includes('demo_secret')) {
    throw new Error('FATAL: RAZORPAY_KEY_SECRET must be explicitly set in production');
  }
}

export const env = {
  PORT: Number(process.env.PORT || 4000),
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ADMIN_BOOTSTRAP_SECRET: process.env.ADMIN_BOOTSTRAP_SECRET || 'dev-admin-bootstrap-secret',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || 'rzp_test_eventflow_demo',
  RAZORPAY_KEY_SECRET: razorpaySecret,
};
