import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error(
      'MONGODB_URI is not defined in environment variables. Please configure server/.env with a valid MongoDB Atlas or MongoDB connection string.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.mongoUri, {
    autoIndex: true,
  });

  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
