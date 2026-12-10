import { Armchair, Calendar, MapPin, Ticket, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const SEATS_PER_ROW = 8;

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number, seatIds: string[]) => Promise<void>;
}

function sortSeatIds(seats: string[]): string[] {
  return [...seats].sort((a, b) => {
    const rowDiff = a.charCodeAt(0) - b.charCodeAt(0);
    if (rowDiff !== 0) return rowDiff;
    return Number(a.slice(1)) - Number(b.slice(1));
  });
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allSeatIds = useMemo(() => {
    const ids: string[] = [];
    for (const row of SEAT_ROWS) {
      for (let col = 1; col <= SEATS_PER_ROW; col++) {
        ids.push(`${row}${col}`);
      }
    }
    return ids;
  }, []);

  const reservedSet = useMemo(() => {
    const reserved = new Set(event.reservedSeats ?? []);
    // Ensure the grid never exposes more available seats than event.seatsAvailable
    const remainingGridCapacity = Math.max(0, allSeatIds.length - reserved.size);
    const excessSeats = Math.max(0, remainingGridCapacity - event.seatsAvailable);
    if (excessSeats > 0) {
      let marked = 0;
      for (let i = allSeatIds.length - 1; i >= 0 && marked < excessSeats; i--) {
        if (!reserved.has(allSeatIds[i])) {
          reserved.add(allSeatIds[i]);
          marked++;
        }
      }
    }
    return reserved;
  }, [allSeatIds, event.reservedSeats, event.seatsAvailable]);

  const sortedSelected = useMemo(() => sortSeatIds(selectedSeats), [selectedSeats]);
  const liveSeatsAvailable = Math.max(0, event.seatsAvailable - selectedSeats.length);
  const totalPrice = Math.round(event.price * selectedSeats.length * 100) / 100;

  const toggleSeat = (seatId: string) => {
    if (reservedSet.has(seatId)) return;
    setError(null);

    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= event.seatsAvailable) {
        setError(`Only ${event.seatsAvailable} seat(s) available for this event.`);
        return prev;
      }
      return [...prev, seatId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedSeats.length === 0) {
      setError('Please select at least 1 seat from the venue map.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, selectedSeats.length, sortedSelected);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1F1D1A]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="my-auto w-full max-w-xl rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-6 shadow-[0_4px_20px_rgba(31,29,26,0.16)]">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <span className="rounded-[8px] border border-[#C85A32]/25 bg-[#C85A32]/12 px-2 py-0.5 font-mono text-xs font-semibold text-[#8F3718]">
              {event.eventCode}
            </span>
            <h2
              id="booking-modal-title"
              className="font-display mt-2 text-2xl font-bold leading-snug text-[#1F1D1A]"
            >
              {event.name}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E685F]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#C85A32]" strokeWidth={1.75} />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#C85A32]" strokeWidth={1.75} />
                {formatEventDate(event.dateTime)}
              </span>
            </div>
          </div>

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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E2DDD5] bg-[#FAF8F5] px-4 py-3 text-sm">
            <div>
              <span className="text-[#6E685F]">Price per ticket: </span>
              <span className="font-semibold text-[#1F1D1A]">{formatCurrency(event.price)}</span>
            </div>
            <div>
              <span className="text-[#6E685F]">Seats available: </span>
              <span data-testid="seats-available-count" className="font-bold text-[#1F1D1A]">
                {liveSeatsAvailable}
              </span>
            </div>
          </div>

          {/* Interactive Venue Seat Map */}
          <div className="rounded-[12px] border border-[#E2DDD5] bg-[#FAF8F5] p-4">
            {/* Curved Stage Header */}
            <div className="mb-4 flex flex-col items-center">
              <div className="h-3 w-3/4 rounded-t-[100%] border-t-2 border-[#C85A32]/50 bg-gradient-to-b from-[#C85A32]/12 to-transparent" />
              <span className="-mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E685F]">
                Stage / Performance Area
              </span>
            </div>

            {/* Seat Grid (Rows A-F, 8 seats per row with center aisle) */}
            <div className="space-y-1.5" role="group" aria-label="Venue seat map">
              {SEAT_ROWS.map((row) => (
                <div key={row} className="flex items-center justify-center gap-1.5">
                  <span className="w-4 text-center font-mono text-[11px] font-semibold text-[#6E685F]">
                    {row}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: SEATS_PER_ROW }, (_, idx) => {
                      const col = idx + 1;
                      const seatId = `${row}${col}`;
                      const isReserved = reservedSet.has(seatId);
                      const isSelected = selectedSeats.includes(seatId);

                      let seatClasses =
                        'border-[#2E6F40]/35 bg-[#FAF8F5] text-[#2E6F40] hover:border-[#2E6F40] hover:bg-[#2E6F40]/10';
                      if (isReserved) {
                        seatClasses =
                          'cursor-not-allowed border-[#E2DDD5] bg-[#EAE4DB]/70 text-[#A8A29E]';
                      } else if (isSelected) {
                        seatClasses =
                          'border-[#C85A32] bg-[#C85A32]/15 text-[#C85A32] shadow-xs';
                      }

                      return (
                        <React.Fragment key={seatId}>
                          {col === 5 && <div className="w-3 sm:w-5" aria-hidden="true" />}
                          <button
                            type="button"
                            disabled={isReserved}
                            onClick={() => toggleSeat(seatId)}
                            aria-label={`Seat ${seatId}${isReserved ? ' (Reserved)' : isSelected ? ' (Selected)' : ' (Available)'}`}
                            aria-pressed={isSelected}
                            title={
                              isReserved
                                ? `${seatId} — Reserved`
                                : isSelected
                                ? `${seatId} — Selected (click to remove)`
                                : `${seatId} — Available`
                            }
                            className={`flex h-9 w-9 flex-col items-center justify-center rounded-[8px] border transition-colors duration-150 sm:h-10 sm:w-10 ${seatClasses}`}
                          >
                            <Armchair className="h-4 w-4" strokeWidth={1.75} />
                            <span className="text-[9px] font-semibold leading-none">{seatId}</span>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <span className="w-4 text-center font-mono text-[11px] font-semibold text-[#6E685F]">
                    {row}
                  </span>
                </div>
              ))}
            </div>

            {/* Seat Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-5 border-t border-dashed border-[#D6CFC3] pt-3 text-xs text-[#6E685F]">
              <span className="inline-flex items-center gap-1.5">
                <Armchair className="h-4 w-4 text-[#2E6F40]" strokeWidth={1.75} />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Armchair className="h-4 w-4 text-[#C85A32]" strokeWidth={1.75} />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Armchair className="h-4 w-4 text-[#A8A29E]" strokeWidth={1.75} />
                Reserved
              </span>
            </div>
          </div>

          {/* Selected Seats Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E2DDD5] bg-[#FAF8F5] px-4 py-2.5 text-sm">
            <span className="font-medium text-[#6E685F]">
              {sortedSelected.length > 0 ? (
                <span>
                  Selected:{' '}
                  <span className="font-semibold text-[#1F1D1A]">
                    {sortedSelected.join(', ')}
                  </span>
                </span>
              ) : (
                'Click available seats on the map to select'
              )}
            </span>
            {sortedSelected.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sortedSelected.map((seatId) => (
                  <span
                    key={seatId}
                    className="rounded-[8px] border border-[#C85A32]/30 bg-[#C85A32]/12 px-2 py-0.5 font-mono text-xs font-semibold text-[#C85A32]"
                  >
                    {seatId}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-[12px] border border-dashed border-[#C85A32]/45 bg-[#C85A32]/10 px-4 py-3.5">
            <div>
              <span className="text-sm font-semibold text-[#1F1D1A]">Total Amount</span>
              <span className="ml-2 text-xs text-[#6E685F]">
                ({selectedSeats.length} {selectedSeats.length === 1 ? 'seat' : 'seats'})
              </span>
            </div>
            <span className="font-display text-2xl font-bold text-[#A84724]">
              {formatCurrency(totalPrice)}
            </span>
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
              className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-4 py-2.5 text-sm font-semibold text-[#1F1D1A] transition-colors duration-150 hover:bg-[#E8E3DA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || selectedSeats.length === 0}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Ticket className="h-4 w-4" strokeWidth={1.75} />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
