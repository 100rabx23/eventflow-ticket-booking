import { Request, Response, NextFunction } from 'express';
import { addSeatsSchema, bookTicketsSchema } from './bookings.schema';
import {
  addSeatsToEvent,
  bookTickets,
  cancelBooking,
  getMyBookings,
  verifyTicketPass,
} from './bookings.service';
import { recordAuditLog } from '../../utils/auditLog';
import { BadRequestError } from '../../utils/errors';

export async function bookTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await bookTickets(
      req.user!.userId,
      String(req.params.id),
      tickets
    );
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await addSeatsToEvent(String(req.params.id), seats);
    await recordAuditLog({
      actorId: req.user!.userId,
      actorEmail: req.user!.email,
      action: 'ADD_SEATS',
      targetType: 'EVENT',
      targetId: event.id,
      details: `Added ${seats} seats to ${event.eventCode}`,
    });
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookings = await getMyBookings(req.user!.userId);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await cancelBooking(
      req.user!.userId,
      String(req.params.id)
    );
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function verifyTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ticketCode = String(req.body?.ticketCode || '').trim();
    if (!ticketCode) {
      throw new BadRequestError('ticketCode is required');
    }
    const result = await verifyTicketPass(ticketCode);
    await recordAuditLog({
      actorId: req.user!.userId,
      actorEmail: req.user!.email,
      action: 'VERIFY_TICKET',
      targetType: 'BOOKING',
      targetId: result.booking.id,
      details: `Verified ticket ${ticketCode}`,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
