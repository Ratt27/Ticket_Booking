import type { EventRecord } from '../models/types';
import {
  type CreateEventInput,
  EventRepository,
  type SearchEventFilters,
  type UpdateEventInput,
} from '../repositories/event.repository';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  listEvents(includePast = false): EventRecord[] {
    return this.eventRepository.findAll({ includePast });
  }

  getEventById(id: string): EventRecord {
    const event = this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  searchEvents(filters: SearchEventFilters): EventRecord[] {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot be greater than maxPrice');
    }

    if (
      filters.startDate &&
      filters.endDate &&
      new Date(filters.startDate) > new Date(filters.endDate)
    ) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    return this.eventRepository.search(filters);
  }

  createEvent(input: CreateEventInput): EventRecord {
    const existingByCode = this.eventRepository.findByEventCode(input.eventCode);
    if (existingByCode) {
      throw new ConflictError(`An event with event code "${input.eventCode.trim()}" already exists`);
    }

    return this.eventRepository.create(input);
  }

  updateEvent(id: string, input: UpdateEventInput): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const existingByCode = this.eventRepository.findByEventCode(input.eventCode);
      if (existingByCode && existingByCode.id !== id) {
        throw new ConflictError(
          `An event with event code "${input.eventCode.trim()}" already exists`
        );
      }
    }

    const updated = this.eventRepository.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
