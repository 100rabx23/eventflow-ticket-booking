import { Request, Response, NextFunction } from 'express';
import {
  createOrderSchema,
  demoCheckoutSchema,
  simulateFailureSchema,
  verifyAndBookSchema,
} from './payments.schema';
import {
  completeDemoPaymentAndBook,
  createRazorpayDemoOrder,
  getSimulatedFailureResponse,
  verifyAndCreateBooking,
} from './payments.service';

export async function createOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { eventId, tickets } = createOrderSchema.parse(req.body);
    const order = await createRazorpayDemoOrder(req.user!.userId, eventId, tickets);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function verifyAndBookHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payload = verifyAndBookSchema.parse(req.body);
    const booking = await verifyAndCreateBooking({
      userId: req.user!.userId,
      ...payload,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function demoCheckoutHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payload = demoCheckoutSchema.parse(req.body);
    const booking = await completeDemoPaymentAndBook({
      userId: req.user!.userId,
      ...payload,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function simulateFailureHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { reason } = simulateFailureSchema.parse(req.body);
    const failure = getSimulatedFailureResponse(reason);
    res.status(402).json(failure);
  } catch (err) {
    next(err);
  }
}
