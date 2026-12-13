import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middleware/auth';
import {
  createEventHandler,
  deleteEventHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from './events.controller';
import {
  addSeatsHandler,
  bookTicketsHandler,
} from '../bookings/bookings.controller';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.get('/', listEventsHandler);
eventsRouter.get('/search', searchEventsHandler);
eventsRouter.post('/', authorizeAdmin, createEventHandler);
eventsRouter.put('/:id', authorizeAdmin, updateEventHandler);
eventsRouter.delete('/:id', authorizeAdmin, deleteEventHandler);
eventsRouter.post('/:id/book', bookTicketsHandler);
eventsRouter.post('/:id/add-seats', authorizeAdmin, addSeatsHandler);
