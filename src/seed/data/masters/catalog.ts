import type { MasterEducationLevel } from '../../../models/MasterItem';

/** India-first education degrees + specializations. */
export const DEGREE_SEED: Array<{
  level: MasterEducationLevel;
  name: string;
  specializations?: string[];
}> = [
  // Diploma
  { level: 'diploma', name: 'Diploma', specializations: ['General', 'Other'] },
  {
    level: 'diploma',
    name: 'Diploma in Civil Engineering',
    specializations: ['Civil', 'Structural', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Mechanical Engineering',
    specializations: ['Mechanical', 'Automobile', 'Production', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Electrical Engineering',
    specializations: ['Electrical', 'Power Systems', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Electronics & Communication',
    specializations: ['ECE', 'Embedded Systems', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Computer Engineering',
    specializations: ['Computer', 'Software', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Information Technology',
    specializations: ['IT', 'Networking', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Computer Applications',
    specializations: ['General', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Advanced Diploma in Computer Applications',
    specializations: ['General', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Pharmacy (D.Pharm)',
    specializations: ['Pharmacy', 'Other'],
  },
  {
    level: 'diploma',
    name: 'General Nursing & Midwifery (GNM)',
    specializations: ['Nursing', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Auxiliary Nurse Midwife (ANM)',
    specializations: ['Nursing', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Hotel Management',
    specializations: ['Hotel Management', 'Food & Beverage', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Fashion Designing',
    specializations: ['Fashion Design', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Graphic Designing',
    specializations: ['Graphic Design', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Animation & VFX',
    specializations: ['Animation', 'VFX', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Diploma in Medical Lab Technology (DMLT)',
    specializations: ['Lab Technology', 'Other'],
  },
  {
    level: 'diploma',
    name: 'Polytechnic Diploma',
    specializations: ['General', 'Other'],
  },
  { level: 'diploma', name: 'Other (Diploma)', specializations: ['Other'] },

  // ITI
  {
    level: 'iti',
    name: 'ITI',
    specializations: [
      'Electrician',
      'Fitter',
      'Welder',
      'Mechanic (Motor Vehicle)',
      'COPA / Computer Operator',
      'Plumber',
      'Turner',
      'Diesel Mechanic',
      'Refrigeration & AC',
      'Wireman',
      'Other',
    ],
  },
  { level: 'iti', name: 'Other (ITI)', specializations: ['Other'] },

  // Graduate
  {
    level: 'graduate',
    name: 'B.A',
    specializations: [
      'English',
      'Hindi',
      'History',
      'Political Science',
      'Economics',
      'Sociology',
      'Psychology',
      'Geography',
      'Philosophy',
      'Education',
      'Other',
    ],
  },
  {
    level: 'graduate',
    name: 'B.Sc',
    specializations: [
      'Physics',
      'Chemistry',
      'Mathematics',
      'Computer Science',
      'Biology',
      'Biotechnology',
      'Microbiology',
      'Zoology',
      'Botany',
      'Statistics',
      'Electronics',
      'Environmental Science',
      'Other',
    ],
  },
  {
    level: 'graduate',
    name: 'B.Com',
    specializations: [
      'General',
      'Accounting & Finance',
      'Banking & Insurance',
      'Taxation',
      'E-Commerce',
      'Other',
    ],
  },
  {
    level: 'graduate',
    name: 'B.Com (Hons)',
    specializations: ['Accounting & Finance', 'General', 'Other'],
  },
  {
    level: 'graduate',
    name: 'BBA',
    specializations: [
      'General',
      'Marketing',
      'Finance',
      'HR',
      'International Business',
      'Other',
    ],
  },
  {
    level: 'graduate',
    name: 'BCA',
    specializations: ['Computer Applications', 'Software', 'Other'],
  },
  {
    level: 'graduate',
    name: 'B.E / B.Tech',
    specializations: [
      'Computer Science / IT',
      'Information Technology',
      'Electronics & Communication',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Chemical Engineering',
      'Automobile Engineering',
      'Aerospace / Aeronautical',
      'Biotechnology',
      'Artificial Intelligence / ML',
      'Data Science',
      'Cyber Security',
      'Instrumentation',
      'Production / Industrial',
      'Mechatronics',
      'Other',
    ],
  },
  {
    level: 'graduate',
    name: 'B.Tech',
    specializations: [
      'Computer Science / IT',
      'Information Technology',
      'Electronics & Communication',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Artificial Intelligence / ML',
      'Data Science',
      'Other',
    ],
  },
  { level: 'graduate', name: 'B.Pharm', specializations: ['Pharmacy', 'Other'] },
  { level: 'graduate', name: 'B.Arch', specializations: ['Architecture', 'Other'] },
  { level: 'graduate', name: 'B.Ed', specializations: ['Education', 'Other'] },
  { level: 'graduate', name: 'LLB', specializations: ['Law', 'Other'] },
  { level: 'graduate', name: 'BA LLB', specializations: ['Law', 'Other'] },
  { level: 'graduate', name: 'MBBS', specializations: ['Medicine', 'Other'] },
  { level: 'graduate', name: 'BDS', specializations: ['Dental', 'Other'] },
  { level: 'graduate', name: 'BAMS', specializations: ['Ayurveda', 'Other'] },
  { level: 'graduate', name: 'BHMS', specializations: ['Homeopathy', 'Other'] },
  { level: 'graduate', name: 'BUMS', specializations: ['Unani', 'Other'] },
  { level: 'graduate', name: 'B.V.Sc', specializations: ['Veterinary', 'Other'] },
  { level: 'graduate', name: 'BPT (Physiotherapy)', specializations: ['Physiotherapy', 'Other'] },
  {
    level: 'graduate',
    name: 'BHM / Hotel Management',
    specializations: ['Hotel Management', 'Other'],
  },
  { level: 'graduate', name: 'BFA', specializations: ['Fine Arts', 'Other'] },
  { level: 'graduate', name: 'B.Des', specializations: ['Design', 'UX', 'Product Design', 'Other'] },
  {
    level: 'graduate',
    name: 'Bachelor of Agriculture (B.Sc Agriculture)',
    specializations: ['Agriculture', 'Other'],
  },
  { level: 'graduate', name: 'Other (Graduate)', specializations: ['Other'] },

  // Post graduate
  {
    level: 'post-graduate',
    name: 'MBA',
    specializations: [
      'Marketing',
      'Finance',
      'HR',
      'Operations',
      'Business Analytics',
      'International Business',
      'IT / Systems',
      'General Management',
      'Other',
    ],
  },
  {
    level: 'post-graduate',
    name: 'MCA',
    specializations: ['Computer Applications', 'Software', 'Other'],
  },
  {
    level: 'post-graduate',
    name: 'M.Tech / M.E',
    specializations: [
      'Computer Science',
      'Electronics',
      'Mechanical',
      'Civil',
      'Electrical',
      'AI / ML',
      'Data Science',
      'Other',
    ],
  },
  {
    level: 'post-graduate',
    name: 'M.Sc',
    specializations: [
      'Physics',
      'Chemistry',
      'Mathematics',
      'Computer Science',
      'Biotechnology',
      'Microbiology',
      'Statistics',
      'Other',
    ],
  },
  {
    level: 'post-graduate',
    name: 'MA',
    specializations: [
      'English',
      'Hindi',
      'History',
      'Political Science',
      'Economics',
      'Sociology',
      'Psychology',
      'Other',
    ],
  },
  {
    level: 'post-graduate',
    name: 'M.Com',
    specializations: ['Accounting', 'Finance', 'General', 'Other'],
  },
  {
    level: 'post-graduate',
    name: 'Chartered Accountant (CA)',
    specializations: ['CA', 'Other'],
  },
  {
    level: 'post-graduate',
    name: 'Company Secretary (CS)',
    specializations: ['CS', 'Other'],
  },
  { level: 'post-graduate', name: 'ICWA / CMA', specializations: ['CMA', 'Other'] },
  { level: 'post-graduate', name: 'LLM', specializations: ['Law', 'Other'] },
  { level: 'post-graduate', name: 'MD / MS', specializations: ['Medicine', 'Surgery', 'Other'] },
  { level: 'post-graduate', name: 'M.Pharm', specializations: ['Pharmacy', 'Other'] },
  { level: 'post-graduate', name: 'M.Ed', specializations: ['Education', 'Other'] },
  { level: 'post-graduate', name: 'Other (Post Graduate)', specializations: ['Other'] },
];

export const SKILL_SEED: string[] = [
  // IT
  'PHP', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Python', 'Java', 'C++', 'C#',
  'SQL', 'MySQL', 'MongoDB', 'HTML', 'CSS', 'Git', 'Linux System Administration',
  'IT Support & Help Desk', 'MS Office', 'Excel', 'PowerPoint', 'Data Entry', 'Tally',
  'Photoshop', 'Canva', 'UI/UX Basics', 'WordPress', 'Android', 'iOS', 'Cloud Computing Basics',
  'Cyber Security Basics', 'Artificial Intelligence Basics', 'Machine Learning Basics',
  'Data Analysis', 'AWS', 'Azure', 'Docker', 'Kubernetes', 'Spring Boot', 'Django', 'Flutter',
  // Sales
  'Field Sales', 'Inside Sales', 'Telecalling', 'Lead Generation', 'Client Handling',
  'Negotiation', 'Closing Deals', 'Retail Sales', 'FMCG Sales', 'B2B Sales', 'B2C Sales',
  'Digital Marketing', 'Social Media Marketing', 'Content Writing', 'SEO Basics',
  'Pharma marketing', 'Insurance Sales', 'Real Estate Sales', 'Upselling',
  // Customer support
  'Customer Support', 'Chat Support', 'Call Center', 'Email Support', 'Voice Process',
  'Non Voice Process', 'Complaint Handling', 'CRM Tools', 'Ticketing Systems',
  'Outbound Calling', 'Inbound Calling', 'Soft Skills', 'Active Listening',
  // Delivery / logistics
  'Bike Delivery', 'Food Delivery', 'Parcel Delivery', 'Last Mile Delivery',
  'Two Wheeler Driving', 'Four Wheeler Driving', 'Heavy Vehicle Driving', 'Route Planning',
  'Cash Collection', 'Warehouse Helper', 'Loading Unloading', 'Inventory Handling',
  'Packaging', 'GPS Navigation',
  // Manufacturing
  'Machine Operator', 'Assembly Line', 'Quality Check', 'CNC Operator', 'Welding', 'Fitting',
  'Electrician Work', 'Plumbing', 'Carpentry', 'Painting', 'Maintenance', 'Safety Compliance',
  'Forklift Operation',
  // Healthcare
  'Patient Care', 'Nursing Assistance', 'First Aid', 'Pharmacy Assistant', 'Medical Billing',
  'Lab Assistant', 'Hospital Front Desk', 'EMR / Medical Records', 'Home Care',
  // Finance
  'Accounting', 'Bookkeeping', 'GST Filing', 'TDS', 'Banking Operations', 'Cash Handling',
  'Invoice Processing', 'Payroll', 'Auditing Basics', 'SAP Basics',
  // Hospitality
  'Front Office', 'Housekeeping', 'Food & Beverage Service', 'Cooking / Kitchen Helper',
  'Hotel Reception', 'Guest Handling', 'Event Support',
  // General India
  'Communication', 'Teamwork', 'Time Management', 'Leadership', 'English Speaking',
  'Hindi Speaking', 'Typing', 'Computer Basics', 'Internet Browsing', 'Documentation',
  'Presentation Skills', 'Adaptability', 'Punctuality', 'Work From Home', 'Shift Flexibility',
  'Hindi Typing', 'Marathi Speaking', 'Tamil Speaking', 'Telugu Speaking', 'Bengali Speaking',
  'Gujarati Speaking', 'Kannada Speaking', 'Malayalam Speaking', 'Punjabi Speaking',
  'Other',
];

export const INDUSTRY_SEED: string[] = [
  'Technology', 'Information Technology / Software', 'ITES / BPO', 'Retail', 'E-Commerce',
  'Healthcare', 'Pharmaceuticals', 'Education', 'EdTech', 'Finance', 'Banking', 'Insurance',
  'NBFC', 'FinTech', 'Hospitality', 'Travel & Tourism', 'Manufacturing', 'Automobile',
  'Real Estate', 'Construction', 'Logistics', 'Supply Chain', 'Transportation',
  'Telecom', 'Media & Entertainment', 'Advertising / Marketing', 'FMCG', 'Agriculture',
  'Food & Beverage', 'Energy / Power', 'Oil & Gas', 'Mining', 'Textiles', 'Apparel',
  'Electronics', 'Hardware', 'Consulting', 'Legal', 'Staffing / Recruitment',
  'Gig / Platform Economy', 'NGO / Social Sector', 'Government / PSU', 'Defense',
  'Aviation', 'Sports & Fitness', 'Beauty & Wellness', 'Security Services', 'Facility Management',
  'Other',
];

export const JOB_ROLE_SEED: string[] = [
  // IT
  'PHP Developer', 'PHP Laravel Developer', 'Web Developer', 'Frontend Developer',
  'Backend Developer', 'Full Stack Developer', 'React Developer', 'Node.js Developer',
  'Java Developer', 'Python Developer', 'Android Developer', 'iOS Developer',
  'Software Developer', 'Software Engineer', 'Web Designer', 'UI/UX Designer',
  'Data Entry Operator', 'Computer Operator', 'IT Support Executive', 'Network Engineer',
  'System Administrator', 'DevOps Engineer', 'QA Tester', 'WordPress Developer',
  'Graphic Designer', 'Digital Marketing Executive', 'SEO Executive', 'Content Writer',
  // Sales
  'Sales Executive', 'Field Sales Executive', 'Inside Sales Executive',
  'Business Development Executive', 'Sales Manager', 'Retail Sales Associate',
  'FMCG Sales Executive', 'Telecaller', 'Telesales Executive', 'Insurance Advisor',
  'Relationship Manager', 'Marketing Executive', 'Brand Promoter',
  'Real Estate Sales Executive', 'Pharmacy Sales Representative',
  // Support
  'Customer Support Executive', 'Customer Care Executive', 'Chat Support Executive',
  'Voice Process Executive', 'Non Voice Process Executive', 'Call Center Agent',
  'Help Desk Executive', 'Backend Process Executive',
  // Delivery
  'Delivery Boy', 'Delivery Executive', 'Food Delivery Executive', 'Bike Delivery Boy',
  'Parcel Delivery Executive', 'Driver', 'Cab Driver', 'Truck Driver',
  'Warehouse Associate', 'Loader / Unloader', 'Logistics Coordinator',
  // Manufacturing
  'Factory Worker', 'Machine Operator', 'Production Operator', 'Assembly Line Worker',
  'Quality Checker', 'Packaging Operator', 'Welder', 'Fitter', 'Electrician',
  'Plumber', 'Technician', 'Maintenance Engineer',
  // Healthcare
  'Nurse', 'Nursing Assistant', 'Pharmacist', 'Lab Technician', 'Medical Representative',
  'Hospital Front Desk Executive', 'Physiotherapist',
  // Finance / Admin
  'Accountant', 'Accounts Executive', 'Audit Assistant', 'Banking Officer',
  'HR Executive', 'Recruiter', 'Office Assistant', 'Receptionist', 'Admin Executive',
  // Hospitality / Education
  'Hotel Receptionist', 'Housekeeping Staff', 'Waiter / Steward', 'Chef / Cook',
  'Teacher', 'Tutor', 'Trainer', 'Counsellor',
  'Other',
];

export const JOB_AREA_SEED: string[] = [
  'Software Engineering', 'Backend Development', 'Frontend Development', 'Full Stack Development',
  'Mobile App Development', 'DevOps', 'Quality Assurance and Testing', 'DBA / Data warehousing',
  'IT & Information Security', 'Project Management', 'UI / UX Design', 'Data Science / Analytics',
  'IT Support / Helpdesk', 'Sales', 'Field Sales', 'Telecalling / Telesales',
  'Business Development', 'Retail / Store Operations', 'Customer Support / BPO', 'Voice Process',
  'Non Voice / Back Office', 'Delivery / Logistics', 'Warehouse / Inventory', 'Driver / Transport',
  'Manufacturing / Production', 'Technician / Maintenance', 'Healthcare / Nursing', 'Pharmacy',
  'Finance / Accounts', 'HR / Recruitment', 'Admin / Office', 'Hospitality / Hotel',
  'Teaching / Training', 'Marketing / Digital Marketing', 'Content / Writing',
  'Media / Video / Editing', 'General / Other',
];

/** Job titles with suggested area-of-work names (resolved to ids at seed time). */
export const JOB_TITLE_SEED: Array<{
  title: string;
  aliases?: string[];
  areas: string[];
}> = [
  {
    title: 'Core PHP Developer',
    aliases: ['php developer', 'php', 'core php'],
    areas: ['Software Engineering', 'Backend Development', 'Full Stack Development'],
  },
  {
    title: 'PHP Laravel Developer',
    aliases: ['laravel', 'php laravel'],
    areas: ['Software Engineering', 'Backend Development', 'Full Stack Development'],
  },
  {
    title: 'React Developer',
    aliases: ['react.js developer', 'reactjs'],
    areas: ['Frontend Development', 'Software Engineering', 'Full Stack Development'],
  },
  {
    title: 'Node.js Developer',
    aliases: ['nodejs developer', 'node developer'],
    areas: ['Backend Development', 'Software Engineering', 'Full Stack Development'],
  },
  {
    title: 'Java Developer',
    aliases: ['java programmer'],
    areas: ['Backend Development', 'Software Engineering'],
  },
  {
    title: 'Python Developer',
    aliases: ['python programmer'],
    areas: ['Backend Development', 'Data Science / Analytics', 'Software Engineering'],
  },
  {
    title: 'Android Developer',
    aliases: ['android app developer'],
    areas: ['Mobile App Development', 'Software Engineering'],
  },
  {
    title: 'Full Stack Developer',
    aliases: ['fullstack developer', 'mern developer'],
    areas: ['Full Stack Development', 'Software Engineering'],
  },
  {
    title: 'Software Engineer',
    aliases: ['sde', 'software developer'],
    areas: ['Software Engineering', 'Backend Development', 'Frontend Development'],
  },
  {
    title: 'Graphic Designer',
    aliases: ['designer', 'visual designer'],
    areas: ['UI / UX Design', 'Media / Video / Editing', 'Marketing / Digital Marketing'],
  },
  {
    title: 'Digital Marketing Executive',
    aliases: ['digital marketer', 'performance marketer'],
    areas: ['Marketing / Digital Marketing', 'Content / Writing', 'Sales'],
  },
  {
    title: 'Sales Executive',
    aliases: ['sales associate', 'sales officer'],
    areas: ['Sales', 'Field Sales', 'Business Development'],
  },
  {
    title: 'Field Sales Executive',
    aliases: ['field sales', 'outdoor sales'],
    areas: ['Field Sales', 'Sales'],
  },
  {
    title: 'Telecaller',
    aliases: ['telesales', 'calling executive'],
    areas: ['Telecalling / Telesales', 'Sales', 'Customer Support / BPO'],
  },
  {
    title: 'Customer Support Executive',
    aliases: ['customer care', 'support executive'],
    areas: ['Customer Support / BPO', 'Voice Process', 'Non Voice / Back Office'],
  },
  {
    title: 'Delivery Executive',
    aliases: ['delivery boy', 'delivery partner'],
    areas: ['Delivery / Logistics', 'Driver / Transport'],
  },
  {
    title: 'Store Manager',
    aliases: ['retail store manager'],
    areas: ['Retail / Store Operations', 'Sales', 'Admin / Office'],
  },
  {
    title: 'Accountant',
    aliases: ['accounts executive', 'accounts officer'],
    areas: ['Finance / Accounts', 'Admin / Office'],
  },
  {
    title: 'HR Executive',
    aliases: ['human resources executive', 'recruiter'],
    areas: ['HR / Recruitment', 'Admin / Office'],
  },
  {
    title: 'Data Entry Operator',
    aliases: ['deo', 'computer operator'],
    areas: ['Non Voice / Back Office', 'Admin / Office', 'IT Support / Helpdesk'],
  },
  {
    title: 'Driver',
    aliases: ['cab driver', 'car driver'],
    areas: ['Driver / Transport', 'Delivery / Logistics'],
  },
  {
    title: 'Nurse',
    aliases: ['staff nurse', 'nursing officer'],
    areas: ['Healthcare / Nursing'],
  },
  {
    title: 'Receptionist',
    aliases: ['front desk executive', 'office receptionist'],
    areas: ['Admin / Office', 'Hospitality / Hotel'],
  },
  {
    title: 'Warehouse Associate',
    aliases: ['warehouse helper', 'store keeper'],
    areas: ['Warehouse / Inventory', 'Delivery / Logistics'],
  },
  {
    title: 'Machine Operator',
    aliases: ['factory operator', 'production operator'],
    areas: ['Manufacturing / Production', 'Technician / Maintenance'],
  },
  {
    title: 'Business Development Executive',
    aliases: ['bde', 'bd executive'],
    areas: ['Business Development', 'Sales'],
  },
  {
    title: 'Content Writer',
    aliases: ['copywriter', 'content creator'],
    areas: ['Content / Writing', 'Marketing / Digital Marketing'],
  },
  {
    title: 'Teacher',
    aliases: ['school teacher', 'tutor'],
    areas: ['Teaching / Training'],
  },
];
