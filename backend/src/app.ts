import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { authRouter } from './modules/auth/auth.routes';
import { authenticate, authorizeAdmin } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);

// Temporary protected stub for auth RBAC verification before Events module is implemented
app.get('/api/events', authenticate, (_req, res) => {
  res.json({ events: [] });
});
app.post('/api/events', authenticate, authorizeAdmin, (_req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

app.use(errorHandler);
