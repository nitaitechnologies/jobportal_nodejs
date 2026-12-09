export type CandidatePlanVariant = {
  id: string;
  label: string;
  months: number;
  credits: number;
  price: number;
  pricePerMonth?: number;
  listPrice?: number;
  badge?: string;
  recommended?: boolean;
};

export type CandidatePlan = {
  id: string;
  kind: 'basics' | 'boost' | 'credits';
  slug: string;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  icon: string;
  variants: CandidatePlanVariant[];
  promoCode?: string;
  promoLabel?: string;
  promoPercent?: number;
  sortOrder: number;
  status: 'active' | 'draft' | 'archived';
  createdAt: string;
  updatedAt: string;
};

const APP_NAME = process.env.APP_NAME?.trim() || 'JobEver';

export function defaultCandidatePlans(now = new Date().toISOString()): CandidatePlan[] {
  return [
    {
      id: 'plan-basics',
      kind: 'basics',
      slug: 'basics',
      name: `${APP_NAME} Basics`,
      tagline: 'Essential tools to apply faster',
      description: 'Profile boost tips, job alerts, and priority apply shortcuts.',
      features: [
        'Daily job alerts for your role',
        'Profile visibility tips',
        'Saved search reminders',
        'Email support',
      ],
      icon: 'shield',
      variants: [
        {
          id: 'basics-1m',
          label: '1 month',
          months: 1,
          credits: 0,
          price: 299,
          pricePerMonth: 299,
          listPrice: 399,
        },
        {
          id: 'basics-3m',
          label: '3 months',
          months: 3,
          credits: 0,
          price: 699,
          pricePerMonth: 233,
          listPrice: 897,
          badge: 'Best Value',
          recommended: true,
        },
        {
          id: 'basics-6m',
          label: '6 months',
          months: 6,
          credits: 0,
          price: 1199,
          pricePerMonth: 200,
          listPrice: 1794,
        },
      ],
      promoCode: 'BASICS15',
      promoLabel: '15% off with BASICS15',
      promoPercent: 15,
      sortOrder: 10,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'plan-boost',
      kind: 'boost',
      slug: 'boost',
      name: `${APP_NAME} Boost`,
      tagline: 'Stand out to recruiters',
      description: 'Highlighted profile, featured applicant badge, and faster callbacks.',
      features: [
        'Featured applicant badge',
        'Profile push to matching recruiters',
        'AI resume checker credits',
        'Priority support',
      ],
      icon: 'zap',
      variants: [
        {
          id: 'boost-1m',
          label: '1 month',
          months: 1,
          credits: 0,
          price: 638,
          pricePerMonth: 638,
          listPrice: 850,
        },
        {
          id: 'boost-3m',
          label: '3 months',
          months: 3,
          credits: 0,
          price: 1500,
          pricePerMonth: 500,
          listPrice: 1911,
          badge: 'Best Value',
          recommended: true,
        },
        {
          id: 'boost-6m',
          label: '6 months',
          months: 6,
          credits: 0,
          price: 2700,
          pricePerMonth: 450,
          listPrice: 3822,
        },
      ],
      promoCode: 'PROSALE',
      promoLabel: '25% off with PROSALE',
      promoPercent: 25,
      sortOrder: 20,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'plan-credits',
      kind: 'credits',
      slug: 'credits',
      name: `${APP_NAME} Credit`,
      tagline: 'Buy coins and boost your profile',
      description:
        '1,000 coins boost your profile for 1 day. Coins stay in your wallet until you use them.',
      features: [
        '1,000 coins = 1 day of Boost',
        'Use coins any time',
        'Coins stay in your wallet',
        'Same boost as a paid plan',
      ],
      icon: 'coins',
      variants: [
        {
          id: 'credits-1000',
          label: '1,000 coins',
          months: 0,
          credits: 1000,
          price: 99,
          listPrice: 149,
        },
        {
          id: 'credits-3000',
          label: '3,000 coins',
          months: 0,
          credits: 3000,
          price: 249,
          listPrice: 399,
          badge: 'Popular',
          recommended: true,
        },
        {
          id: 'credits-5000',
          label: '5,000 coins',
          months: 0,
          credits: 5000,
          price: 399,
          listPrice: 599,
        },
      ],
      promoCode: 'CREDIT10',
      promoLabel: '10% off with CREDIT10',
      promoPercent: 10,
      sortOrder: 30,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
