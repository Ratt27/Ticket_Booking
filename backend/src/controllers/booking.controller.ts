import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../models/types';
import type { BookingService } from '../services/booking.service';
import { sendBookingConfirmationEmail } from '../utils/email';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number' })
    .int('Tickets must be a whole number')
    .min(1, 'Must book at least 1 ticket'),
  seatIds: z.array(z.string().trim().min(1)).optional(),
});

const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a whole number' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { tickets, seatIds } = bookTicketsSchema.parse(req.body);
    const result = await this.bookingService.bookTickets(
      req.user!.id,
      String(req.params.id),
      tickets,
      seatIds
    );

    try {
      await sendBookingConfirmationEmail({
        to: req.user!.email,
        userName: req.user!.name,
        bookingId: result.booking.id,
        eventName: result.event.name,
        eventCode: result.event.eventCode,
        venue: result.event.venue,
        eventDateTime: result.event.dateTime,
        tickets: result.booking.tickets,
        seatIds: result.booking.seatIds,
        totalPrice: result.booking.totalPrice,
        bookedAt: result.booking.bookedAt,
      });
    } catch (emailError) {
      console.error('Booking confirmation email dispatch failed:', emailError);
    }

    res.status(201).json(result);
  };

  addSeats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await this.bookingService.addSeats(String(req.params.id), seats);
    res.status(200).json({ event });
  };

  myBookings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const bookings = await this.bookingService.getUserBookings(req.user!.id);
    res.status(200).json({ bookings });
  };

  cancel = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.bookingService.cancelBooking(req.user!.id, String(req.params.id));
    res.status(200).json(result);
  };
}
