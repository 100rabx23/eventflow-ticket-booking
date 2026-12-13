import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middleware/auth';
import {
  cancelBookingHandler,
  getMyBookingsHandler,
  verifyTicketHandler,
} from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', getMyBookingsHandler);
bookingsRouter.post('/:id/cancel', cancelBookingHandler);
bookingsRouter.post('/verify-ticket', authorizeAdmin, verifyTicketHandler);
