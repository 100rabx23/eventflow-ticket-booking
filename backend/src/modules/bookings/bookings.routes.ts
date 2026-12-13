import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import {
  cancelBookingHandler,
  getMyBookingsHandler,
} from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', getMyBookingsHandler);
bookingsRouter.post('/:id/cancel', cancelBookingHandler);
