import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import { type EventRow, mapRowToEvent, parseSeatIds } from '../db/mappers';
import type { EventRecord } from '../models/types';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface SearchEventFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  private getReservedSeatsByEventIds(eventIds: string[]): Map<string, string[]> {
    const map = new Map<string, string[]>();
    if (eventIds.length === 0) return map;

    const placeholders = eventIds.map(() => '?').join(', ');
    const rows = this.db
      .prepare(
        `SELECT event_id, seat_ids
         FROM bookings
         WHERE status = 'confirmed' AND event_id IN (${placeholders})`
      )
      .all(...eventIds) as Array<{ event_id: string; seat_ids: string }>;

    for (const row of rows) {
      const seats = parseSeatIds(row.seat_ids);
      if (seats.length === 0) continue;
      const existing = map.get(row.event_id) ?? [];
      existing.push(...seats);
      map.set(row.event_id, existing);
    }

    return map;
  }

  private hydrateRows(rows: EventRow[]): EventRecord[] {
    if (rows.length === 0) return [];
    const seatMap = this.getReservedSeatsByEventIds(rows.map((r) => r.id));
    return rows.map((row) => mapRowToEvent(row, seatMap.get(row.id) ?? []));
  }

  findById(id: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? this.hydrateRows([row])[0] : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ? COLLATE NOCASE')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? this.hydrateRows([row])[0] : null;
  }

  findAll(options?: { includePast?: boolean; nowIso?: string }): EventRecord[] {
    const includePast = options?.includePast ?? false;
    const nowIso = options?.nowIso ?? new Date().toISOString();

    const sql = includePast
      ? 'SELECT * FROM events ORDER BY date_time ASC'
      : 'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC';

    const rows = (
      includePast ? this.db.prepare(sql).all() : this.db.prepare(sql).all(nowIso)
    ) as EventRow[];

    return this.hydrateRows(rows);
  }

  search(filters: SearchEventFilters, nowIso = new Date().toISOString()): EventRecord[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast && !filters.startDate) {
      conditions.push('date_time > ?');
      params.push(nowIso);
    }

    if (filters.q) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push('(name LIKE ? COLLATE NOCASE OR venue LIKE ? COLLATE NOCASE OR event_code LIKE ? COLLATE NOCASE)');
      params.push(pattern, pattern, pattern);
    }

    if (filters.name) {
      conditions.push('name LIKE ? COLLATE NOCASE');
      params.push(`%${filters.name.trim()}%`);
    }

    if (filters.venue) {
      conditions.push('venue LIKE ? COLLATE NOCASE');
      params.push(`%${filters.venue.trim()}%`);
    }

    if (filters.category) {
      conditions.push('category = ? COLLATE NOCASE');
      params.push(filters.category.trim());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`;
    const rows = this.db.prepare(sql).all(...params) as EventRow[];
    return this.hydrateRows(rows);
  }

  create(input: CreateEventInput): EventRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const isoDateTime = new Date(input.dateTime).toISOString();

    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.eventCode.trim(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        isoDateTime,
        input.price,
        input.seatsAvailable,
        now,
        now
      );

    return {
      id,
      eventCode: input.eventCode.trim(),
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: isoDateTime,
      price: input.price,
      seatsAvailable: input.seatsAvailable,
      reservedSeats: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  update(id: string, input: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedAt = new Date().toISOString();
    const nextEvent: EventRecord = {
      ...existing,
      eventCode: input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      venue: input.venue !== undefined ? input.venue.trim() : existing.venue,
      category:
        input.category !== undefined ? input.category.trim().toLowerCase() : existing.category,
      dateTime:
        input.dateTime !== undefined ? new Date(input.dateTime).toISOString() : existing.dateTime,
      price: input.price !== undefined ? input.price : existing.price,
      seatsAvailable:
        input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable,
      updatedAt,
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        nextEvent.eventCode,
        nextEvent.name,
        nextEvent.venue,
        nextEvent.category,
        nextEvent.dateTime,
        nextEvent.price,
        nextEvent.seatsAvailable,
        nextEvent.updatedAt,
        id
      );

    return nextEvent;
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  addSeats(id: string, seats: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(seats, updatedAt, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }
}
