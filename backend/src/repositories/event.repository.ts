import mongoose, { type QueryFilter } from 'mongoose';
import { mapDocToEvent } from '../db/mappers';
import { BookingModel, type EventDoc, EventModel } from '../models/schemas';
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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class EventRepository {
  private async getReservedSeatsByEventIds(
    eventIds: mongoose.Types.ObjectId[]
  ): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (eventIds.length === 0) return map;

    const rows = await BookingModel.find(
      { eventId: { $in: eventIds }, status: 'confirmed' },
      { eventId: 1, seatIds: 1 }
    )
      .lean()
      .exec();

    for (const row of rows) {
      if (!row.seatIds || row.seatIds.length === 0) continue;
      const key = row.eventId.toString();
      const existing = map.get(key) ?? [];
      existing.push(...row.seatIds);
      map.set(key, existing);
    }

    return map;
  }

  private async hydrateDocs(docs: EventDoc[]): Promise<EventRecord[]> {
    if (docs.length === 0) return [];
    const seatMap = await this.getReservedSeatsByEventIds(docs.map((d) => d._id));
    return docs.map((doc) => mapDocToEvent(doc, seatMap.get(doc._id.toString()) ?? []));
  }

  async findById(id: string): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    const doc = await EventModel.findById(id).lean().exec();
    if (!doc) return null;
    const [hydrated] = await this.hydrateDocs([doc]);
    return hydrated;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const doc = await EventModel.findOne({ eventCodeLower: eventCode.trim().toLowerCase() })
      .lean()
      .exec();
    if (!doc) return null;
    const [hydrated] = await this.hydrateDocs([doc]);
    return hydrated;
  }

  async findAll(options?: { includePast?: boolean; nowDate?: Date }): Promise<EventRecord[]> {
    const includePast = options?.includePast ?? false;
    const now = options?.nowDate ?? new Date();
    const filter: QueryFilter<EventDoc> = includePast ? {} : { dateTime: { $gt: now } };

    const docs = await EventModel.find(filter).sort({ dateTime: 1 }).lean().exec();
    return this.hydrateDocs(docs);
  }

  async search(filters: SearchEventFilters, nowDate = new Date()): Promise<EventRecord[]> {
    const query: QueryFilter<EventDoc> = {};

    const dateRange: { $gt?: Date; $gte?: Date; $lte?: Date } = {};
    if (!filters.includePast && !filters.startDate) {
      dateRange.$gt = nowDate;
    }
    if (filters.startDate) {
      dateRange.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      dateRange.$lte = new Date(filters.endDate);
    }
    if (Object.keys(dateRange).length > 0) {
      query.dateTime = dateRange;
    }

    if (filters.q) {
      const regex = new RegExp(escapeRegExp(filters.q.trim()), 'i');
      query.$or = [{ name: regex }, { venue: regex }, { eventCode: regex }];
    }

    if (filters.name) {
      query.name = new RegExp(escapeRegExp(filters.name.trim()), 'i');
    }

    if (filters.venue) {
      query.venue = new RegExp(escapeRegExp(filters.venue.trim()), 'i');
    }

    if (filters.category) {
      query.category = filters.category.trim().toLowerCase();
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const priceRange: { $gte?: number; $lte?: number } = {};
      if (filters.minPrice !== undefined) priceRange.$gte = filters.minPrice;
      if (filters.maxPrice !== undefined) priceRange.$lte = filters.maxPrice;
      query.price = priceRange;
    }

    const docs = await EventModel.find(query).sort({ dateTime: 1 }).lean().exec();
    return this.hydrateDocs(docs);
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    const trimmedCode = input.eventCode.trim();
    const doc = await EventModel.create({
      eventCode: trimmedCode,
      eventCodeLower: trimmedCode.toLowerCase(),
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: new Date(input.dateTime),
      price: input.price,
      seatsAvailable: input.seatsAvailable,
    });

    return mapDocToEvent(doc.toObject(), []);
  }

  async update(id: string, input: UpdateEventInput): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const updateSet: Partial<EventDoc> = {};
    if (input.eventCode !== undefined) {
      const trimmedCode = input.eventCode.trim();
      updateSet.eventCode = trimmedCode;
      updateSet.eventCodeLower = trimmedCode.toLowerCase();
    }
    if (input.name !== undefined) updateSet.name = input.name.trim();
    if (input.venue !== undefined) updateSet.venue = input.venue.trim();
    if (input.category !== undefined) updateSet.category = input.category.trim().toLowerCase();
    if (input.dateTime !== undefined) updateSet.dateTime = new Date(input.dateTime);
    if (input.price !== undefined) updateSet.price = input.price;
    if (input.seatsAvailable !== undefined) updateSet.seatsAvailable = input.seatsAvailable;

    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $set: updateSet },
      { returnDocument: 'after', runValidators: true }
    )
      .lean()
      .exec();

    if (!doc) return null;
    const [hydrated] = await this.hydrateDocs([doc]);
    return hydrated;
  }

  async delete(id: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) {
      return false;
    }
    const deleted = await EventModel.findByIdAndDelete(id).lean().exec();
    if (!deleted) return false;
    await BookingModel.deleteMany({ eventId: deleted._id }).exec();
    return true;
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { returnDocument: 'after' }
    )
      .lean()
      .exec();

    if (!doc) return null;
    const [hydrated] = await this.hydrateDocs([doc]);
    return hydrated;
  }
}
