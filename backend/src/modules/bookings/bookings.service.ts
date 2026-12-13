import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';
import {
  generateTicketCode,
  verifyTicketCodeSignature,
} from '../../utils/ticketCrypto';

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

export async function bookTickets(userId: string, eventId: string, tickets: number) {
  return withTxRetry(() =>
    prisma.$transaction(async (tx) => {
      const now = new Date();

      // Atomic conditional decrement prevents overselling under concurrent requests
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          availableSeats: { gte: tickets },
        },
        data: {
          availableSeats: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime <= now) {
          throw new BadRequestError('Cannot book tickets for a past or already-started event');
        }
        throw new BadRequestError(
          `Not enough seats available. Requested ${tickets}, available ${event.availableSeats}`
        );
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const ticketPriceAtBooking = Math.round(event.ticketPrice * 100) / 100;
      const totalPrice = Math.round(ticketPriceAtBooking * tickets * 100) / 100;
      const bookingId = crypto.randomUUID();
      const ticketCode = generateTicketCode(bookingId, eventId);

      return tx.booking.create({
        data: {
          id: bookingId,
          userId,
          eventId,
          tickets,
          ticketPriceAtBooking,
          totalPrice,
          ticketCode,
          status: 'CONFIRMED',
        },
        include: {
          event: true,
        },
      });
    })
  );
}

export async function addSeatsToEvent(eventId: string, seats: number) {
  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  return prisma.event.update({
    where: { id: eventId },
    data: {
      availableSeats: { increment: seats },
    },
  });
}

export async function getMyBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    include: {
      event: true,
    },
    orderBy: { bookedAt: 'desc' },
  });
}

export async function cancelBooking(userId: string, bookingId: string) {
  return withTxRetry(() =>
    prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.event.dateTime <= new Date()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      // Atomic conditional update ensures seats are restored at most once
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: 'CONFIRMED',
        },
        data: {
          status: 'CANCELLED',
          ...(booking.paymentId ? { paymentStatus: 'REFUNDED' } : {}),
        },
      });

      if (updated.count === 0) {
        throw new BadRequestError('This booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: { increment: booking.tickets },
        },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    })
  );
}

export async function verifyTicketPass(ticketCode: string) {
  const booking = await prisma.booking.findUnique({
    where: { ticketCode: ticketCode.trim() },
    include: {
      event: true,
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!booking || !booking.ticketCode) {
    throw new NotFoundError('Invalid or unknown ticket QR code');
  }

  const signatureValid = verifyTicketCodeSignature(
    booking.ticketCode,
    booking.id,
    booking.eventId
  );
  if (!signatureValid) {
    throw new BadRequestError('Ticket QR signature verification failed');
  }

  if (booking.status !== 'CONFIRMED') {
    throw new BadRequestError('This ticket has been cancelled and is no longer valid');
  }

  // Atomic single-use check-in guard prevents QR screenshot reuse
  const checkIn = await prisma.booking.updateMany({
    where: {
      id: booking.id,
      status: 'CONFIRMED',
      checkedInAt: null,
    },
    data: {
      checkedInAt: new Date(),
    },
  });

  if (checkIn.count === 0) {
    throw new ConflictError('This ticket QR code has already been used for check-in');
  }

  return {
    valid: true,
    booking: {
      id: booking.id,
      ticketCode: booking.ticketCode,
      tickets: booking.tickets,
      status: booking.status,
      holder: booking.user,
      event: {
        id: booking.event.id,
        name: booking.event.name,
        venue: booking.event.venue,
        city: booking.event.city,
        dateTime: booking.event.dateTime,
      },
    },
  };
}
