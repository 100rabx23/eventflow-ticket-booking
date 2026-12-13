import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must not exceed 50 characters'),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must not exceed 150 characters'),
  description: z.string().trim().max(2000).optional(),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must not exceed 200 characters'),
  city: z.string().trim().min(2).max(80).optional(),
  language: z.string().trim().min(2).max(60).optional(),
  rating: z.number().min(0).max(5).optional(),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(60, 'Category must not exceed 60 characters')
    .toLowerCase(),
  dateTime: z
    .string({ required_error: 'Date and time is required' })
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Date and time must be a valid ISO date string',
    }),
  ticketPrice: z
    .number({ required_error: 'Ticket price is required' })
    .min(0, 'Ticket price cannot be negative'),
  availableSeats: z
    .number({ required_error: 'Available seats is required' })
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
  imageUrl: z.string().url('Image URL must be valid').optional().or(z.literal('')),
});

export const updateEventSchema = createEventSchema.partial();

export const searchEventQuerySchema = z.object({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  city: z.string().trim().optional(),
  category: z.string().trim().toLowerCase().optional(),
  startDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid startDate')
    .optional(),
  endDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid endDate')
    .optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventQuery = z.infer<typeof searchEventQuerySchema>;
