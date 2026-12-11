import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { AuthProvider } from '../context/AuthContext';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { AuthPage } from '../pages/AuthPage';
import type { EventItem } from '../types';

function futureIso(days = 5): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(days = 2): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

const sampleUpcomingEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-01',
  name: 'Neon Symphony',
  venue: 'Grand Hall',
  category: 'concert',
  dateTime: futureIso(5),
  price: 50,
  seatsAvailable: 20,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('EventHub Frontend Components', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('EventCard', () => {
    it('enables Book button for upcoming event with seats and calls onBook', async () => {
      const user = userEvent.setup();
      const onBook = vi.fn();

      render(
        <EventCard event={sampleUpcomingEvent} isAdmin={false} onBook={onBook} />
      );

      const bookBtn = screen.getByRole('button', { name: /book/i });
      expect(bookBtn).toBeEnabled();
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

      await user.click(bookBtn);
      expect(onBook).toHaveBeenCalledWith(sampleUpcomingEvent);
    });

    it('disables Book button when event is sold out', () => {
      render(
        <EventCard
          event={{ ...sampleUpcomingEvent, seatsAvailable: 0 }}
          isAdmin={false}
          onBook={vi.fn()}
        />
      );

      const bookBtn = screen.getByRole('button', { name: /sold out/i });
      expect(bookBtn).toBeDisabled();
    });

    it('disables Book button when event has already started', () => {
      render(
        <EventCard
          event={{ ...sampleUpcomingEvent, dateTime: pastIso(1) }}
          isAdmin={false}
          onBook={vi.fn()}
        />
      );

      const bookBtn = screen.getByRole('button', { name: /started/i });
      expect(bookBtn).toBeDisabled();
    });

    it('shows admin controls when isAdmin is true', () => {
      render(
        <EventCard
          event={sampleUpcomingEvent}
          isAdmin={true}
          onBook={vi.fn()}
          onAddSeats={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: /seats/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
    });
  });

  describe('BookingModal', () => {
    it('toggles seats on the map, syncs available count & total price, and submits selected seatIds', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn().mockResolvedValue(undefined);
      const onClose = vi.fn();

      render(
        <BookingModal
          event={{ ...sampleUpcomingEvent, seatsAvailable: 48 }}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      );

      expect(screen.getByText(/stage \/ performance area/i)).toBeInTheDocument();
      const confirmBtn = screen.getByRole('button', { name: /confirm booking/i });
      expect(confirmBtn).toBeDisabled();
      expect(screen.getByTestId('seats-available-count')).toHaveTextContent('48');
      expect(screen.getByText('$0.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /seat c4/i }));
      await user.click(screen.getByRole('button', { name: /seat c5/i }));

      expect(screen.getByText('C4, C5')).toBeInTheDocument();
      expect(screen.getByTestId('seats-available-count')).toHaveTextContent('46');
      expect(screen.getByText('$100.00')).toBeInTheDocument();
      expect(confirmBtn).toBeEnabled();

      // Deselect C4 then reselect it
      await user.click(screen.getByRole('button', { name: /seat c4/i }));
      expect(screen.getByTestId('seats-available-count')).toHaveTextContent('47');
      expect(screen.getAllByText('$50.00')).toHaveLength(2);

      await user.click(screen.getByRole('button', { name: /seat c4/i }));
      await user.click(confirmBtn);
      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith('evt-1', 2, ['C4', 'C5']);
      });
    });

    it('disables already reserved seats so they cannot be selected', () => {
      render(
        <BookingModal
          event={{ ...sampleUpcomingEvent, seatsAvailable: 47, reservedSeats: ['A1'] }}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: /seat a1 \(reserved\)/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /seat a2 \(available\)/i })).toBeEnabled();
    });
  });

  describe('AuthPage', () => {
    it('allows switching to registration mode and submitting credentials', async () => {
      const user = userEvent.setup();
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            token: 'jwt-token',
            user: {
              id: 'u1',
              name: 'Jane Doe',
              email: 'jane@example.com',
              role: 'user',
              createdAt: new Date().toISOString(),
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      );

      render(
        <MemoryRouter>
          <AuthProvider>
            <AuthPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /create account/i }));
      await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
      await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
      await user.type(screen.getByLabelText(/password/i), 'Password123!');

      const submitButtons = screen.getAllByRole('button', { name: /create account/i });
      await user.click(submitButtons[submitButtons.length - 1]);

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledWith(
          '/api/auth/register',
          expect.objectContaining({ method: 'POST' })
        );
      });
    });

    it('fills demo credentials into the form without auto-submitting login', async () => {
      const user = userEvent.setup();
      const fetchMock = vi.spyOn(globalThis, 'fetch');

      render(
        <MemoryRouter>
          <AuthProvider>
            <AuthPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /demo user/i }));

      expect(screen.getByLabelText(/email address/i)).toHaveValue('alex@eventhub.com');
      expect(screen.getByLabelText(/password/i)).toHaveValue('User@123');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('routes dynamic user logins to the user dashboard and admin logins to the admin console', async () => {
      const user = userEvent.setup();
      vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                token: 'user-jwt',
                user: {
                  id: 'u-dynamic',
                  name: 'Custom Member',
                  email: 'member@example.com',
                  role: 'user',
                  createdAt: new Date().toISOString(),
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
        if (url.endsWith('/auth/me')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                user: {
                  id: 'u-dynamic',
                  name: 'Custom Member',
                  email: 'member@example.com',
                  role: 'user',
                  createdAt: new Date().toISOString(),
                },
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ events: [] }), { status: 200 }));
      });

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.type(screen.getByLabelText(/email address/i), 'member@example.com');
      await user.type(screen.getByLabelText(/password/i), 'MemberPass1!');
      await user.click(screen.getByRole('button', { name: /sign in to eventhub/i }));

      await waitFor(() => {
        expect(screen.getByText(/upcoming live experiences/i)).toBeInTheDocument();
      });
      expect(screen.queryByText(/administrator operations/i)).not.toBeInTheDocument();
    });

    it('routes admin logins directly to the admin console', async () => {
      const user = userEvent.setup();
      vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                token: 'admin-jwt',
                user: {
                  id: 'u-admin',
                  name: 'Admin Person',
                  email: 'boss@example.com',
                  role: 'admin',
                  createdAt: new Date().toISOString(),
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
        if (url.endsWith('/auth/me')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                user: {
                  id: 'u-admin',
                  name: 'Admin Person',
                  email: 'boss@example.com',
                  role: 'admin',
                  createdAt: new Date().toISOString(),
                },
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ events: [] }), { status: 200 }));
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.type(screen.getByLabelText(/email address/i), 'boss@example.com');
      await user.type(screen.getByLabelText(/password/i), 'AdminPass1!');
      await user.click(screen.getByRole('button', { name: /sign in to eventhub/i }));

      await waitFor(() => {
        expect(screen.getByText(/administrator operations/i)).toBeInTheDocument();
      });
    });
  });

  describe('MyBookingsPage', () => {
    it('shows Cancel button only on confirmed upcoming bookings and handles cancellation', async () => {
      const user = userEvent.setup();
      localStorage.setItem('eventhub_token', 'fake-token');
      localStorage.setItem(
        'eventhub_user',
        JSON.stringify({
          id: 'u1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'user',
          createdAt: new Date().toISOString(),
        })
      );

      vi.spyOn(window, 'confirm').mockReturnValue(true);

      const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                user: {
                  id: 'u1',
                  name: 'Alice',
                  email: 'alice@example.com',
                  role: 'user',
                  createdAt: new Date().toISOString(),
                },
              }),
              { status: 200 }
            )
          );
        }
        if (url.endsWith('/bookings/me')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                bookings: [
                  {
                    id: 'b1',
                    userId: 'u1',
                    eventId: 'evt-1',
                    tickets: 2,
                    totalPrice: 100,
                    bookedAt: new Date().toISOString(),
                    status: 'confirmed',
                    event: {
                      id: 'evt-1',
                      eventCode: 'CON-01',
                      name: 'Upcoming Concert',
                      venue: 'Main Hall',
                      category: 'concert',
                      dateTime: futureIso(4),
                      price: 50,
                    },
                  },
                  {
                    id: 'b2',
                    userId: 'u1',
                    eventId: 'evt-2',
                    tickets: 1,
                    totalPrice: 40,
                    bookedAt: new Date().toISOString(),
                    status: 'cancelled',
                    event: {
                      id: 'evt-2',
                      eventCode: 'THT-01',
                      name: 'Cancelled Play',
                      venue: 'Old Theatre',
                      category: 'theatre',
                      dateTime: futureIso(8),
                      price: 40,
                    },
                  },
                ],
              }),
              { status: 200 }
            )
          );
        }
        if (url.endsWith('/bookings/b1/cancel')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                booking: { id: 'b1', status: 'cancelled' },
                event: { id: 'evt-1', seatsAvailable: 22 },
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      });

      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookingsPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
        expect(screen.getByText('Cancelled Play')).toBeInTheDocument();
      });

      const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
      expect(cancelButtons).toHaveLength(1);

      await user.click(cancelButtons[0]);

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledWith(
          '/api/bookings/b1/cancel',
          expect.objectContaining({ method: 'POST' })
        );
      });
    });
  });
});
