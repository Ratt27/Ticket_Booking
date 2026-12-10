import { CheckCircle2, Pencil, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { CategoryBadge } from '../components/CategoryBadge';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../services/api';
import type { EventFormPayload, EventItem } from '../types';
import { formatCurrency, formatEventDate, isEventPast } from '../utils/format';

export function AdminConsolePage() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const loadAllEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.list(token, true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAllEvents();
  }, [loadAllEvents]);

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const handleCreate = async (payload: EventFormPayload) => {
    if (!token) return;
    const res = await eventsApi.create(token, payload);
    showToast(`Created "${res.event.name}" (${res.event.eventCode}).`);
    await loadAllEvents();
  };

  const handleUpdate = async (payload: EventFormPayload) => {
    if (!token || !editingEvent) return;
    const res = await eventsApi.update(token, editingEvent.id, payload);
    setEvents((prev) => prev.map((e) => (e.id === editingEvent.id ? res.event : e)));
    showToast(`Updated "${res.event.name}".`);
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return;
    const res = await eventsApi.addSeats(token, eventId, seats);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast(`Added ${seats} seats to "${res.event.name}".`);
  };

  const handleDelete = async (event: EventItem) => {
    if (!token) return;
    if (!window.confirm(`Delete event "${event.name}" (${event.eventCode})?`)) {
      return;
    }
    try {
      await eventsApi.remove(token, event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      showToast(`Deleted "${event.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A84724]">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            <span>Administrator Operations</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1F1D1A]">
            Event Management
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-[8px] bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>Add Event</span>
        </button>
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

      <div className="overflow-hidden rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] shadow-[0_4px_20px_rgba(31,29,26,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2DDD5] bg-[#EAE4DB] text-xs uppercase tracking-wider text-[#6E685F]">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event &amp; Venue</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD5]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#6E685F]">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#6E685F]">
                    No events found. Click &ldquo;Add Event&rdquo; to create your first event.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const past = isEventPast(evt.dateTime);
                  return (
                    <tr key={evt.id} className="transition hover:bg-[#FAF8F5]/70">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-[#8F3718]">
                        {evt.eventCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F1D1A]">{evt.name}</p>
                        <p className="text-xs text-[#6E685F]">{evt.venue}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <CategoryBadge category={evt.category} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[#6E685F]">
                        <span>{formatEventDate(evt.dateTime)}</span>
                        {past && (
                          <span className="ml-2 rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#6E685F]">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#1F1D1A]">
                        {formatCurrency(evt.price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`font-semibold ${
                            evt.seatsAvailable === 0 ? 'text-[#8A261B]' : 'text-[#1F4A33]'
                          }`}
                        >
                          {evt.seatsAvailable}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddSeatsEvent(evt)}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[#2E6648]/30 bg-[#2E6648]/10 px-2.5 py-1.5 text-xs font-semibold text-[#1F4A33] transition hover:bg-[#2E6648]/20"
                          >
                            <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEvent(evt)}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-semibold text-[#1F1D1A] transition hover:border-[#C85A32]/50 hover:text-[#A84724]"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(evt)}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[#B43C2E]/30 bg-[#B43C2E]/10 px-2.5 py-1.5 text-xs font-semibold text-[#8A261B] transition hover:bg-[#B43C2E]/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {creating && (
        <EventFormModal onClose={() => setCreating(false)} onSubmit={handleCreate} />
      )}
      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdate}
        />
      )}
      {addSeatsEvent && (
        <AddSeatsModal
          event={addSeatsEvent}
          onClose={() => setAddSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </main>
  );
}
