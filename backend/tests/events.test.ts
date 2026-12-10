import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import type { Express } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { initDatabase } from '../src/db/database';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let dbPath: string;
  let db: Database.Database;
  let app: Express;
  let adminToken: string;
  let userToken: string;

  async function createAccountAndLogin(role: 'admin' | 'user', email: string): Promise<string> {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), `${role} User`, email, passwordHash, role, new Date().toISOString());

    const res = await request(app).post('/api/auth/login').send({ email, password });
    return res.body.token as string;
  }

  beforeAll(() => {
    dbPath = path.join(os.tmpdir(), `event-booking-events-test-${Date.now()}.sqlite`);
    db = initDatabase(dbPath);
    app = createApp(db);
  });

  beforeEach(async () => {
    db.exec('DELETE FROM bookings; DELETE FROM events; DELETE FROM users;');
    adminToken = await createAccountAndLogin('admin', 'admin@example.com');
    userToken = await createAccountAndLogin('user', 'user@example.com');
  });

  afterAll(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'User Attempt',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureIso(5),
          price: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event', async () => {
      const payload = {
        eventCode: 'CON-2026-01',
        name: 'Symphony Under the Stars',
        venue: 'Grand Amphitheatre',
        category: 'concert',
        dateTime: futureIso(10),
        price: 75.5,
        seatsAvailable: 250,
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject(payload);
      expect(res.body.event.id).toEqual(expect.any(String));
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      const eventDate = futureIso(10);
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-01',
          name: 'Tech Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: eventDate,
          price: 120,
          seatsAvailable: 300,
        });

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'tech-01',
          name: 'Another Summit',
          venue: 'Expo Hall',
          category: 'conference',
          dateTime: eventDate,
          price: 90,
          seatsAvailable: 100,
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects negative price or non-integer seats with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Invalid Event',
          venue: 'Nowhere',
          category: 'theatre',
          dateTime: futureIso(3),
          price: -10,
          seatsAvailable: 5.5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered by dateTime ascending by default', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Show',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastIso(2),
          price: 40,
          seatsAvailable: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-02',
          name: 'Later Event',
          venue: 'Arena B',
          category: 'sports',
          dateTime: futureIso(14),
          price: 60,
          seatsAvailable: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-01',
          name: 'Sooner Event',
          venue: 'Arena A',
          category: 'concert',
          dateTime: futureIso(3),
          price: 45,
          seatsAvailable: 80,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-01',
        'FUT-02',
      ]);

      const allRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);
      expect(allRes.status).toBe(200);
      expect(allRes.body.events).toHaveLength(3);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const sampleEvents = [
        {
          eventCode: 'JAZZ-01',
          name: 'Midnight Jazz Gala',
          venue: 'Blue Note Club',
          category: 'concert',
          dateTime: futureIso(5),
          price: 45,
          seatsAvailable: 120,
        },
        {
          eventCode: 'DEV-01',
          name: 'Cloud Native Conf',
          venue: 'Moscone Center',
          category: 'conference',
          dateTime: futureIso(20),
          price: 250,
          seatsAvailable: 500,
        },
        {
          eventCode: 'FOOT-01',
          name: 'Champions Derby',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(12),
          price: 95,
          seatsAvailable: 1000,
        },
        {
          eventCode: 'HAM-01',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(30),
          price: 70,
          seatsAvailable: 200,
        },
      ];

      for (const evt of sampleEvents) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters events by name, venue, category, price range, and date range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('JAZZ-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('FOOT-01');

      const byCategoryAndPrice = await request(app)
        .get('/api/events/search?category=theatre&minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategoryAndPrice.status).toBe(200);
      expect(byCategoryAndPrice.body.events).toHaveLength(1);
      expect(byCategoryAndPrice.body.events[0].eventCode).toBe('HAM-01');

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(25))}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FOOT-01',
        'DEV-01',
      ]);

      const byQuery = await request(app)
        .get('/api/events/search?q=moscone')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byQuery.status).toBe(200);
      expect(byQuery.body.events[0].eventCode).toBe('DEV-01');

      const invalidPriceRange = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invalidPriceRange.status).toBe(400);

      const invalidDateRange = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(20))}&endDate=${encodeURIComponent(futureIso(5))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(invalidDateRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates event details and prevents eventCode collisions with other events', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'First Event',
          venue: 'Venue A',
          category: 'concert',
          dateTime: futureIso(5),
          price: 50,
          seatsAvailable: 100,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Second Event',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(7),
          price: 80,
          seatsAvailable: 50,
        });

      const firstId = first.body.event.id as string;
      const secondId = second.body.event.id as string;

      // Updating own fields keeping same eventCode works
      const validUpdate = await request(app)
        .put(`/api/events/${firstId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'First Event Updated',
          price: 65,
        });
      expect(validUpdate.status).toBe(200);
      expect(validUpdate.body.event.name).toBe('First Event Updated');
      expect(validUpdate.body.event.price).toBe(65);

      // Updating eventCode to collide with second event is rejected
      const collidingUpdate = await request(app)
        .put(`/api/events/${firstId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-2' });
      expect(collidingUpdate.status).toBe(409);

      // Deleting second event succeeds and removes it
      const deleteRes = await request(app)
        .delete(`/api/events/${secondId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);

      const listAfterDelete = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listAfterDelete.body.events).toHaveLength(1);
      expect(listAfterDelete.body.events[0].id).toBe(firstId);
    });

    it('returns 404 when updating or deleting a non-existent event', async () => {
      const updateMissing = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost' });
      expect(updateMissing.status).toBe(404);

      const deleteMissing = await request(app)
        .delete('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteMissing.status).toBe(404);
    });
  });
});
