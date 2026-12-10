import { Minus, Plus, Ticket, X } from 'lucide-react';
import React, { useState } from 'react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxTickets = Math.max(1, event.seatsAvailable);
  const totalPrice = Math.round(event.price * tickets * 100) / 100;
  const seatPresets = [1, 2, 3, 4].filter((n) => n <= event.seatsAvailable);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seatsAvailable) {
      setError(`Please select a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2DDD5] bg-[#F2EFE9] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <span className="rounded border border-[#C85A32]/25 bg-[#C85A32]/12 px-2 py-0.5 font-mono text-xs font-semibold text-[#8F3718]">
              {event.eventCode}
            </span>
            <h2 id="booking-modal-title" className="mt-1.5 text-xl font-bold text-[#1F1D1A]">
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-[#6E685F]">
              {event.venue} &bull; {formatEventDate(event.dateTime)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6E685F] transition hover:bg-[#E8E3DA] hover:text-[#1F1D1A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] p-4">
            <div className="flex items-center justify-between text-sm text-[#1F1D1A]">
              <span>Price per ticket</span>
              <span className="font-semibold text-[#1F1D1A]">{formatCurrency(event.price)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm text-[#6E685F]">
              <span>Seats available</span>
              <span className="font-medium text-[#1F1D1A]">{event.seatsAvailable}</span>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-count" className="mb-2 block text-sm font-medium text-[#1F1D1A]">
              Select Seats / Tickets
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  disabled={tickets <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-[#1F1D1A] transition hover:border-[#C85A32]/50 hover:bg-[#E8E3DA] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>

                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={maxTickets}
                  step={1}
                  value={tickets}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="h-10 w-20 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-center text-base font-bold text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
                />

                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() => setTickets((prev) => Math.min(maxTickets, prev + 1))}
                  disabled={tickets >= maxTickets}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-[#1F1D1A] transition hover:border-[#C85A32]/50 hover:bg-[#E8E3DA] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {seatPresets.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {seatPresets.map((count) => {
                    const isSelected = tickets === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setTickets(count)}
                        className={`h-9 min-w-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors duration-150 ${
                          isSelected
                            ? 'border-[#C85A32] bg-[#C85A32] text-[#FFFFFF]'
                            : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#1F1D1A] hover:border-[#C85A32]/50'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#C85A32]/30 bg-[#C85A32]/10 px-4 py-3">
            <span className="text-sm font-semibold text-[#1F1D1A]">Total Amount</span>
            <span className="text-2xl font-extrabold text-[#A84724]">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-3 py-2 text-sm font-medium text-[#8A261B]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] px-4 py-2.5 text-sm font-semibold text-[#1F1D1A] transition-colors duration-150 hover:bg-[#E8E3DA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724] disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
