import { SiteContent } from '../models/SiteContent';

export async function getSiteContent(key: string): Promise<unknown | null> {
  const doc = await SiteContent.findOne({ key }).lean();
  if (!doc) return null;
  return doc.body ?? null;
}

export async function upsertSiteContent(key: string, body: unknown): Promise<void> {
  await SiteContent.updateOne({ key }, { $set: { key, body } }, { upsert: true });
}
