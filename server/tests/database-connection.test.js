import mongoose from 'mongoose';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { connectToDatabase } from '../src/config/database.js';

vi.mock('mongoose', () => ({
  default: {
    connect: vi.fn(),
    connection: {
      name: 'mystore',
      readyState: 1
    }
  }
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

const TEST_URI = 'mongodb://127.0.0.1:27017/mystore-test';

describe('MongoDB connection', () => {
  test('W10D4-AUTO-037: missing URI is rejected', async () => {
    vi.stubEnv('MONGODB_URI', undefined);

    await expect(connectToDatabase()).rejects.toThrow(
      new Error('MONGODB_URI is not configured')
    );

    expect(mongoose.connect).not.toHaveBeenCalled();
  });

  test('W10D4-AUTO-038: rejects when connection URI contains only whitespace', async () => {
    vi.stubEnv('MONGODB_URI', '    ');

    await expect(connectToDatabase()).rejects.toThrow(
      new Error('MONGODB_URI is not configured')
    );

    expect(mongoose.connect).not.toHaveBeenCalled();
  });

  test('W10D4-AUTO-039: calls and awaits mongoose.connect() when valid uri is supplied', async () => {
    vi.stubEnv('MONGODB_URI', TEST_URI);
    const { promise, resolve } = Promise.withResolvers();
    mongoose.connect.mockReturnValueOnce(promise);

    let settled = false;
    const result = connectToDatabase().then(() => {
      settled = true;
    });

    // Give connectToDatabase() a chance to finish early if it isn't awaiting
    await new Promise(r => setImmediate(r));

    expect(mongoose.connect).toHaveBeenCalledExactlyOnceWith(TEST_URI, {
      serverSelectionTimeoutMS: 5000
    });
    expect(settled).toBe(false);

    resolve(mongoose);
    await result;
    expect(settled).toBe(true);
  });

  test('W10D4-AUTO-040: error propagates to caller when MongoDB connection rejects', async () => {
    vi.stubEnv('MONGODB_URI', TEST_URI);
    const connectionError = new Error('Connection refused');

    mongoose.connect.mockRejectedValueOnce(connectionError);

    await expect(connectToDatabase()).rejects.toBe(connectionError);
  });

  test('W10D4-AUTO-041: returns the Mongoose connection object upon successful connection', async () => {
    vi.stubEnv('MONGODB_URI', TEST_URI);

    mongoose.connect.mockResolvedValueOnce(mongoose);

    await expect(connectToDatabase()).resolves.toBe(mongoose.connection);
  });
});
