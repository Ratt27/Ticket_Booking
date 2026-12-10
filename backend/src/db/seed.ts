import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import { env } from '../config/env';
import { initDatabase } from './database';

function daysFromNowIso(days: number, hour = 19): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

/**
 * Seeds initial demo accounts (admin & standard user) and sample events
 * if the database currently has no users.
 */
export async function seedDatabase(db: Database.Database): Promise<void> {
  const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number })
    .count;

  if (userCount > 0) {
    return;
  }

  const now = new Date().toISOString();
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('User@123', 10);

  const insertUser = db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  insertUser.run(crypto.randomUUID(), 'EventHub Admin', 'admin@eventhub.com', adminHash, 'admin', now);
  insertUser.run(crypto.randomUUID(), 'Alex Rivera', 'alex@eventhub.com', userHash, 'user', now);

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Neon Horizons Electronic Live',
      venue: 'Skyline Pavilion, Bengaluru',
      category: 'concert',
      dateTime: daysFromNowIso(6, 20),
      price: 65,
      seatsAvailable: 140,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Craftsmanship & AI Engineering Summit',
      venue: 'Grand Tech Convention Center, Pune',
      category: 'conference',
      dateTime: daysFromNowIso(12, 9),
      price: 199,
      seatsAvailable: 280,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Premier T20 Floodlight Clash',
      venue: 'Chinnaswamy Arena, Bengaluru',
      category: 'sports',
      dateTime: daysFromNowIso(18, 19),
      price: 85,
      seatsAvailable: 0,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Menagerie — Stage Revival',
      venue: 'Royal Opera Playhouse, Mumbai',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 18),
      price: 55,
      seatsAvailable: 48,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Acoustic Sunset & Jazz Quartet',
      venue: 'Botanical Amphitheatre, Hyderabad',
      category: 'concert',
      dateTime: daysFromNowIso(31, 18),
      price: 42,
      seatsAvailable: 95,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Cloud Architecture & Distributed Systems Forum',
      venue: 'CyberHub Auditorium, Gurugram',
      category: 'conference',
      dateTime: daysFromNowIso(40, 10),
      price: 149,
      seatsAvailable: 180,
    },
    {
      eventCode: 'PAST-2026-00',
      name: 'Winter Classical Overture (Completed)',
      venue: 'Civic Symphony Hall, Chennai',
      category: 'theatre',
      dateTime: daysFromNowIso(-3, 19),
      price: 50,
      seatsAvailable: 25,
    },
  ];

  const insertEvent = db.prepare(
    `INSERT INTO events (
      id, event_code, name, venue, category, date_time, price, seats_available, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const evt of sampleEvents) {
    insertEvent.run(
      crypto.randomUUID(),
      evt.eventCode,
      evt.name,
      evt.venue,
      evt.category,
      evt.dateTime,
      evt.price,
      evt.seatsAvailable,
      now,
      now
    );
  }
}

if (require.main === module) {
  const db = initDatabase(env.databasePath);
  seedDatabase(db)
    .then(() => {
      console.log('Database seeded successfully.');
      db.close();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      db.close();
      process.exit(1);
    });
}
