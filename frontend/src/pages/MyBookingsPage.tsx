import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingsApi } from '../services/api';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryStyles, isEventPast } from '../utils/format';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bookingsApi.myBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: BookingItem) => {
    if (!token) return;
    if (
      !window.confirm(
        `Cancel ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for "${booking.event.name}"?`
      )
    ) {
      return;
    }

    setCancellingId(booking.id);
    setError(null);
    try {
      const res = await bookingsApi.cancel(token, booking.id);
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: res.booking.status } : b))
      );
      setToast(`Cancelled booking for "${booking.event.name}" and returned ${booking.tickets} seat(s).`);
      window.setTimeout(() => setToast(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalConfirmedSpend = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your upcoming tickets, booking receipts, and cancellations.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-center">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Active Bookings</p>
            <p className="text-xl font-bold text-emerald-400">{confirmedCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-center">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Total Confirmed</p>
            <p className="text-xl font-bold text-white">{formatCurrency(totalConfirmedSpend)}</p>
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <Ticket className="mb-3 h-10 w-10 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-200">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Browse upcoming events and reserve your seats in seconds.
          </p>
          <Link
            to="/"
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = isEventPast(booking.event.dateTime);
            const canCancel = booking.status === 'confirmed' && !eventStarted;
            const styles = getCategoryStyles(booking.event.category);

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles.badge}`}
                    >
                      {booking.event.category}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                          : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {booking.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-white">{booking.event.name}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-400" />
                      {formatEventDate(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on {formatEventDate(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-slate-800 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-xl font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-500">
                      {booking.status === 'cancelled' ? 'Cancelled' : 'Event Started'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
