/**
 * India-first masters catalog seed (v1).
 *
 * Upserts degrees, specializations, skills, industries, job roles/areas/titles,
 * and the full AISHE Indian HEI list into `master_items`.
 *
 * Usage:
 *   npm run seed:masters
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env';
import { seedMasters } from '../src/seed/seeders/masters.seeder';

async function main(): Promise<void> {
  console.log(`[seed:masters] Connecting (${env.nodeEnv})...`);
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 20_000,
  });

  try {
    const summary = await seedMasters();
    console.log('[seed:masters] Done:', summary);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error('[seed:masters] Failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
