import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middleware/auth';
import { prisma } from '../../config/prisma';

export const adminRouter = Router();

adminRouter.use(authenticate, authorizeAdmin);

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalEvents,
      confirmedBookings,
      cancelledBookings,
      recentBookings,
      auditLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.event.count(),
      prisma.booking.findMany({
        where: { status: 'CONFIRMED' },
        select: { totalPrice: true, tickets: true },
      }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.booking.findMany({
        take: 20,
        orderBy: { bookedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: { select: { id: true, name: true, eventCode: true, city: true } },
        },
      }),
      prisma.auditLog.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalRevenueInr = confirmedBookings.reduce(
      (sum, b) => sum + b.totalPrice,
      0
    );
    const totalTicketsSold = confirmedBookings.reduce(
      (sum, b) => sum + b.tickets,
      0
    );

    res.status(200).json({
      stats: {
        totalUsers,
        totalEvents,
        totalTicketsSold,
        totalRevenueInr: Math.round(totalRevenueInr * 100) / 100,
        cancelledBookings,
      },
      recentBookings,
      auditLogs,
    });
  } catch (err) {
    next(err);
  }
});
