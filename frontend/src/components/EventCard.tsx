import { Calendar, MapPin, Pencil, PlusCircle, Ticket, Trash2, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryStyles, isEventPast } from '../utils/format';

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
  let seatBadgeClass = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25';

  if (past) {
    seatStatusText = 'Event Started';
    seatBadgeClass = 'bg-slate-700/40 text-slate-400 border-slate-600/40';
  } else if (soldOut) {
    seatStatusText = 'Sold Out';
    seatBadgeClass = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  } else if (event.seatsAvailable <= 15) {
    seatStatusText = `Only ${event.seatsAvailable} left`;
    seatBadgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 shadow-xl shadow-black/20 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40">
      <div className={`h-1.5 w-full bg-gradient-to-r ${styles.accent}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles.badge}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mb-3 line-clamp-2 text-lg font-bold tracking-tight text-white">
          {event.name}
        </h3>

        <div className="mb-5 space-y-2 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${seatBadgeClass}`}>
              {seatStatusText}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Ticket Price
            </p>
            <p className="text-xl font-extrabold text-white">{formatCurrency(event.price)}</p>
          </div>

          <button
            type="button"
            disabled={bookingDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              bookingDisabled
                ? 'cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-500'
                : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 active:scale-[0.98]'
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span>{past ? 'Started' : soldOut ? 'Sold Out' : 'Book'}</span>
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-800/60 pt-3">
            {onAddSeats && (
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Seats
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
