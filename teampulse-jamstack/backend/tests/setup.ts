import mongoose from 'mongoose';
import '../src/config/db.js'; // apply production mongoose settings (sanitizeFilter, strictQuery)
import { afterAll, beforeAll, beforeEach } from 'vitest';

process.env['NODE_ENV'] = 'test';
process.env['PORT'] = '0';
process.env['CLIENT_ORIGIN'] = 'http://localhost:5173';
process.env['JWT_ACCESS_SECRET'] = 'test-access-secret-0123456789-abcdefghijklmnop';
process.env['JWT_REFRESH_SECRET'] = 'test-refresh-secret-9876543210-ponmlkjihgfedcba';
process.env['ACCESS_TOKEN_EXPIRES_IN'] = '15m';
process.env['REFRESH_TOKEN_EXPIRES_IN'] = '7d';
process.env['MONGODB_URI'] = process.env['TEST_MONGO_URI'] ?? '';

beforeAll(async () => {
  await mongoose.connect(process.env['MONGODB_URI'] as string);
  // Make sure unique/partial indexes exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
