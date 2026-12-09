/**
 * Upsert homepage learn cards, about, safety, and help articles into site_content.
 * Usage: npm run seed:content
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env';
import { seedSiteContent } from '../src/seed/seeders/siteContent.seeder';

async function main(): Promise<void> {
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 20_000 });
  try {
    await seedSiteContent();
    console.log('[seed:content] learn-media, about, safety, help upserted');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error('[seed:content] Failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
