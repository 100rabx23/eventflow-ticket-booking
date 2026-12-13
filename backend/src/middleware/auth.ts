import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthUser {
  userId: string;
  email: string;
  role: 'USER' | 'ADMIN';
  tokenVersion?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Authentication token is required'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new UnauthorizedError('Authentication token is required'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, tokenVersion: true },
    });

    if (!dbUser || dbUser.tokenVersion !== (decoded.tokenVersion ?? 0)) {
      next(new UnauthorizedError('Session has been revoked or expired'));
      return;
    }

    req.user = {
      userId: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      tokenVersion: dbUser.tokenVersion,
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

export function authorizeAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }

  if (req.user.role !== 'ADMIN') {
    next(new ForbiddenError('Admin privileges are required for this action'));
    return;
  }

  next();
}
