import mongoose, { Schema, type Types } from 'mongoose';
import type { BookingStatus, UserRole } from '../models/types';

export interface UserDoc {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

export interface EventDoc {
  _id: Types.ObjectId;
  eventCode: string;
  eventCodeLower: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  tickets: number;
  seatIds: string[];
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

const userSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

const eventSchema = new Schema<EventDoc>(
  {
    eventCode: { type: String, required: true, trim: true },
    eventCodeLower: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    dateTime: { type: Date, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  {
    timestamps: true,
  }
);

const bookingSchema = new Schema<BookingDoc>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  tickets: { type: Number, required: true, min: 1 },
  seatIds: { type: [String], default: [] },
  totalPrice: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, required: true, default: () => new Date() },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled'],
    default: 'confirmed',
    required: true,
  },
});

// Prevent concurrent double-booking of the same seat on confirmed bookings
bookingSchema.index(
  { eventId: 1, seatIds: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserDoc>) ||
  mongoose.model<UserDoc>('User', userSchema);

export const EventModel =
  (mongoose.models.Event as mongoose.Model<EventDoc>) ||
  mongoose.model<EventDoc>('Event', eventSchema);

export const BookingModel =
  (mongoose.models.Booking as mongoose.Model<BookingDoc>) ||
  mongoose.model<BookingDoc>('Booking', bookingSchema);
