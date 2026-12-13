import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must not exceed 128 characters'),
  role: z.enum(['USER', 'ADMIN']).optional(),
  adminSecret: z.string().optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

const indianPhoneRegex = /^(\+91)?[6-9]\d{9}$/;

export const sendOtpSchema = z.object({
  phone: z
    .string({ required_error: 'Mobile number is required' })
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine((v) => indianPhoneRegex.test(v), {
      message: 'Please enter a valid 10-digit Indian mobile number',
    }),
});

export const verifyOtpSchema = z.object({
  phone: z
    .string({ required_error: 'Mobile number is required' })
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine((v) => indianPhoneRegex.test(v), {
      message: 'Please enter a valid 10-digit Indian mobile number',
    }),
  otp: z
    .string({ required_error: 'OTP is required' })
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  name: z.string().trim().min(2).max(100).optional(),
});

export const googleAuthSchema = z.object({
  email: z
    .string({ required_error: 'Google email is required' })
    .trim()
    .email('Valid Google email is required')
    .toLowerCase(),
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;
