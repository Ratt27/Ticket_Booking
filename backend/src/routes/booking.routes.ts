import { Router, type RequestHandler } from 'express';
import type { BookingController } from '../controllers/booking.controller';
import { asyncHandler } from '../middleware/error.middleware';

export function createBookingRouter(
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', asyncHandler(bookingController.myBookings));
  router.post('/:id/cancel', asyncHandler(bookingController.cancel));

  return router;
}
