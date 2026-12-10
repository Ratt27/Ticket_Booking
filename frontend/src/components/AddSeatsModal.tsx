import { PlusCircle, X } from 'lucide-react';
import React, { useState } from 'react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('50');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError('Please enter a whole number of at least 1 seat.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-sm rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-6 shadow-[0_4px_20px_rgba(31,29,26,0.16)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="add-seats-title" className="font-display text-lg font-bold text-[#1F1D1A]">
            Add Seats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[8px] p-1 text-[#6E685F] transition hover:bg-[#E8E3DA] hover:text-[#1F1D1A]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <p className="mb-4 text-sm text-[#6E685F]">
          <span className="font-semibold text-[#1F1D1A]">{event.name}</span> currently has{' '}
          <span className="font-semibold text-[#1F1D1A]">{event.seatsAvailable}</span> seats available.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="seats-to-add" className="mb-1 block text-xs font-medium text-[#1F1D1A]">
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>

          <div className="flex gap-2">
            {[10, 25, 50, 100].map((preset) => {
              const active = seats === String(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSeats(String(preset))}
                  className={`rounded-[8px] border px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? 'border-[#C85A32] bg-[#C85A32] text-[#FFFFFF]'
                      : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#1F1D1A] hover:border-[#C85A32]/50'
                  }`}
                >
                  +{preset}
                </button>
              );
            })}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[8px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-3 py-2 text-sm font-medium text-[#8A261B]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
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
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#C85A32] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#A84724] disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
              <span>{submitting ? 'Adding...' : 'Add Seats'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
