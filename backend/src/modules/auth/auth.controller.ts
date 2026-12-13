import { Request, Response, NextFunction } from 'express';
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
  sendOtpSchema,
  verifyOtpSchema,
} from './auth.schema';
import {
  googleSignIn,
  loginUser,
  logoutUser,
  registerUser,
  sendMobileOtp,
  verifyMobileOtp,
} from './auth.service';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function sendOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { phone } = sendOtpSchema.parse(req.body);
    const result = await sendMobileOtp(phone);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function verifyOtpHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = verifyOtpSchema.parse(req.body);
    const result = await verifyMobileOtp(input);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function googleSignInHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = googleAuthSchema.parse(req.body);
    const result = await googleSignIn(input);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await logoutUser(req.user!.userId);
    res.status(200).json({ message: 'Logged out and session token revoked' });
  } catch (err) {
    next(err);
  }
}
