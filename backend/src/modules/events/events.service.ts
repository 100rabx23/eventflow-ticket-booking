import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';
import {
  CreateEventInput,
  SearchEventQuery,
  UpdateEventInput,
} from './events.schema';

export async function createEvent(input: CreateEventInput) {
  const existing = await prisma.event.findUnique({
    where: { eventCode: input.eventCode },
  });

  if (existing) {
    throw new ConflictError(`Event code "${input.eventCode}" already exists`);
  }

  return prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      description: input.description || null,
      venue: input.venue,
      city: input.city || 'Mumbai',
      category: input.category,
      language: input.language || 'English',
      rating: input.rating ?? 4.7,
      dateTime: new Date(input.dateTime),
      ticketPrice: Math.round(input.ticketPrice * 100) / 100,
      availableSeats: input.availableSeats,
      imageUrl: input.imageUrl || null,
    },
  });
}

export async function listUpcomingEvents(includePast = false) {
  const where: Prisma.EventWhereInput = includePast
    ? {}
    : {
        dateTime: {
          gte: new Date(),
        },
      };

  return prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });
}

export async function searchEvents(query: SearchEventQuery) {
  const where: Prisma.EventWhereInput = {};
  const andConditions: Prisma.EventWhereInput[] = [];

  if (!query.includePast && !query.startDate) {
    andConditions.push({ dateTime: { gte: new Date() } });
  }

  if (query.q) {
    andConditions.push({
      OR: [
        { name: { contains: query.q } },
        { venue: { contains: query.q } },
        { city: { contains: query.q } },
        { category: { contains: query.q } },
        { eventCode: { contains: query.q } },
      ],
    });
  }

  if (query.city && query.city.toLowerCase() !== 'all') {
    andConditions.push({ city: { contains: query.city } });
  }

  if (query.name) {
    andConditions.push({ name: { contains: query.name } });
  }

  if (query.venue) {
    andConditions.push({ venue: { contains: query.venue } });
  }

  if (query.category && query.category !== 'all') {
    andConditions.push({ category: { equals: query.category } });
  }

  if (query.startDate || query.endDate) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.startDate) dateFilter.gte = new Date(query.startDate);
    if (query.endDate) dateFilter.lte = new Date(query.endDate);
    andConditions.push({ dateTime: dateFilter });
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Prisma.FloatFilter = {};
    if (query.minPrice !== undefined) priceFilter.gte = query.minPrice;
    if (query.maxPrice !== undefined) priceFilter.lte = query.maxPrice;
    andConditions.push({ ticketPrice: priceFilter });
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  return prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });
}

export async function updateEvent(id: string, input: UpdateEventInput) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    const codeOwner = await prisma.event.findUnique({
      where: { eventCode: input.eventCode },
    });
    if (codeOwner && codeOwner.id !== id) {
      throw new ConflictError(`Event code "${input.eventCode}" already exists`);
    }
  }

  return prisma.event.update({
    where: { id },
    data: {
      ...(input.eventCode !== undefined && { eventCode: input.eventCode }),
      ...(input.name !== undefined && { name: input.name }),
      ...(input.description !== undefined && { description: input.description || null }),
      ...(input.venue !== undefined && { venue: input.venue }),
      ...(input.city !== undefined && { city: input.city }),
      ...(input.language !== undefined && { language: input.language }),
      ...(input.rating !== undefined && { rating: input.rating }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.dateTime !== undefined && { dateTime: new Date(input.dateTime) }),
      ...(input.ticketPrice !== undefined && {
        ticketPrice: Math.round(input.ticketPrice * 100) / 100,
      }),
      ...(input.availableSeats !== undefined && { availableSeats: input.availableSeats }),
      ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl || null }),
    },
  });
}

export async function deleteEvent(id: string) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  await prisma.event.delete({ where: { id } });
}
