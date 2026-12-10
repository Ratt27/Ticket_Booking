import type {
  BookingItem,
  EventFormPayload,
  EventItem,
  EventSearchFilters,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Something went wrong', response.status);
  }
  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(token: string) {
    return request<{ user: User }>('/auth/me', { method: 'GET' }, token);
  },
};

export const eventsApi = {
  list(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${query}`, { method: 'GET' }, token);
  },

  search(token: string, filters: EventSearchFilters) {
    const params = new URLSearchParams();
    if (filters.q?.trim()) params.set('q', filters.q.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.minPrice?.trim()) params.set('minPrice', filters.minPrice.trim());
    if (filters.maxPrice?.trim()) params.set('maxPrice', filters.maxPrice.trim());
    if (filters.includePast) params.set('includePast', 'true');

    const qs = params.toString();
    return request<{ events: EventItem[] }>(
      `/events/search${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token
    );
  },

  create(token: string, payload: EventFormPayload) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  update(token: string, id: string, payload: Partial<EventFormPayload>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  remove(token: string, id: string) {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: string, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  book(token: string, id: string, tickets: number, seatIds?: string[]) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/events/${id}/book`,
      { method: 'POST', body: JSON.stringify({ tickets, seatIds }) },
      token
    );
  },
};

export const bookingsApi = {
  myBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', { method: 'GET' }, token);
  },

  cancel(token: string, id: string) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${id}/cancel`,
      { method: 'POST' },
      token
    );
  },
};
