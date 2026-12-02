import { connectDB } from '../config/db';
import { seedInitialData } from '../services/seedService';
import mongoose from 'mongoose';

async function run(): Promise<void> {
  try {
    await connectDB();
    await seedInitialData();
    console.log('Seed script completed successfully.');
  } catch (err) {
    console.error('Seed script failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
