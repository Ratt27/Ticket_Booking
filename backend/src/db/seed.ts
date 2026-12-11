import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { EventModel, UserModel } from '../models/schemas';
import { connectDatabase, disconnectDatabase } from './database';

function daysFromNowDate(days: number, hour = 19): Date {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
}

/**
 * Seeds initial demo accounts (admin & standard user) and sample events
 * if the MongoDB database currently has no users.
 */
export async function seedDatabase(): Promise<void> {
  const userCount = await UserModel.countDocuments().exec();
  if (userCount > 0) {
    return;
  }

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('User@123', 10);

  await UserModel.insertMany([
    {
      name: 'EventHub Admin',
      email: 'admin@eventhub.com',
      passwordHash: adminHash,
      role: 'admin',
    },
    {
      name: 'Alex Rivera',
      email: 'alex@eventhub.com',
      passwordHash: userHash,
      role: 'user',
    },
  ]);

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Neon Horizons Electronic Live',
      venue: 'Skyline Pavilion, Bengaluru',
      category: 'concert',
      dateTime: daysFromNowDate(6, 20),
      price: 65,
      seatsAvailable: 140,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Craftsmanship & AI Engineering Summit',
      venue: 'Grand Tech Convention Center, Pune',
      category: 'conference',
      dateTime: daysFromNowDate(12, 9),
      price: 199,
      seatsAvailable: 280,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Premier T20 Floodlight Clash',
      venue: 'Chinnaswamy Arena, Bengaluru',
      category: 'sports',
      dateTime: daysFromNowDate(18, 19),
      price: 85,
      seatsAvailable: 0,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Menagerie — Stage Revival',
      venue: 'Royal Opera Playhouse, Mumbai',
      category: 'theatre',
      dateTime: daysFromNowDate(24, 18),
      price: 55,
      seatsAvailable: 48,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Acoustic Sunset & Jazz Quartet',
      venue: 'Botanical Amphitheatre, Hyderabad',
      category: 'concert',
      dateTime: daysFromNowDate(31, 18),
      price: 42,
      seatsAvailable: 95,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Cloud Architecture & Distributed Systems Forum',
      venue: 'CyberHub Auditorium, Gurugram',
      category: 'conference',
      dateTime: daysFromNowDate(40, 10),
      price: 149,
      seatsAvailable: 180,
    },
    {
      eventCode: 'PAST-2026-00',
      name: 'Winter Classical Overture (Completed)',
      venue: 'Civic Symphony Hall, Chennai',
      category: 'theatre',
      dateTime: daysFromNowDate(-3, 19),
      price: 50,
      seatsAvailable: 25,
    },
  ];

  await EventModel.insertMany(
    sampleEvents.map((evt) => ({
      ...evt,
      eventCodeLower: evt.eventCode.toLowerCase(),
    }))
  );
}

if (require.main === module) {
  connectDatabase(env.mongoUri)
    .then(async () => {
      await seedDatabase();
      console.log('MongoDB database seeded successfully.');
      await disconnectDatabase();
    })
    .catch(async (err) => {
      console.error('Failed to seed MongoDB database:', err);
      await disconnectDatabase();
      process.exit(1);
    });
}
