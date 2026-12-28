import 'dotenv/config';
import mongoose from 'mongoose';
import { connectToDatabase } from '../src/config/database.js';

try {
  const connection = await connectToDatabase();

  console.log(`MongoDB connected: ${connection.name}`);
} catch (error) {
  console.error('MongoDB connection failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
