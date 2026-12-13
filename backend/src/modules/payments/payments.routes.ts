import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import {
  createOrderHandler,
  demoCheckoutHandler,
  simulateFailureHandler,
  verifyAndBookHandler,
} from './payments.controller';

export const paymentsRouter = Router();

paymentsRouter.use(authenticate);

paymentsRouter.post('/create-order', createOrderHandler);
paymentsRouter.post('/verify-and-book', verifyAndBookHandler);
paymentsRouter.post('/demo-checkout', demoCheckoutHandler);
paymentsRouter.post('/simulate-failure', simulateFailureHandler);
