import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../../utils/errors';
import { LoginInput, RegisterInput } from './auth.schema';

const SALT_ROUNDS = 10;

interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signToken(user: SafeUser): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

export async function registerUser(input: RegisterInput) {
  let assignedRole: 'USER' | 'ADMIN' = 'USER';

  if (input.role === 'ADMIN') {
    const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET || env.ADMIN_BOOTSTRAP_SECRET;
    if (!input.adminSecret || input.adminSecret !== bootstrapSecret) {
      throw new ForbiddenError('Valid admin bootstrap secret is required to register as ADMIN');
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

  if (!existing) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, existing.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = toSafeUser(existing);
  const token = signToken(user);

  return { user, token };
}
