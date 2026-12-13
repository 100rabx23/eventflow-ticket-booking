import { Router } from 'express';
import {
  googleSignInHandler,
  loginHandler,
  registerHandler,
  sendOtpHandler,
  verifyOtpHandler,
} from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', registerHandler);
authRouter.post('/login', loginHandler);
authRouter.post('/otp/send', sendOtpHandler);
authRouter.post('/otp/verify', verifyOtpHandler);
authRouter.post('/google', googleSignInHandler);
