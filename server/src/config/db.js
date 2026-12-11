import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connects to MongoDB using the configured MONGODB_URI.
 * Fails fast if the connection cannot be established.
 */
export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured in server/.env.');
  }

  const conn = await mongoose.connect(env.mongodbUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
