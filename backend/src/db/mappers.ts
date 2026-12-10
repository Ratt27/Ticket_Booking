import type { EventRecord } from '../models/types';

export interface EventRow {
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

export function parseSeatIds(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function mapRowToEvent(row: EventRow, reservedSeats: string[] = []): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    price: row.price,
    seatsAvailable: row.seats_available,
    reservedSeats,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
