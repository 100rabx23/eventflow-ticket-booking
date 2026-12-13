import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../../utils/errors';
import {
  GoogleAuthInput,
  LoginInput,
  RegisterInput,
  VerifyOtpInput,
} from './auth.schema';

const SALT_ROUNDS = 10;
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

interface SafeUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  authProvider: string;
  role: 'USER' | 'ADMIN';
  tokenVersion: number;
  createdAt: Date;
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  authProvider: string;
  role: 'USER' | 'ADMIN';
  tokenVersion: number;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    authProvider: user.authProvider,
    role: user.role,
    tokenVersion: user.tokenVersion,
    createdAt: user.createdAt,
  };
}

function signToken(user: SafeUser): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

function normalizeIndianPhone(phone: string): string {
  return phone.startsWith('+91') ? phone : `+91${phone}`;
}

export async function registerUser(input: RegisterInput) {
  let assignedRole: 'USER' | 'ADMIN' = 'USER';

  if (input.role === 'ADMIN') {
    const bootstrapSecret =
      process.env.ADMIN_BOOTSTRAP_SECRET || env.ADMIN_BOOTSTRAP_SECRET;
    if (!input.adminSecret || input.adminSecret !== bootstrapSecret) {
      throw new ForbiddenError(
        'Valid admin bootstrap secret is required to register as ADMIN'
      );
    }
    assignedRole = 'ADMIN';
  }

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new ConflictError('A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const created = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      authProvider: 'LOCAL',
      role: assignedRole,
    },
  });

  const user = toSafeUser(created);
  const token = signToken(user);

  return { user, token };
}

export async function loginUser(input: LoginInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!existing || !existing.passwordHash) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    existing.passwordHash
  );
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = toSafeUser(existing);
  const token = signToken(user);

  return { user, token };
}

export async function sendMobileOtp(rawPhone: string) {
  try {
    const phone = normalizeIndianPhone(rawPhone);
    const otpCode = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await prisma.otpVerification.upsert({
      where: { phone },
      update: { otpCode, expiresAt, attempts: 0 },
      create: { phone, otpCode, expiresAt, attempts: 0 },
    });

    return {
      phone,
      expiresInSeconds: OTP_TTL_MS / 1000,
      ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otpCode } : {}),
      message: `OTP sent to ${phone}`,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Failed to send OTP. Please try again.', 500);
  }
}

export async function verifyMobileOtp(input: VerifyOtpInput) {
  try {
    const phone = normalizeIndianPhone(input.phone);
    const record = await prisma.otpVerification.findUnique({ where: { phone } });

    if (!record) {
      throw new UnauthorizedError('No active OTP found for this mobile number');
    }

    if (record.expiresAt <= new Date()) {
      await prisma.otpVerification.delete({ where: { phone } }).catch(() => {});
      throw new UnauthorizedError('OTP has expired. Please request a new one.');
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      throw new UnauthorizedError(
        'Too many invalid OTP attempts. Please request a new OTP.'
      );
    }

    if (record.otpCode !== input.otp) {
      await prisma.otpVerification.update({
        where: { phone },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedError('Invalid OTP code. Please check and try again.');
    }

    await prisma.otpVerification.delete({ where: { phone } });

    let existing = await prisma.user.findUnique({ where: { phone } });
    if (!existing) {
      const digits = phone.replace('+', '');
      existing = await prisma.user.create({
        data: {
          name: input.name || `Guest ${digits.slice(-4)}`,
          email: `mobile_${digits}@eventflow.local`,
          phone,
          authProvider: 'MOBILE_OTP',
          role: 'USER',
        },
      });
    }

    const user = toSafeUser(existing);
    const token = signToken(user);

    return { user, token };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Failed to verify OTP', 500);
  }
}

export async function googleSignIn(input: GoogleAuthInput) {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenError(
        'Demo Google Sign-In is disabled in production; configure verified Google OAuth ID tokens'
      );
    }

    let existing = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existing) {
      if (existing.authProvider !== 'GOOGLE' || existing.role === 'ADMIN') {
        throw new ForbiddenError(
          'Cannot use demo Google Sign-In for existing password-protected or admin accounts'
        );
      }
    } else {
      existing = await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          authProvider: 'GOOGLE',
          role: 'USER',
        },
      });
    }

    const user = toSafeUser(existing);
    const token = signToken(user);

    return { user, token };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Google sign-in failed', 500);
  }
}

export async function logoutUser(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}
