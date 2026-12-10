import { X } from 'lucide-react';
import React, { useState } from 'react';
import type { EventFormPayload, EventItem } from '../types';
import { CATEGORY_OPTIONS, toDatetimeLocalValue } from '../utils/format';

interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventFormPayload) => Promise<void>;
}

export function EventFormModal({ initialEvent, onClose, onSubmit }: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(
    initialEvent ? toDatetimeLocalValue(initialEvent.dateTime) : ''
  );
  const [price, setPrice] = useState(initialEvent ? String(initialEvent.price) : '50');
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : '100'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !dateTime) {
      setError('All fields are required.');
      return;
    }

    const parsedPrice = Number(price);
    const parsedSeats = Number(seatsAvailable);

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }

    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: new Date(dateTime).toISOString(),
        price: parsedPrice,
        seatsAvailable: parsedSeats,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="w-full max-w-lg rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-6 shadow-[0_4px_20px_rgba(31,29,26,0.16)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="event-form-title" className="font-display text-xl font-bold text-[#1F1D1A]">
            {isEditing ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[8px] p-1.5 text-[#6E685F] transition hover:bg-[#E8E3DA] hover:text-[#1F1D1A]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
                Event Code
              </label>
              <input
                id="evt-code"
                type="text"
                required
                placeholder="EVT-2026-01"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
                Category
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm capitalize text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              placeholder="Symphony Under the Stars"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
              Venue
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              placeholder="Grand Amphitheatre"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="evt-price" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
                Price ($)
              </label>
              <input
                id="evt-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="evt-seats" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
                Seats Available
              </label>
              <input
                id="evt-seats"
                type="number"
                min="0"
                step="1"
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="evt-datetime" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
                Date &amp; Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-2 text-xs text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[8px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-3 py-2 text-sm font-medium text-[#8A261B]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-4 py-2 text-sm font-semibold text-[#1F1D1A] transition-colors duration-150 hover:bg-[#E8E3DA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[8px] bg-[#C85A32] px-5 py-2 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
