import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/db/database';
import { BookingModel, EventModel, UserModel } from '../src/models/schemas';
import * as emailUtils from '../src/utils/email';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seats API', () => {
  let mongod: MongoMemoryServer;
  let app: Express;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;

  async function createAccountAndLogin(role: 'admin' | 'user', email: string): Promise<string> {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);
    await UserModel.create({
      name: `${role} User`,
      email,
      passwordHash,
      role,
    });

    const res = await request(app).post('/api/auth/login').send({ email, password });
    return res.body.token as string;
  }

  async function createSampleEvent(overrides?: Partial<{
    eventCode: string;
    name: string;
    dateTime: string;
    price: number;
    seatsAvailable: number;
  }>) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: overrides?.eventCode ?? 'BOOK-01',
        name: overrides?.name ?? 'Rock Night Live',
        venue: 'City Arena',
        category: 'concert',
        dateTime: overrides?.dateTime ?? futureIso(7),
        price: overrides?.price ?? 49.5,
        seatsAvailable: overrides?.seatsAvailable ?? 10,
      });
    return res.body.event as { id: string; seatsAvailable: number; price: number };
  }

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
    app = createApp();
  });

  beforeEach(async () => {
    await Promise.all([
      BookingModel.deleteMany({}),
      EventModel.deleteMany({}),
      UserModel.deleteMany({}),
    ]);
    adminToken = await createAccountAndLogin('admin', 'admin@example.com');
    aliceToken = await createAccountAndLogin('user', 'alice@example.com');
    bobToken = await createAccountAndLogin('user', 'bob@example.com');
  });

  afterAll(async () => {
    await disconnectDatabase();
    await mongod.stop();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', async () => {
      const event = await createSampleEvent({ price: 49.5, seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 148.5,
        status: 'confirmed',
      });
      expect(bookRes.body.booking.bookedAt).toEqual(expect.any(String));
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Admin raises ticket price later; existing booking totalPrice must remain unchanged
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 99 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(148.5);
    });

    it('rejects invalid ticket counts (0, negative, decimal) without altering seatsAvailable', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const eventAfter = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventAfter.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seats available without changing seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats/i);

      const eventAfter = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventAfter.body.event.seatsAvailable).toBe(4);
    });

    it('rejects booking for an event that has already started or passed', async () => {
      const pastEvent = await createSampleEvent({
        eventCode: 'OLD-01',
        dateTime: pastIso(1),
        seatsAvailable: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin users', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const userAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 });
      expect(userAttempt.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.event.seatsAvailable).toBe(60);
    });

    it('rejects non-positive or non-integer seat additions', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(1);
      expect(aliceBookings.body.bookings[0].tickets).toBe(2);
      expect(aliceBookings.body.bookings[0].event.eventCode).toBe('BOOK-01');
    });

    it('cancels a booking, restores seats, and rejects cancelling twice', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.event.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      const eventAfter = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventAfter.body.event.seatsAvailable).toBe(10);
    });

    it('forbids another user (even admin) from cancelling someone else booking', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      const bobAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminAttempt.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const event = await createSampleEvent({
        eventCode: 'SOON-01',
        dateTime: futureIso(1),
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      // Move event date into the past directly to simulate time passing after booking
      await EventModel.findByIdAndUpdate(event.id, { dateTime: new Date(pastIso(1)) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/already started|past/i);
    });

    it('returns 404 when booking, adding seats, or cancelling non-existent resources', async () => {
      const bookMissing = await request(app)
        .post('/api/events/missing-id/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect(bookMissing.status).toBe(404);

      const addSeatsMissing = await request(app)
        .post('/api/events/missing-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(addSeatsMissing.status).toBe(404);

      const cancelMissing = await request(app)
        .post('/api/bookings/missing-id/cancel')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelMissing.status).toBe(404);
    });
  });

  describe('Seat-level reservation persistence (seatIds)', () => {
    it('persists selected seatIds as reserved on the event and releases them on cancel', async () => {
      const event = await createSampleEvent({ seatsAvailable: 20, price: 42 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2, seatIds: ['C4', 'C5'] });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.seatIds).toEqual(['C4', 'C5']);
      expect(bookRes.body.event.reservedSeats).toEqual(['C4', 'C5']);
      expect(bookRes.body.event.seatsAvailable).toBe(18);

      // Another user cannot book an already-reserved seat
      const conflictRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1, seatIds: ['C4'] });
      expect(conflictRes.status).toBe(409);
      expect(conflictRes.body.error).toMatch(/already reserved/i);

      // Cancelling releases C4 and C5 back to available
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.event.reservedSeats).toEqual([]);
      expect(cancelRes.body.event.seatsAvailable).toBe(20);

      // Bob can now book C4
      const rebookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1, seatIds: ['C4'] });
      expect(rebookRes.status).toBe(201);
    });

    it('rejects mismatched seatIds count vs tickets with 400 Bad Request', async () => {
      const event = await createSampleEvent({ seatsAvailable: 20 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2, seatIds: ['A1'] });

      expect(res.status).toBe(400);
    });

    it('triggers booking confirmation email on success and still succeeds if email throws', async () => {
      const event = await createSampleEvent({ seatsAvailable: 20, price: 42 });
      const emailSpy = vi
        .spyOn(emailUtils, 'sendBookingConfirmationEmail')
        .mockResolvedValueOnce(undefined);

      const okRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2, seatIds: ['B1', 'B2'] });

      expect(okRes.status).toBe(201);
      expect(emailSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'alice@example.com',
          bookingId: okRes.body.booking.id,
          eventName: 'Rock Night Live',
          tickets: 2,
          seatIds: ['B1', 'B2'],
          totalPrice: 84,
        })
      );

      // Simulate unexpected failure in email helper — booking must NOT roll back or fail
      const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      emailSpy.mockRejectedValueOnce(new Error('SMTP down'));

      const resilientRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1, seatIds: ['B3'] });

      expect(resilientRes.status).toBe(201);
      expect(resilientRes.body.event.seatsAvailable).toBe(17);
      expect(consoleErrSpy).toHaveBeenCalled();

      emailSpy.mockRestore();
      consoleErrSpy.mockRestore();
    });
  });
});
