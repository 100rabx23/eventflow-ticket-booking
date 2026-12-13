import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ required_error: 'Ticket quantity is required' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'Seats count is required' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
