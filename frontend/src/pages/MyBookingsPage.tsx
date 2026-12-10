import { Calendar, CheckCircle2, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CategoryBadge } from '../components/CategoryBadge';
import { useAuth } from '../context/AuthContext';
import { bookingsApi } from '../services/api';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDate, isEventPast } from '../utils/format';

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
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1F1D1A]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#6E685F]">
            Track your upcoming tickets, booking receipts, and cancellations.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] px-4 py-2.5 text-center shadow-[0_4px_20px_rgba(31,29,26,0.06)]">
            <p className="text-[11px] uppercase tracking-wider text-[#6E685F]">Active Bookings</p>
            <p className="font-display text-xl font-bold text-[#1F4A33]">{confirmedCount}</p>
          </div>
          <div className="rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] px-4 py-2.5 text-center shadow-[0_4px_20px_rgba(31,29,26,0.06)]">
            <p className="text-[11px] uppercase tracking-wider text-[#6E685F]">Total Confirmed</p>
            <p className="font-display text-xl font-bold text-[#1F1D1A]">
              {formatCurrency(totalConfirmedSpend)}
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[12px] border border-[#2E6648]/30 bg-[#2E6648]/10 px-4 py-3 text-sm font-medium text-[#1F4A33]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E6648]" strokeWidth={1.75} />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-4 py-3 text-sm font-medium text-[#8A261B]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D6CFC3] bg-[#F2EFE9]/70 px-6 py-16 text-center">
          <Ticket className="mb-3 h-10 w-10 text-[#6E685F]" strokeWidth={1.75} />
          <h2 className="font-display text-lg font-bold text-[#1F1D1A]">No bookings yet</h2>
          <p className="mt-1 text-sm text-[#6E685F]">
            Browse upcoming events and reserve your seats in seconds.
          </p>
          <Link
            to="/"
            className="mt-4 rounded-[8px] bg-[#C85A32] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#A84724]"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = isEventPast(booking.event.dateTime);
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-5 shadow-[0_4px_20px_rgba(31,29,26,0.06)] sm:flex-row sm:items-center"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={booking.event.category} />
                    <span className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2 py-0.5 font-mono text-xs text-[#6E685F]">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        booking.status === 'confirmed'
                          ? 'border-[#2E6648]/30 bg-[#2E6648]/12 text-[#1F4A33]'
                          : 'border-[#B43C2E]/30 bg-[#B43C2E]/12 text-[#8A261B]'
                      }`}
                    >
                      {booking.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-[#1F1D1A]">
                    {booking.event.name}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#6E685F]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#C85A32]" strokeWidth={1.75} />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#C85A32]" strokeWidth={1.75} />
                      {formatEventDate(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-[#6E685F]">
                    <Clock className="h-3.5 w-3.5 text-[#6E685F]" strokeWidth={1.75} />
                    Booked on {formatEventDate(booking.bookedAt)}
                  </p>
                  {booking.seatIds && booking.seatIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-xs font-medium text-[#6E685F]">Seats:</span>
                      {booking.seatIds.map((seatId) => (
                        <span
                          key={seatId}
                          className="rounded-[8px] border border-[#C85A32]/25 bg-[#FAF8F5] px-2 py-0.5 font-mono text-xs font-semibold text-[#C85A32]"
                        >
                          {seatId}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-dashed border-[#D6CFC3] pt-4 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-[#6E685F]">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="font-display text-xl font-bold text-[#1F1D1A]">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking)}
                      className="rounded-[8px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-4 py-2 text-sm font-semibold text-[#8A261B] transition hover:bg-[#B43C2E]/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#6E685F]">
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
