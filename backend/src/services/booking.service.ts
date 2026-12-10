import type { BookingRecord, BookingWithEvent, EventRecord } from '../models/types';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): { booking: BookingRecord; event: EventRecord } {
    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
    }

    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Only ${event.seatsAvailable} seats available, cannot book ${tickets} tickets`
      );
    }

    const totalPrice = Math.round(event.price * tickets * 100) / 100;
    return this.bookingRepository.createBookingAtomic({
      userId,
      eventId,
      tickets,
      totalPrice,
    });
  }

  addSeats(eventId: string, seats: number): EventRecord {
    const updated = this.eventRepository.addSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  getUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(
    userId: string,
    bookingId: string
  ): { booking: BookingRecord; event: EventRecord } {
    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }

    const event = this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking for an event that has already started');
    }

    return this.bookingRepository.cancelBookingAtomic(bookingId);
  }
}
