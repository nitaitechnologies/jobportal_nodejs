/**
 * Replace all jobs for employer phone 9810000000 with 100 real, fully filled
 * listings via the employer Jobs API (create + publish). Includes high-demand
 * student roles and campus hiring jobs.
 *
 * Usage: node scripts/seed-employer-9810000000-jobs.mjs
 */
import 'dotenv/config';

const API = process.env.API_BASE_URL || 'http://127.0.0.1:5001/api/v1';
const PHONE = '9810000000';
const OTP = '123456';

const CATEGORIES = {
  frontend: '6ac9df1af439b0451dce7595',
  backend: '6ac9df1bf439b0451dce7596',
  fullstack: '6ac9df1bf439b0451dce7597',
  mobile: '6ac9df1bf439b0451dce7598',
  devops: '6ac9df1bf439b0451dce7599',
  insideSales: '6ac9df1bf439b0451dce759d',
  fieldSales: '6ac9df1bf439b0451dce759e',
  bd: '6ac9df1bf439b0451dce759f',
  seo: '6ac9df1bf439b0451dce75a2',
  digital: '6ac9df1cf439b0451dce75a3',
  content: '6ac9df1cf439b0451dce75a4',
  performance: '6ac9df1cf439b0451dce75a5',
  accounting: '6ac9df1cf439b0451dce75a7',
  finance: '6ac9df1cf439b0451dce75a6',
  recruitment: '6ac9df1cf439b0451dce75ac',
  hrOps: '6ac9df1cf439b0451dce75ad',
  voice: '6ac9df1cf439b0451dce75b0',
  techSupport: '6ac9df1cf439b0451dce75b1',
  customerSuccess: '6ac9df1cf439b0451dce75b2',
  uiux: '6ac9df1cf439b0451dce75b4',
  graphic: '6ac9df1cf439b0451dce75b5',
  teaching: '6ac9df1cf439b0451dce75bc',
  ops: '6ac9df1df439b0451dce75c4',
  retail: '6ac9df1df439b0451dce75ce',
  warehouse: '6ac9df1df439b0451dce75d0',
  hotel: '6ac9df1df439b0451dce75ca',
  talent: '6ac9df1cf439b0451dce75ae',
};

const LOCATIONS = [
  { id: '6ac9df1ef439b0451dce75e2', city: 'Delhi', area: 'Connaught Place' },
  { id: '6ac9df1ef439b0451dce75e3', city: 'Delhi', area: 'Saket' },
  { id: '6ac9df1ef439b0451dce75e4', city: 'Delhi', area: 'Dwarka' },
  { id: '6ac9df1ef439b0451dce75e5', city: 'Delhi', area: 'Rohini' },
  { id: '6ac9df1ef439b0451dce75e7', city: 'Mumbai', area: 'Andheri' },
  { id: '6ac9df1ef439b0451dce75e8', city: 'Mumbai', area: 'Bandra' },
  { id: '6ac9df1ef439b0451dce75e9', city: 'Mumbai', area: 'Powai' },
  { id: '6ac9df1ef439b0451dce75ec', city: 'Bengaluru', area: 'Koramangala' },
  { id: '6ac9df1ef439b0451dce75ed', city: 'Bengaluru', area: 'Whitefield' },
  { id: '6ac9df1ef439b0451dce75ee', city: 'Bengaluru', area: 'Indiranagar' },
  { id: '6ac9df1ef439b0451dce75ef', city: 'Bengaluru', area: 'Electronic City' },
  { id: '6ac9df1ef439b0451dce75f1', city: 'Hyderabad', area: 'Hitech City' },
  { id: '6ac9df1ef439b0451dce75f2', city: 'Hyderabad', area: 'Gachibowli' },
  { id: '6ac9df1ef439b0451dce75f5', city: 'Pune', area: 'Hinjewadi' },
  { id: '6ac9df1ef439b0451dce75f6', city: 'Pune', area: 'Kharadi' },
  { id: '6ac9df1ef439b0451dce75f7', city: 'Pune', area: 'Baner' },
  { id: '6ac9df1ef439b0451dce75fd', city: 'Gurugram', area: 'Cyber City' },
  { id: '6ac9df1ef439b0451dce75fe', city: 'Gurugram', area: 'Sector 29' },
  { id: '6ac9df1ff439b0451dce7601', city: 'Noida', area: 'Sector 62' },
  { id: '6ac9df1ff439b0451dce7602', city: 'Noida', area: 'Sector 18' },
  { id: '6ac9df1ff439b0451dce7605', city: 'Kolkata', area: 'Salt Lake' },
  { id: '6ac9df1ef439b0451dce75f9', city: 'Chennai', area: 'OMR' },
  { id: '6ac9df1ff439b0451dce760b', city: 'Ahmedabad', area: 'SG Highway' },
  { id: '6ac9df1ff439b0451dce760e', city: 'Lucknow', area: 'Gomti Nagar' },
];

