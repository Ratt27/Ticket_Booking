import mongoose from 'mongoose';
import { BookingModel, EventModel, UserModel } from '../models/schemas';

/**
 * Connects Mongoose to MongoDB and ensures schema indexes are synchronized.
 */
export async function connectDatabase(mongoUri: string): Promise<typeof mongoose> {
  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  await mongoose.connect(mongoUri);
  await Promise.all([UserModel.init(), EventModel.init(), BookingModel.init()]);
  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
