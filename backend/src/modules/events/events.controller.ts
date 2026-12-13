import { Request, Response, NextFunction } from 'express';
import {
  createEventSchema,
  searchEventQuerySchema,
  updateEventSchema,
} from './events.schema';
import {
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from './events.service';
import { recordAuditLog } from '../../utils/auditLog';

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createEventSchema.parse(req.body);
    const event = await createEvent(input);
    await recordAuditLog({
      actorId: req.user!.userId,
      actorEmail: req.user!.email,
      action: 'CREATE_EVENT',
      targetType: 'EVENT',
      targetId: event.id,
      details: `Created ${event.eventCode} (${event.name})`,
    });
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function listEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
    const events = await listUpcomingEvents(includePast);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = searchEventQuerySchema.parse(req.query);
    if (query.includePast && req.user?.role !== 'ADMIN') {
      query.includePast = false;
    }
    const events = await searchEvents(query);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = updateEventSchema.parse(req.body);
    const event = await updateEvent(String(req.params.id), input);
    await recordAuditLog({
      actorId: req.user!.userId,
      actorEmail: req.user!.email,
      action: 'UPDATE_EVENT',
      targetType: 'EVENT',
      targetId: event.id,
      details: `Updated ${event.eventCode}`,
    });
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    await deleteEvent(id);
    await recordAuditLog({
      actorId: req.user!.userId,
      actorEmail: req.user!.email,
      action: 'DELETE_EVENT',
      targetType: 'EVENT',
      targetId: id,
      details: `Deleted event ${id}`,
    });
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
}
