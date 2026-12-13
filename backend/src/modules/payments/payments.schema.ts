import { z } from 'zod';

export const createOrderSchema = z.object({
  eventId: z.string({ required_error: 'Event ID is required' }).min(1),
  tickets: z
    .number({ required_error: 'Ticket quantity is required' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
});

export const verifyAndBookSchema = z.object({
  eventId: z.string({ required_error: 'Event ID is required' }).min(1),
  tickets: z
    .number({ required_error: 'Ticket quantity is required' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
  razorpay_order_id: z.string().min(1, 'Razorpay order ID is required'),
  razorpay_payment_id: z.string().min(1, 'Razorpay payment ID is required'),
  razorpay_signature: z.string().min(1, 'Razorpay signature is required'),
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING', 'WALLET']).default('UPI'),
});

export const demoCheckoutSchema = z.object({
  eventId: z.string().min(1),
  tickets: z.number().int().min(1),
  orderId: z.string().min(1),
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING', 'WALLET']).default('UPI'),
});

export const simulateFailureSchema = z.object({
  orderId: z.string().optional(),
  reason: z
    .enum(['UPI_DECLINED', 'INSUFFICIENT_FUNDS', 'GATEWAY_TIMEOUT', 'USER_CANCELLED'])
    .default('UPI_DECLINED'),
});
