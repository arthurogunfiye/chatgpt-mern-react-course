import mongoose from 'mongoose';

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (typeof uri !== 'string' || uri.trim() === '')
    throw new Error('MONGODB_URI is not configured');

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });

  return mongoose.connection;
}
