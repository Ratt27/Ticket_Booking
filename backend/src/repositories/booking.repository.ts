import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import type { BookingRecord, BookingStatus, BookingWithEvent, EventRecord } from '../models/types';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingJoinedRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_price: number;
}

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function mapRowToBooking(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

function mapRowToEvent(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    price: row.price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: string): BookingRecord | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? mapRowToBooking(row) : null;
  }

  findByUserIdWithEvent(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.event_code, e.name AS event_name, e.venue AS event_venue,
           e.category AS event_category, e.date_time AS event_date_time, e.price AS event_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingJoinedRow[];

    return rows.map((row) => ({
      ...mapRowToBooking(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        price: row.event_price,
      },
    }));
  }

  createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    totalPrice: number;
  }): { booking: BookingRecord; event: EventRecord } {
    const runTransaction = this.db.transaction(() => {
      const now = new Date().toISOString();
      const seatUpdate = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(input.tickets, now, input.eventId, input.tickets);

      if (seatUpdate.changes === 0) {
        throw new BadRequestError('Not enough seats available for this booking');
      }

      const bookingId = crypto.randomUUID();
      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(bookingId, input.userId, input.eventId, input.tickets, input.totalPrice, now);

      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow;
      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(input.eventId) as EventRow;

      return {
        booking: mapRowToBooking(bookingRow),
        event: mapRowToEvent(eventRow),
      };
    });

    return runTransaction();
  }

  cancelBookingAtomic(bookingId: string): { booking: BookingRecord; event: EventRecord } {
    const runTransaction = this.db.transaction(() => {
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow | undefined;

      if (!bookingRow) {
        throw new NotFoundError('Booking not found');
      }

      if (bookingRow.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled');
      }

      const now = new Date().toISOString();
      this.db
        .prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`)
        .run(bookingId);

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(bookingRow.tickets, now, bookingRow.event_id);

      const updatedBooking = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow;
      const updatedEvent = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as EventRow;

      return {
        booking: mapRowToBooking(updatedBooking),
        event: mapRowToEvent(updatedEvent),
      };
    });

    return runTransaction();
  }
}
