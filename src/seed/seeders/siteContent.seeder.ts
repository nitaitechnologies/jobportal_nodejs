import { ABOUT_CONTENT } from '../data/aboutContent';
import { HELP_ARTICLES, HELP_CATEGORIES } from '../data/helpCatalog';
import { SAFETY_PAGE } from '../data/safetyContent';
import { upsertSiteContent } from '../../services/siteContent.service';

const LEARN_URL = 'https://www.youtube.com/shorts/Io0lZGAHWqA';
const LEARN_THUMB = 'https://i.ytimg.com/vi/Io0lZGAHWqA/hqdefault.jpg';

const LEARN_CARDS = [
  ['Job hai par profile kaise banayein?', 'Step-by-step profile tips', '#0b6e6a', 10],
  ['Fake recruiters / job scam se kaise bachein?', 'Stay safe while applying', '#f4a8b8', 20],
  ['Interview me kya bolna chahiye?', 'Common questions & answers', '#7eb8e8', 30],
  ['Salary negotiate kaise karein?', 'Know your worth', '#f6c453', 40],
  ['First job ke liye resume tips', 'Fresher-friendly CV ideas', '#8b5cf6', 50],
  ['Work from home jobs — sahi kaise choose karein?', 'Remote role checklist', '#3d4cc4', 60],
].map(([title, subtitle, backgroundColor, sortOrder], index) => ({
  id: `learn-seed-${index + 1}`,
  title,
  subtitle,
  url: LEARN_URL,
  platform: 'youtube',
  backgroundColor,
  imageUrl: LEARN_THUMB,
  sortOrder,
  status: 'active',
}));

export async function seedSiteContent(): Promise<void> {
  await upsertSiteContent('learn-media', { cards: LEARN_CARDS });
  await upsertSiteContent('about', ABOUT_CONTENT);
  await upsertSiteContent('safety', SAFETY_PAGE);
  await upsertSiteContent('help', {
    categories: HELP_CATEGORIES,
    articles: HELP_ARTICLES,
  });
}
