import mongoose from 'mongoose';
import { mapDocToBooking, mapDocToEvent } from '../db/mappers';
import { BookingModel, type EventDoc, EventModel } from '../models/schemas';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../models/types';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

export class BookingRepository {
  private async getReservedSeatsForEvent(eventId: string | mongoose.Types.ObjectId): Promise<string[]> {
    const rows = await BookingModel.find(
      { eventId, status: 'confirmed' },
      { seatIds: 1 }
    )
      .lean()
      .exec();

    return rows.flatMap((r) => r.seatIds ?? []);
  }

  async findById(id: string): Promise<BookingRecord | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    const doc = await BookingModel.findById(id).lean().exec();
    return doc ? mapDocToBooking(doc) : null;
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    if (!mongoose.isValidObjectId(userId)) {
      return [];
    }

    const docs = await BookingModel.find({ userId })
      .sort({ bookedAt: -1 })
      .populate<{ eventId: EventDoc | null }>('eventId')
      .lean()
      .exec();

    const results: BookingWithEvent[] = [];
    for (const doc of docs) {
      if (!doc.eventId) continue;
      const evt = doc.eventId;
      results.push({
        id: doc._id.toString(),
        userId: doc.userId.toString(),
        eventId: evt._id.toString(),
        tickets: doc.tickets,
        seatIds: doc.seatIds ?? [],
        totalPrice: doc.totalPrice,
        bookedAt: doc.bookedAt.toISOString(),
        status: doc.status,
        event: {
          id: evt._id.toString(),
          eventCode: evt.eventCode,
          name: evt.name,
          venue: evt.venue,
          category: evt.category,
          dateTime: evt.dateTime.toISOString(),
          price: evt.price,
        },
      });
    }

    return results;
  }

  async createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    seatIds?: string[];
    totalPrice: number;
  }): Promise<{ booking: BookingRecord; event: EventRecord }> {
    const requestedSeats = input.seatIds ?? [];

    if (requestedSeats.length > 0) {
      const conflictDoc = await BookingModel.exists({
        eventId: input.eventId,
        status: 'confirmed',
        seatIds: { $in: requestedSeats },
      });
      if (conflictDoc) {
        throw new ConflictError(
          `One or more selected seats (${requestedSeats.join(', ')}) are already reserved for this event`
        );
      }
    }

    const updatedEvent = await EventModel.findOneAndUpdate(
      { _id: input.eventId, seatsAvailable: { $gte: input.tickets } },
      { $inc: { seatsAvailable: -input.tickets } },
      { returnDocument: 'after' }
    )
      .lean()
      .exec();

    if (!updatedEvent) {
      throw new BadRequestError('Not enough seats available for this booking');
    }

    try {
      const createdBooking = await BookingModel.create({
        userId: input.userId,
        eventId: input.eventId,
        tickets: input.tickets,
        seatIds: requestedSeats,
        totalPrice: input.totalPrice,
        bookedAt: new Date(),
        status: 'confirmed',
      });

      const reservedSeats = await this.getReservedSeatsForEvent(input.eventId);
      return {
        booking: mapDocToBooking(createdBooking.toObject()),
        event: mapDocToEvent(updatedEvent, reservedSeats),
      };
    } catch (error: unknown) {
      // Roll back decremented seats if booking creation fails (e.g. concurrent seat conflict)
      await EventModel.updateOne(
        { _id: input.eventId },
        { $inc: { seatsAvailable: input.tickets } }
      ).exec();

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: number }).code === 11000
      ) {
        throw new ConflictError(
          `One or more selected seats (${requestedSeats.join(', ')}) are already reserved for this event`
        );
      }
      throw error;
    }
  }

  async cancelBookingAtomic(
    bookingId: string
  ): Promise<{ booking: BookingRecord; event: EventRecord }> {
    const updatedBooking = await BookingModel.findOneAndUpdate(
      { _id: bookingId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' }
    )
      .lean()
      .exec();

    if (!updatedBooking) {
      const existing = await BookingModel.findById(bookingId).lean().exec();
      if (!existing) {
        throw new NotFoundError('Booking not found');
      }
      throw new ConflictError('Booking is already cancelled');
    }

    const updatedEvent = await EventModel.findByIdAndUpdate(
      updatedBooking.eventId,
      { $inc: { seatsAvailable: updatedBooking.tickets } },
      { returnDocument: 'after' }
    )
      .lean()
      .exec();

    if (!updatedEvent) {
      throw new NotFoundError('Associated event not found');
    }

    const reservedSeats = await this.getReservedSeatsForEvent(updatedBooking.eventId);
    return {
      booking: mapDocToBooking(updatedBooking),
      event: mapDocToEvent(updatedEvent, reservedSeats),
    };
  }
}
