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

  async listEvents(includePast = false): Promise<EventRecord[]> {
    return this.eventRepository.findAll({ includePast });
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async searchEvents(filters: SearchEventFilters): Promise<EventRecord[]> {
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

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const existingByCode = await this.eventRepository.findByEventCode(input.eventCode);
    if (existingByCode) {
      throw new ConflictError(`An event with event code "${input.eventCode.trim()}" already exists`);
    }

    return this.eventRepository.create(input);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const existingByCode = await this.eventRepository.findByEventCode(input.eventCode);
      if (existingByCode && existingByCode.id !== id) {
        throw new ConflictError(
          `An event with event code "${input.eventCode.trim()}" already exists`
        );
      }
    }

    const updated = await this.eventRepository.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const deleted = await this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
