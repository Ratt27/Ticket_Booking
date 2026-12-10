import { CalendarDays, CheckCircle2, Plus, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../services/api';
import type { EventFormPayload, EventItem, EventSearchFilters } from '../types';

const EMPTY_FILTERS: EventSearchFilters = {
  q: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  includePast: false,
};

function hasActiveSearch(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.q?.trim() ||
      filters.venue?.trim() ||
      filters.category?.trim() ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice?.trim() ||
      filters.maxPrice?.trim()
  );
}

export function EventsDashboard() {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const fetchEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = hasActiveSearch(filters)
        ? await eventsApi.search(token, filters)
        : await eventsApi.list(token, Boolean(filters.includePast));
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchEvents();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchEvents]);

  const handleBookConfirm = async (eventId: string, tickets: number, seatIds: string[]) => {
    if (!token) return;
    const res = await eventsApi.book(token, eventId, tickets, seatIds);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast(
      `Confirmed ${tickets} seat${tickets > 1 ? 's' : ''} (${seatIds.join(', ')}) for ${res.event.name}!`
    );
  };

  const handleCreateEvent = async (payload: EventFormPayload) => {
    if (!token) return;
    const res = await eventsApi.create(token, payload);
    showToast(`Created event "${res.event.name}" (${res.event.eventCode}).`);
    await fetchEvents();
  };

  const handleUpdateEvent = async (payload: EventFormPayload) => {
    if (!token || !editingEvent) return;
    const res = await eventsApi.update(token, editingEvent.id, payload);
    setEvents((prev) => prev.map((e) => (e.id === editingEvent.id ? res.event : e)));
    showToast(`Updated event "${res.event.name}".`);
  };

  const handleAddSeatsConfirm = async (eventId: string, seats: number) => {
    if (!token) return;
    const res = await eventsApi.addSeats(token, eventId, seats);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast(`Added ${seats} seats to "${res.event.name}".`);
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) {
      return;
    }
    try {
      await eventsApi.remove(token, event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      showToast(`Deleted event "${event.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-[12px] border border-[#E2DDD5] bg-gradient-to-br from-[#F2EFE9] via-[#FAF8F5] to-[#EFE8DE] p-6 shadow-[0_4px_20px_rgba(31,29,26,0.06)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C85A32]/30 bg-[#C85A32]/10 px-3 py-1 text-xs font-semibold text-[#8F3718]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Curated Season Programme</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#1F1D1A] sm:text-4xl">
              Upcoming Live Experiences
            </h1>
            <p className="mt-2 text-sm text-[#6E685F] sm:text-base">
              Browse concerts, engineering summits, championship fixtures, and stage revivals.
              Instant seat confirmation with transparent box-office pricing.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreatingEvent(true)}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              <span>Create Event</span>
            </button>
          )}
        </div>
      </section>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[12px] border border-[#2E6648]/30 bg-[#2E6648]/10 px-4 py-3 text-sm font-medium text-[#1F4A33]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E6648]" strokeWidth={1.75} />
          <span>{toast}</span>
        </div>
      )}

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(EMPTY_FILTERS)}
      />

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-4 py-3 text-sm font-medium text-[#8A261B]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D6CFC3] bg-[#F2EFE9]/70 px-6 py-16 text-center">
          <CalendarDays className="mb-3 h-10 w-10 text-[#6E685F]" strokeWidth={1.75} />
          <h2 className="font-display text-lg font-bold text-[#1F1D1A]">
            No events match your criteria
          </h2>
          <p className="mt-1 text-sm text-[#6E685F]">
            Try clearing your search filters or check back soon for newly announced events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => (
            <EventCard
              key={evt.id}
              event={evt}
              isAdmin={Boolean(isAdmin)}
              onBook={setBookingEvent}
              onAddSeats={isAdmin ? setAddSeatsEvent : undefined}
              onEdit={isAdmin ? setEditingEvent : undefined}
              onDelete={isAdmin ? handleDeleteEvent : undefined}
            />
          ))}
        </div>
      )}

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}

      {creatingEvent && (
        <EventFormModal
          onClose={() => setCreatingEvent(false)}
          onSubmit={handleCreateEvent}
        />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdateEvent}
        />
      )}

      {addSeatsEvent && (
        <AddSeatsModal
          event={addSeatsEvent}
          onClose={() => setAddSeatsEvent(null)}
          onConfirm={handleAddSeatsConfirm}
        />
      )}
    </main>
  );
}
