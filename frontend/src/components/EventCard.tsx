import { Armchair, Calendar, MapPin, Pencil, PlusCircle, Ticket, Trash2 } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryStyles, isEventPast } from '../utils/format';
import { CategoryBadge } from './CategoryBadge';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
}

export function EventCard({
  event,
  isAdmin,
  onBook,
  onAddSeats,
  onEdit,
  onDelete,
}: EventCardProps) {
  const past = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const bookingDisabled = past || soldOut;
  const styles = getCategoryStyles(event.category);

  let seatStatusText = `${event.seatsAvailable} seats left`;
  let seatBadgeClass = 'bg-[#2E6648]/10 text-[#1F4A33] border-[#2E6648]/25';

  if (past) {
    seatStatusText = 'Event Started';
    seatBadgeClass = 'bg-[#E8E3DA] text-[#6E685F] border-[#E2DDD5]';
  } else if (soldOut) {
    seatStatusText = 'Sold Out';
    seatBadgeClass = 'bg-[#B43C2E]/12 text-[#8A261B] border-[#B43C2E]/30';
  } else if (event.seatsAvailable <= 15) {
    seatStatusText = `Only ${event.seatsAvailable} left`;
    seatBadgeClass = 'bg-[#945D14]/12 text-[#6B420A] border-[#945D14]/30';
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] shadow-[0_4px_20px_rgba(31,29,26,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/50">
      <div className={`h-1.5 w-full bg-gradient-to-r ${styles.accent}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <CategoryBadge category={event.category} />
          <span className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-0.5 font-mono text-xs text-[#6E685F]">
            {event.eventCode}
          </span>
        </div>

        <h3 className="font-display mb-3.5 line-clamp-2 text-xl font-bold leading-snug text-[#1F1D1A]">
          {event.name}
        </h3>

        <div className="mb-5 space-y-2.5 text-sm text-[#6E685F]">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#C85A32]" strokeWidth={1.75} />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#C85A32]" strokeWidth={1.75} />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Armchair className="h-4 w-4 shrink-0 text-[#C85A32]" strokeWidth={1.75} />
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${seatBadgeClass}`}
            >
              {seatStatusText}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-[#D6CFC3] pt-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E685F]">
              Admission
            </p>
            <p className="text-xl font-bold text-[#1F1D1A]">{formatCurrency(event.price)}</p>
          </div>

          <button
            type="button"
            disabled={bookingDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-[8px] px-4 py-2.5 text-sm font-semibold transition-colors duration-150 ${
              bookingDisabled
                ? 'cursor-not-allowed border border-[#E2DDD5] bg-[#E8E3DA] text-[#6E685F]'
                : 'bg-[#C85A32] text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 hover:bg-[#A84724] active:scale-[0.98]'
            }`}
          >
            <Ticket className="h-4 w-4" strokeWidth={1.75} />
            <span>{past ? 'Started' : soldOut ? 'Sold Out' : 'Book Now'}</span>
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#E2DDD5] pt-3">
            {onAddSeats && (
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#2E6648]/30 bg-[#2E6648]/10 px-2.5 py-1 text-xs font-semibold text-[#1F4A33] transition hover:bg-[#2E6648]/20"
              >
                <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                Seats
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#1F1D1A] transition hover:border-[#C85A32]/50 hover:text-[#A84724]"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#B43C2E]/30 bg-[#B43C2E]/10 px-2.5 py-1 text-xs font-semibold text-[#8A261B] transition hover:bg-[#B43C2E]/20"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