const BENEFITS = [
  'PF',
  'ESI',
  'Health Insurance',
  'Paid Leave',
  'Weekly Off',
  'Travel Allowance',
  'Performance Bonus',
  'Food Allowance',
  'Cab Facility',
  'Internet Reimbursement',
];

function deadlineIso(days = 45) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

function pick(arr, i) {
  return arr[i % arr.length];
}

function salaryBand(min, max, period = 'monthly') {
  return { min, max, period };
}

/** High-demand templates students / freshers search most. */
const TEMPLATES = [
  {
    title: 'Telecaller / Inbound Customer Support',
    categoryId: CATEGORIES.voice,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(14000, 22000),
    education: '12th Pass or Graduate',
    skills: ['Communication', 'Hindi', 'English', 'CRM', 'Customer Handling'],
    shift: 'day',
    campus: false,
    openings: 8,
  },
  {
    title: 'Data Entry Operator',
    categoryId: CATEGORIES.ops,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(12000, 18000),
    education: '12th Pass',
    skills: ['MS Excel', 'Typing', 'Accuracy', 'MS Office'],
    shift: 'day',
    campus: false,
    openings: 10,
  },
  {
    title: 'Sales Executive – Field Sales',
    categoryId: CATEGORIES.fieldSales,
    employmentType: 'full-time',
    experience: { min: 0, max: 3 },
    salary: salaryBand(15000, 30000),
    education: 'Graduate',
    skills: ['Field Sales', 'Negotiation', 'Lead Generation', 'Communication'],
    shift: 'day',
    campus: false,
    openings: 6,
  },
  {
    title: 'Business Development Executive',
    categoryId: CATEGORIES.bd,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(18000, 35000),
    education: 'Graduate',
    skills: ['BDE', 'Cold Calling', 'Lead Generation', 'CRM', 'MS Excel'],
    shift: 'day',
    campus: false,
    openings: 4,
  },
  {
    title: 'Back Office Executive',
    categoryId: CATEGORIES.ops,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(13000, 20000),
    education: 'Graduate',
    skills: ['MS Office', 'Documentation', 'Coordination', 'Email Support'],
    shift: 'day',
    campus: false,
    openings: 5,
  },
  {
    title: 'Accountant – Tally & GST',
    categoryId: CATEGORIES.accounting,
    employmentType: 'full-time',
    experience: { min: 0, max: 3 },
    salary: salaryBand(16000, 28000),
    education: 'B.Com / M.Com',
    skills: ['Tally', 'GST', 'Bookkeeping', 'MS Excel', 'Invoicing'],
    shift: 'day',
    campus: false,
    openings: 2,
  },
  {
    title: 'Digital Marketing Executive',
    categoryId: CATEGORIES.digital,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(18000, 32000),
    education: 'Graduate',
    skills: ['SEO', 'Google Ads', 'Meta Ads', 'Analytics', 'Content'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'SEO Executive',
    categoryId: CATEGORIES.seo,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(15000, 28000),
    education: 'Graduate',
    skills: ['On-page SEO', 'Off-page SEO', 'Keyword Research', 'GSC', 'Ahrefs'],
    shift: 'day',
    campus: false,
    openings: 2,
  },
  {
    title: 'Content Writer',
    categoryId: CATEGORIES.content,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(15000, 28000),
    education: 'Graduate',
    skills: ['Content Writing', 'SEO Writing', 'Research', 'English', 'Blogging'],
    shift: 'flexible',
    campus: true,
    openings: 3,
  },
  {
    title: 'Graphic Designer',
    categoryId: CATEGORIES.graphic,
    employmentType: 'full-time',
    experience: { min: 0, max: 3 },
    salary: salaryBand(16000, 30000),
    education: 'Diploma / Graduate',
    skills: ['Photoshop', 'Illustrator', 'Canva', 'Social Media Creatives'],
    shift: 'day',
    campus: false,
    openings: 2,
  },
  {
    title: 'HR Recruiter',
    categoryId: CATEGORIES.recruitment,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(16000, 28000),
    education: 'Graduate / MBA preferred',
    skills: ['Recruitment', 'Screening', 'Naukri', 'LinkedIn', 'Coordination'],
    shift: 'day',
    campus: false,
    openings: 3,
  },
  {
    title: 'Frontend Developer (React)',
    categoryId: CATEGORIES.frontend,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(22000, 45000),
    education: 'B.Tech / BCA / MCA',
    skills: ['React', 'JavaScript', 'HTML', 'CSS', 'TypeScript'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'Backend Developer (Node.js)',
    categoryId: CATEGORIES.backend,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(25000, 50000),
    education: 'B.Tech / MCA',
    skills: ['Node.js', 'Express', 'MongoDB', 'REST APIs', 'JavaScript'],
    shift: 'day',
    campus: true,
    openings: 2,
  },
  {
    title: 'Full Stack Developer Intern',
    categoryId: CATEGORIES.fullstack,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(8000, 15000),
    education: 'Final year / Fresh Graduate',
    skills: ['JavaScript', 'React', 'Node.js', 'Git', 'SQL'],
    shift: 'day',
    campus: true,
    openings: 6,
  },
  {
    title: 'Graduate Trainee – Software',
    categoryId: CATEGORIES.fullstack,
    employmentType: 'full-time',
    experience: { min: 0, max: 0 },
    salary: salaryBand(20000, 30000),
    education: 'B.Tech / BCA 2024–2026 batch',
    skills: ['Programming Basics', 'Problem Solving', 'Communication', 'SQL'],
    shift: 'day',
    campus: true,
    openings: 10,
  },
  {
    title: 'Android Developer (Fresher)',
    categoryId: CATEGORIES.mobile,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(20000, 38000),
    education: 'B.Tech / BCA',
    skills: ['Kotlin', 'Android Studio', 'Java', 'REST APIs'],
    shift: 'day',
    campus: true,
    openings: 2,
  },
  {
    title: 'Flutter Developer Intern',
    categoryId: CATEGORIES.mobile,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(7000, 12000),
    education: 'Final year / Fresh Graduate',
    skills: ['Flutter', 'Dart', 'Firebase', 'Git'],
    shift: 'day',
    campus: true,
    openings: 4,
  },
  {
    title: 'Customer Support Executive – Voice Process',
    categoryId: CATEGORIES.voice,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(14000, 24000),
    education: '12th / Graduate',
    skills: ['Voice Process', 'English', 'Hindi', 'Soft Skills', 'CRM'],
    shift: 'rotating',
    campus: false,
    openings: 12,
  },
  {
    title: 'Technical Support Executive',
    categoryId: CATEGORIES.techSupport,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(16000, 26000),
    education: 'Graduate / Diploma',
    skills: ['Troubleshooting', 'Email Support', 'Chat Support', 'Windows'],
    shift: 'day',
    campus: false,
    openings: 5,
  },
  {
    title: 'Receptionist / Front Desk Executive',
    categoryId: CATEGORIES.ops,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(12000, 18000),
    education: 'Graduate',
    skills: ['Front Desk', 'Communication', 'MS Office', 'Phone Handling'],
    shift: 'day',
    campus: false,
    openings: 2,
  },
  {
    title: 'Retail Sales Associate',
    categoryId: CATEGORIES.retail,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(12000, 20000),
    education: '12th Pass',
    skills: ['Retail Sales', 'Customer Service', 'POS', 'Upselling'],
    shift: 'rotating',
    campus: false,
    openings: 8,
  },
  {
    title: 'Warehouse Executive',
    categoryId: CATEGORIES.warehouse,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(13000, 20000),
    education: '10th / 12th Pass',
    skills: ['Inventory', 'Packing', 'WMS', 'Coordination'],
    shift: 'day',
    campus: false,
    openings: 6,
  },
  {
    title: 'Inside Sales Executive',
    categoryId: CATEGORIES.insideSales,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(15000, 28000),
    education: 'Graduate',
    skills: ['Inside Sales', 'Tele Sales', 'CRM', 'Lead Conversion'],
    shift: 'day',
    campus: false,
    openings: 5,
  },
  {
    title: 'Performance Marketing Intern',
    categoryId: CATEGORIES.performance,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(8000, 14000),
    education: 'Graduate / Final year',
    skills: ['Google Ads', 'Meta Ads', 'Analytics', 'Campaigns'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'UI/UX Design Intern',
    categoryId: CATEGORIES.uiux,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(7000, 12000),
    education: 'Design / Graduate',
    skills: ['Figma', 'Wireframing', 'Prototyping', 'User Research'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'Campus Hire – Management Trainee',
    categoryId: CATEGORIES.bd,
    employmentType: 'full-time',
    experience: { min: 0, max: 0 },
    salary: salaryBand(22000, 32000),
    education: 'MBA / BBA 2024–2026',
    skills: ['Communication', 'MS Excel', 'Presentation', 'Client Handling'],
    shift: 'day',
    campus: true,
    openings: 8,
  },
  {
    title: 'Campus Hire – Sales Trainee',
    categoryId: CATEGORIES.fieldSales,
    employmentType: 'full-time',
    experience: { min: 0, max: 0 },
    salary: salaryBand(16000, 25000),
    education: 'Graduate 2024–2026 batch',
    skills: ['Sales', 'Communication', 'Field Work', 'Target Orientation'],
    shift: 'day',
    campus: true,
    openings: 12,
  },
  {
    title: 'Accounts Intern',
    categoryId: CATEGORIES.accounting,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(6000, 10000),
    education: 'B.Com final year / Fresh Graduate',
    skills: ['Tally Basics', 'MS Excel', 'GST Basics', 'Documentation'],
    shift: 'day',
    campus: true,
    openings: 4,
  },
  {
    title: 'HR Intern – Talent Acquisition',
    categoryId: CATEGORIES.talent,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(7000, 12000),
    education: 'MBA HR / Graduate',
    skills: ['Recruitment', 'Screening Calls', 'Excel', 'Coordination'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'QA Tester (Manual) – Fresher',
    categoryId: CATEGORIES.fullstack,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(16000, 28000),
    education: 'B.Tech / BCA / MCA',
    skills: ['Manual Testing', 'Test Cases', 'Bug Reporting', 'Jira'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'Python Developer – Fresher',
    categoryId: CATEGORIES.backend,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(20000, 40000),
    education: 'B.Tech / MCA',
    skills: ['Python', 'Django', 'REST APIs', 'SQL', 'Git'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'Java Developer – Fresher',
    categoryId: CATEGORIES.backend,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(22000, 42000),
    education: 'B.Tech / MCA',
    skills: ['Java', 'Spring Boot', 'SQL', 'REST APIs', 'OOPs'],
    shift: 'day',
    campus: true,
    openings: 3,
  },
  {
    title: 'Office Assistant',
    categoryId: CATEGORIES.ops,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(11000, 16000),
    education: '12th Pass',
    skills: ['MS Office', 'Filing', 'Errands', 'Coordination'],
    shift: 'day',
    campus: false,
    openings: 2,
  },
  {
    title: 'Relationship Officer – Banking / Finance',
    categoryId: CATEGORIES.finance,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(18000, 30000),
    education: 'Graduate',
    skills: ['Sales', 'KYC', 'Customer Service', 'Finance Products'],
    shift: 'day',
    campus: false,
    openings: 4,
  },
  {
    title: 'Tutor / Teaching Assistant',
    categoryId: CATEGORIES.teaching,
    employmentType: 'part-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(10000, 20000),
    education: 'Graduate / Postgraduate',
    skills: ['Teaching', 'Subject Expertise', 'Communication', 'Patience'],
    shift: 'evening',
    campus: true,
    openings: 5,
  },
  {
    title: 'Hotel Front Office Associate',
    categoryId: CATEGORIES.hotel,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(14000, 22000),
    education: 'Diploma / Graduate',
    skills: ['Front Office', 'Guest Handling', 'PMS', 'Communication'],
    shift: 'rotating',
    campus: false,
    openings: 3,
  },
  {
    title: 'Customer Success Associate',
    categoryId: CATEGORIES.customerSuccess,
    employmentType: 'full-time',
    experience: { min: 0, max: 2 },
    salary: salaryBand(18000, 32000),
    education: 'Graduate',
    skills: ['Customer Success', 'CRM', 'Communication', 'Problem Solving'],
    shift: 'day',
    campus: false,
    openings: 3,
  },
  {
    title: 'DevOps Intern',
    categoryId: CATEGORIES.devops,
    employmentType: 'internship',
    experience: { min: 0, max: 0 },
    salary: salaryBand(8000, 15000),
    education: 'B.Tech final year / Fresh Graduate',
    skills: ['Linux', 'Docker', 'CI/CD', 'AWS Basics', 'Git'],
    shift: 'day',
    campus: true,
    openings: 2,
  },
  {
    title: 'Chat Support Executive',
    categoryId: CATEGORIES.voice,
    employmentType: 'full-time',
    experience: { min: 0, max: 1 },
    salary: salaryBand(13000, 20000),
    education: '12th / Graduate',
    skills: ['Chat Support', 'Typing', 'English', 'Customer Handling'],
    shift: 'rotating',
    campus: false,
    openings: 10,
  },
  {
    title: 'Campus Placement – Analyst Trainee',
    categoryId: CATEGORIES.finance,
    employmentType: 'full-time',
    experience: { min: 0, max: 0 },
    salary: salaryBand(25000, 40000),
    education: 'B.Com / BBA / MBA 2025–2026',
    skills: ['Excel', 'Analysis', 'Communication', 'Reporting'],
    shift: 'day',
    campus: true,
    openings: 6,
  },
];

function buildDescription(t, loc) {
  const place = `${loc.area}, ${loc.city}`;
  const roleLine =
    t.employmentType === 'internship'
      ? `We are hiring interns for the ${t.title.replace(/ Intern$/, '')} role at our ${place} office.`
      : `We are hiring for ${t.title} at our ${place} office.`;
  return [
    roleLine,
    `This is a ${t.employmentType.replace('-', ' ')} opening with hands-on work, clear targets, and growth for motivated candidates.`,
    `You will work with an experienced team, learn real processes used in the industry, and get exposure to day-to-day client / operations work.`,
    `Preferred education: ${t.education}. Working hours are typically 9:30 AM – 6:30 PM with weekly offs as per company policy.`,
    `Interested candidates should apply on JobEver. Shortlisted profiles will be called for a screening round followed by an HR discussion.`,
  ].join(' ');
}

function buildResponsibilities(t) {
  const common = [
    `Own daily deliverables related to ${t.title.toLowerCase()}.`,
    'Coordinate with internal teams and update progress on CRM / trackers.',
    'Maintain quality, timelines, and professional communication with stakeholders.',
    'Report weekly metrics and escalate blockers early.',
  ];
  if (t.campus) {
    common.push('Participate in training / onboarding sessions for campus hires.');
  }
  if (/sales|bde|telecaller|relationship/i.test(t.title)) {
    common.push('Generate and convert leads; maintain follow-ups until closure.');
  }
  if (/developer|qa|devops|python|java|flutter|android|frontend|backend|full stack/i.test(t.title)) {
    common.push('Write clean code / test cases, review PRs, and ship features in sprints.');
  }
  if (/accountant|accounts/i.test(t.title)) {
    common.push('Maintain books, reconcile statements, and support GST / invoice workflows.');
  }
  return common.slice(0, 5);
}

function buildRequirements(t) {
  const req = [
    `${t.education} preferred.`,
    t.experience.max === 0
      ? 'Freshers / campus candidates welcome; strong willingness to learn.'
      : `0–${t.experience.max} years of relevant experience preferred.`,
    'Good communication in Hindi and English.',
    'Ability to work in a target-oriented environment.',
    'Own laptop preferred for remote / hybrid days (if applicable).',
  ];
  if (t.campus) {
    req.push('Campus hiring: Yes');
    req.push('Campus fresh graduates: Yes');
    req.push('Campus graduation window: 2');
  } else {
    req.push('Campus hiring: No');
  }
  return req;
}

function buildPayload(t, index) {
  const loc = pick(LOCATIONS, index);
  const workMode = index % 11 === 0 ? 'hybrid' : index % 17 === 0 ? 'remote' : 'onsite';
  const urgent = index % 9 === 0;
  const benefits = [
    BENEFITS[index % BENEFITS.length],
    BENEFITS[(index + 3) % BENEFITS.length],
    BENEFITS[(index + 5) % BENEFITS.length],
  ];

  const campusHiring = Boolean(t.campus);
  const payload = {
    title: t.title,
    description: buildDescription(t, loc),
    responsibilities: buildResponsibilities(t),
    requirements: buildRequirements(t),
    skills: t.skills,
    categoryId: t.categoryId,
    locationId: workMode === 'remote' ? undefined : loc.id,
    workMode,
    employmentType: t.employmentType,
    experience: t.experience,
    salary: t.salary,
    openings: t.openings,
    education: t.education,
    shift: t.shift,
    workingDays: ['weekdays'],
    workingHours: '9:30 AM – 6:30 PM | Mon–Sat',
    genderPreference: 'any',
    benefits,
    incentives: /sales|bde|telecaller|relationship|retail/i.test(t.title),
    interviewProcess:
      'Round 1: Phone / video screening (10–15 min). Round 2: Skills / role discussion. Round 3: HR & offer.',
    deadline: deadlineIso(40 + (index % 20)),
    applicationMethod: 'platform',
    urgent,
    campusHiring,
    campusHiringDetails: campusHiring
      ? {
          freshGraduatesOnly: true,
          maxYearsSinceGraduation: t.experience.max === 0 ? '1' : '2',
        }
      : {
          freshGraduatesOnly: null,
          maxYearsSinceGraduation: '',
        },
    contactPhone: PHONE,
    contactWhatsapp: PHONE,
  };

  if (workMode === 'remote') {
    delete payload.locationId;
  }

  return payload;
}

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const detail =
      json?.errors?.map((e) => `${e.path || ''}: ${e.message}`).join('; ') ||
      json?.message ||
      res.statusText;
    throw new Error(`${method} ${path} → ${res.status}: ${detail}`);
  }
  return json;
}

async function login() {
  await api('/employer/auth/login/otp/send', {
    method: 'POST',
    body: { phone: PHONE },
  });
  const verified = await api('/employer/auth/login/otp/verify', {
    method: 'POST',
    body: { phone: PHONE, otp: OTP },
  });
  const token = verified?.data?.accessToken;
  if (!token) throw new Error('No accessToken from login');
  return token;
}

async function listAllJobs(token) {
  const jobs = [];
  let page = 1;
  for (;;) {
    const data = await api(`/employer/jobs?page=${page}&limit=100`, { token });
    const batch = data?.data?.jobs || [];
    jobs.push(...batch);
    const totalPages = data?.data?.pagination?.totalPages || 1;
    if (page >= totalPages || batch.length === 0) break;
    page += 1;
  }
  return jobs;
}

async function main() {
  console.log(`[seed] API=${API} phone=${PHONE}`);
  const token = await login();
  console.log('[seed] logged in');

  const existing = await listAllJobs(token);
  console.log(`[seed] existing jobs via API: ${existing.length}`);
  for (const job of existing) {
    try {
      await api(`/employer/jobs/${job.id}`, { method: 'DELETE', token });
    } catch (err) {
      console.warn(`[seed] delete failed ${job.id}: ${err.message}`);
    }
  }
  console.log('[seed] cleared employer jobs via API');

  const jobsToCreate = [];
  while (jobsToCreate.length < 100) {
    const t = TEMPLATES[jobsToCreate.length % TEMPLATES.length];
    const variant = Math.floor(jobsToCreate.length / TEMPLATES.length);
    const copy = {
      ...t,
      title:
        variant === 0
          ? t.title
          : `${t.title}${variant === 1 ? ' – Immediate Joining' : ` – ${variant + 1}`}`,
    };
    jobsToCreate.push(copy);
  }

  let created = 0;
  let published = 0;
  let campus = 0;
  const failures = [];

  for (let i = 0; i < jobsToCreate.length; i += 1) {
    const payload = buildPayload(jobsToCreate[i], i);
    try {
      const createdRes = await api('/employer/jobs', {
        method: 'POST',
        token,
        body: payload,
      });
      const id = createdRes?.data?.job?.id;
      created += 1;
      if (payload.campusHiring) campus += 1;
      if (!id) throw new Error('missing job id');
      await api(`/employer/jobs/${id}/publish`, { method: 'PATCH', token });
      published += 1;
      if ((i + 1) % 10 === 0) {
        console.log(`[seed] progress ${i + 1}/100 (published=${published})`);
      }
    } catch (err) {
      failures.push({ index: i, title: payload.title, error: err.message });
      console.error(`[seed] failed #${i + 1} ${payload.title}: ${err.message}`);
    }
  }

  const finalJobs = await listAllJobs(token);
  const publishedCount = finalJobs.filter((j) => j.status === 'published').length;
  console.log(
    JSON.stringify(
      {
        created,
        published,
        campusAttempted: campus,
        failures: failures.length,
        apiJobCount: finalJobs.length,
        publishedCount,
        sampleTitles: finalJobs.slice(0, 8).map((j) => j.title),
        failureSamples: failures.slice(0, 5),
      },
      null,
      2,
    ),
  );

  if (published < 90) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
