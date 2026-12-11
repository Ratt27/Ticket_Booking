import type { BookingDoc, EventDoc, UserDoc } from '../models/schemas';
import type { BookingRecord, EventRecord, PublicUser, User, UserRole } from '../models/types';

function resolveRole(role: unknown): UserRole {
  return role === 'admin' ? 'admin' : 'user';
}

export function mapDocToUser(doc: UserDoc): User {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: resolveRole(doc.role),
    createdAt: doc.createdAt.toISOString(),
  };
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: resolveRole(user.role),
    createdAt: user.createdAt,
  };
}

export function mapDocToEvent(doc: EventDoc, reservedSeats: string[] = []): EventRecord {
  return {
    id: doc._id.toString(),
    eventCode: doc.eventCode,
    name: doc.name,
    venue: doc.venue,
    category: doc.category,
    dateTime: doc.dateTime.toISOString(),
    price: doc.price,
    seatsAvailable: doc.seatsAvailable,
    reservedSeats,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapDocToBooking(doc: BookingDoc): BookingRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    eventId: doc.eventId.toString(),
    tickets: doc.tickets,
    seatIds: doc.seatIds ?? [],
    totalPrice: doc.totalPrice,
    bookedAt: doc.bookedAt.toISOString(),
    status: doc.status,
  };
}
