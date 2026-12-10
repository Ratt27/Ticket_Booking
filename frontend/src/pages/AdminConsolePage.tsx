import { CheckCircle2, Pencil, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AddSeatsModal } from '../components/AddSeatsModal';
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
          <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Administrator Operations</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Event Management</h1>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          <span>Add Event</span>
        </button>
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

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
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
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No events found. Click &ldquo;Add Event&rdquo; to create your first event.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const past = isEventPast(evt.dateTime);
                  return (
                    <tr key={evt.id} className="transition hover:bg-slate-800/35">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-indigo-300">
                        {evt.eventCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-white">{evt.name}</p>
                        <p className="text-xs text-slate-400">{evt.venue}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 capitalize text-slate-300">
                        {evt.category}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-300">
                        <span>{formatEventDate(evt.dateTime)}</span>
                        {past && (
                          <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-white">
                        {formatCurrency(evt.price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`font-semibold ${
                            evt.seatsAvailable === 0 ? 'text-rose-400' : 'text-emerald-400'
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
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEvent(evt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(evt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
