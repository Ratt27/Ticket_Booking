import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../models/types';
import type { EventService } from '../services/event.service';
import { BadRequestError } from '../utils/errors';

const isoDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date/time format',
  });

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50, 'Event code is too long'),
  name: z.string().trim().min(1, 'Event name is required').max(150, 'Event name is too long'),
  venue: z.string().trim().min(1, 'Venue is required').max(150, 'Venue is too long'),
  category: z.string().trim().min(1, 'Category is required').max(60, 'Category is too long'),
  dateTime: isoDateSchema,
  price: z.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return num;
}

function parseOptionalDate(raw: unknown, fieldName: string, endOfDay = false): string | undefined {
  if (raw === undefined || raw === '') return undefined;
  const value = String(raw).trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = isDateOnly
    ? new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
    : new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldName} is not a valid date`);
  }
  return parsed.toISOString();
}

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const includePast = req.query.includePast === 'true';
    const events = await this.eventService.listEvents(includePast);
    res.status(200).json({ events });
  };

  getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const event = await this.eventService.getEventById(String(req.params.id));
    res.status(200).json({ event });
  };

  search = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const events = await this.eventService.searchEvents({
      q: typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q : undefined,
      name: typeof req.query.name === 'string' && req.query.name.trim() ? req.query.name : undefined,
      venue:
        typeof req.query.venue === 'string' && req.query.venue.trim() ? req.query.venue : undefined,
      category:
        typeof req.query.category === 'string' && req.query.category.trim()
          ? req.query.category
          : undefined,
      startDate: parseOptionalDate(req.query.startDate, 'startDate', false),
      endDate: parseOptionalDate(req.query.endDate, 'endDate', true),
      minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
      maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
      includePast: req.query.includePast === 'true',
    });

    res.status(200).json({ events });
  };

  create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const parsed = createEventSchema.parse(req.body);
    const event = await this.eventService.createEvent(parsed);
    res.status(201).json({ event });
  };

  update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const parsed = updateEventSchema.parse(req.body);
    const event = await this.eventService.updateEvent(String(req.params.id), parsed);
    res.status(200).json({ event });
  };

  remove = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(String(req.params.id));
    res.status(200).json({ message: 'Event deleted successfully' });
  };
}
