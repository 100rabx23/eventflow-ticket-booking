import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { createRateLimiter } from '../../middleware/security';
import {
  googleSignInHandler,
  loginHandler,
  logoutHandler,
  registerHandler,
  sendOtpHandler,
  verifyOtpHandler,
} from './auth.controller';

export const authRouter = Router();

const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
});

authRouter.post('/register', authRateLimiter, registerHandler);
authRouter.post('/login', authRateLimiter, loginHandler);
authRouter.post('/otp/send', authRateLimiter, sendOtpHandler);
authRouter.post('/otp/verify', authRateLimiter, verifyOtpHandler);
authRouter.post('/google', authRateLimiter, googleSignInHandler);
authRouter.post('/logout', authenticate, logoutHandler);
