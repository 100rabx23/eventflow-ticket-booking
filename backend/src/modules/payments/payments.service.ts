import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';
import { generateTicketCode } from '../../utils/ticketCrypto';

const ORDER_TTL_MS = 15 * 60 * 1000;
const MAX_TX_RETRIES = 5;

function isRetryableSqliteError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return err.code === 'P2034';
  }
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('SQLITE_BUSY') || msg.includes('database is locked');
}

async function withTxRetry<T>(fn: () => Promise<T>): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      if (attempt >= MAX_TX_RETRIES || !isRetryableSqliteError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 15 * attempt));
    }
  }
}

export async function createRazorpayDemoOrder(
  userId: string,
  eventId: string,
  tickets: number
) {
  try {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot book tickets for a past or already-started event');
    }

    if (tickets > event.availableSeats) {
      throw new BadRequestError(
        `Not enough seats available. Requested ${tickets}, available ${event.availableSeats}`
      );
    }

    const ticketPrice = Math.round(event.ticketPrice * 100) / 100;
    const amountInr = Math.round(ticketPrice * tickets * 100) / 100;
    const amountPaise = Math.round(amountInr * 100);
    const orderId = `order_rzp_${crypto.randomBytes(6).toString('hex')}`;

    await prisma.paymentOrder.create({
      data: {
        orderId,
        userId,
        eventId,
        tickets,
        amountInr,
        amountPaise,
        status: 'CREATED',
        expiresAt: new Date(Date.now() + ORDER_TTL_MS),
      },
    });

    return {
      orderId,
      keyId: env.RAZORPAY_KEY_ID,
      currency: 'INR',
      tickets,
      amountInr,
      amountPaise,
      eventName: event.name,
      venue: event.venue,
      city: event.city,
      demoMode: true,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Failed to initialize Razorpay payment order', 500);
  }
}

export function signDemoRazorpayPayload(orderId: string, paymentId: string): string {
  return crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  try {
    const expected = signDemoRazorpayPayload(orderId, paymentId);
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(signature, 'utf8');

    if (expectedBuf.length !== providedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}

export async function verifyAndCreateBooking(params: {
  userId: string;
  eventId: string;
  tickets: number;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  paymentMethod: 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';
}) {
  try {
    const isValid = verifyRazorpaySignature(
      params.razorpay_order_id,
      params.razorpay_payment_id,
      params.razorpay_signature
    );

    if (!isValid) {
      throw new BadRequestError(
        'Razorpay payment signature verification failed. Payment rejected.'
      );
    }

    return await withTxRetry(() =>
      prisma.$transaction(async (tx) => {
      const orderRecord = await tx.paymentOrder.findUnique({
        where: { orderId: params.razorpay_order_id },
      });

      if (!orderRecord) {
        throw new NotFoundError('Payment order not found');
      }
      if (orderRecord.userId !== params.userId) {
        throw new ForbiddenError('Payment order does not belong to the authenticated user');
      }
      if (
        orderRecord.eventId !== params.eventId ||
        orderRecord.tickets !== params.tickets
      ) {
        throw new BadRequestError('Payment order details do not match booking request');
      }
      if (orderRecord.expiresAt <= new Date()) {
        throw new BadRequestError('Payment order has expired. Please initiate a new checkout.');
      }

      // Atomic idempotency guard: only transition CREATED -> PAID once
      const orderClaim = await tx.paymentOrder.updateMany({
        where: {
          orderId: params.razorpay_order_id,
          status: 'CREATED',
        },
        data: {
          status: 'PAID',
        },
      });

      if (orderClaim.count === 0) {
        throw new ConflictError('This payment order has already been processed');
      }

      const now = new Date();
      const updated = await tx.event.updateMany({
        where: {
          id: params.eventId,
          dateTime: { gt: now },
          availableSeats: { gte: params.tickets },
        },
        data: {
          availableSeats: { decrement: params.tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: params.eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime <= now) {
          throw new BadRequestError('Cannot book tickets for a past or already-started event');
        }
        throw new BadRequestError(
          `Not enough seats available. Requested ${params.tickets}, available ${event.availableSeats}`
        );
      }

      const event = await tx.event.findUniqueOrThrow({
        where: { id: params.eventId },
      });
      const ticketPriceAtBooking = Math.round(event.ticketPrice * 100) / 100;
      const totalPrice = Math.round(ticketPriceAtBooking * params.tickets * 100) / 100;
      const bookingId = crypto.randomUUID();
      const ticketCode = generateTicketCode(bookingId, params.eventId);

      return tx.booking.create({
        data: {
          id: bookingId,
          userId: params.userId,
          eventId: params.eventId,
          tickets: params.tickets,
          ticketPriceAtBooking,
          totalPrice,
          currency: 'INR',
          ticketCode,
          paymentOrderId: params.razorpay_order_id,
          paymentId: params.razorpay_payment_id,
          paymentMethod: params.paymentMethod,
          paymentStatus: 'PAID',
          status: 'CONFIRMED',
        },
        include: {
          event: true,
        },
      });
    }));
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Payment verification failed due to an unexpected error', 500);
  }
}

export async function completeDemoPaymentAndBook(params: {
  userId: string;
  eventId: string;
  tickets: number;
  orderId: string;
  paymentMethod: 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';
}) {
  const paymentId = `pay_rzp_${crypto.randomBytes(6).toString('hex')}`;
  const signature = signDemoRazorpayPayload(params.orderId, paymentId);

  return verifyAndCreateBooking({
    userId: params.userId,
    eventId: params.eventId,
    tickets: params.tickets,
    razorpay_order_id: params.orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
    paymentMethod: params.paymentMethod,
  });
}

const FAILURE_MESSAGES: Record<string, string> = {
  UPI_DECLINED: 'UPI collect request was declined or expired on your UPI app. No amount was deducted.',
  INSUFFICIENT_FUNDS: 'Transaction declined due to insufficient balance in the selected account.',
  GATEWAY_TIMEOUT: 'Razorpay bank gateway timed out while awaiting confirmation. Please retry.',
  USER_CANCELLED: 'Payment was cancelled before completion. Your selected seats were not booked.',
};

export function getSimulatedFailureResponse(reason: string) {
  return {
    code: 'PAYMENT_FAILED',
    reason,
    message: FAILURE_MESSAGES[reason] || 'Payment could not be completed. Please try again.',
  };
}
