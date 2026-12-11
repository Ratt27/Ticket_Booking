import type { BookingRecord, BookingWithEvent, EventRecord } from '../models/types';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    seatIds?: string[]
  ): Promise<{ booking: BookingRecord; event: EventRecord }> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
    }

    if (seatIds !== undefined) {
      const uniqueSeats = new Set(seatIds);
      if (uniqueSeats.size !== seatIds.length) {
        throw new BadRequestError('Duplicate seats cannot be selected in one booking');
      }
      if (seatIds.length !== tickets) {
        throw new BadRequestError('Selected seat count must match ticket count');
      }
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
      seatIds,
      totalPrice,
    });
  }

  async addSeats(eventId: string, seats: number): Promise<EventRecord> {
    const updated = await this.eventRepository.addSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  async cancelBooking(
    userId: string,
    bookingId: string
  ): Promise<{ booking: BookingRecord; event: EventRecord }> {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }

    const event = await this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking for an event that has already started');
    }

    return this.bookingRepository.cancelBookingAtomic(bookingId);
  }
}
