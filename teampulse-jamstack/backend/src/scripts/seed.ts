import { connectDb, disconnectDb } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { seedDatabase } from './seedData.js';

async function main() {
  const env = getEnv();
  if (env.NODE_ENV === 'production') throw new Error('Refusing to seed demo data when NODE_ENV=production');
  await connectDb(env.MONGODB_URI);
  const result = await seedDatabase();
  console.log('Seeded demo data', result);
  await disconnectDb();
}

main().catch((err: unknown) => {
  console.error((err as Error).message);
  process.exit(1);
});
