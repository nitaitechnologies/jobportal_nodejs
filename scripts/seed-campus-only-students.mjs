/**
 * Seed 20 realistic "Only Students" campus candidates for employer
 * Campus candidate search (employmentStatus=student, totalExperience=0).
 *
 * Usage: node scripts/seed-campus-only-students.mjs
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI missing in .env');
  process.exit(1);
}

const TAG = 'campus-only-student-seed-v1';
const PHONE_PREFIX = '98210'; // 9821000001 … 9821000020

const STUDENTS = [
  {
    name: 'Ananya Sharma',
    gender: 'female',
    city: 'Delhi',
    degree: 'B.Tech',
    field: 'Computer Science',
    college: 'Delhi Technological University',
    startYear: 2023,
    endYear: 2027,
    skills: ['Python', 'Java', 'SQL', 'Data Structures'],
    roles: ['Software Intern', 'Campus Trainee'],
    headline: 'B.Tech CSE student | Seeking software internship',
    bio: 'Third-year CSE student at DTU. Built college projects in Python and Java. Looking for a summer internship in product engineering.',
  },
  {
    name: 'Rohan Mehta',
    gender: 'male',
    city: 'Mumbai',
    degree: 'B.Com',
    field: 'Accounting & Finance',
    college: 'Narsee Monjee College of Commerce',
    startYear: 2023,
    endYear: 2026,
    skills: ['Tally', 'Excel', 'GST Basics', 'Communication'],
    roles: ['Accounts Intern', 'Finance Intern'],
    headline: 'B.Com student | Accounts & finance internship',
    bio: 'Final-year B.Com student with strong Excel and Tally practice from college assignments. Eager to join an accounts or finance team.',
  },
  {
    name: 'Ishita Verma',
    gender: 'female',
    city: 'Bengaluru',
    degree: 'BBA',
    field: 'Marketing',
    college: 'Christ University',
    startYear: 2024,
    endYear: 2027,
    skills: ['Canva', 'Social Media', 'Content Writing', 'MS Office'],
    roles: ['Marketing Intern', 'Campus Ambassador'],
    headline: 'BBA Marketing student | Open to brand internships',
    bio: 'Second-year BBA student focused on digital marketing. Managed college fest Instagram and wrote campus newsletter copy.',
  },
  {
    name: 'Aarav Patel',
    gender: 'male',
    city: 'Ahmedabad',
    degree: 'B.Tech',
    field: 'Information Technology',
    college: 'Nirma University',
    startYear: 2022,
    endYear: 2026,
    skills: ['JavaScript', 'React', 'HTML', 'CSS'],
    roles: ['Frontend Intern', 'Web Developer Intern'],
    headline: 'Final-year IT student | Frontend internships',
    bio: 'Building responsive web UIs with React for college labs. Looking for a frontend internship before graduating in 2026.',
  },
  {
    name: 'Priya Nair',
    gender: 'female',
    city: 'Bengaluru',
    degree: 'B.Sc',
    field: 'Biotechnology',
    college: 'St. Joseph’s College',
    startYear: 2023,
    endYear: 2026,
    skills: ['Lab Techniques', 'MS Excel', 'Research Writing', 'Biology'],
    roles: ['Research Intern', 'Lab Assistant Intern'],
    headline: 'B.Sc Biotech student | Research / lab intern',
    bio: 'Third-year biotech student with college lab experience. Interested in research or quality-lab internship roles.',
  },
  {
    name: 'Kabir Singh',
    gender: 'male',
    city: 'Gurugram',
    degree: 'BCA',
    field: 'Computer Applications',
    college: 'Amity University Gurugram',
    startYear: 2024,
    endYear: 2027,
    skills: ['C++', 'Python', 'MySQL', 'Problem Solving'],
    roles: ['Software Intern', 'IT Support Intern'],
    headline: 'BCA student | Coding & IT support internships',
    bio: 'Second-year BCA student practicing DSA and basic databases. Open to software or IT support campus roles.',
  },
  {
    name: 'Sneha Reddy',
    gender: 'female',
    city: 'Hyderabad',
    degree: 'B.Tech',
    field: 'Electronics & Communication',
    college: 'Osmania University',
    startYear: 2023,
    endYear: 2027,
    skills: ['Embedded C', 'Arduino', 'MATLAB', 'Circuit Design'],
    roles: ['Electronics Intern', 'Hardware Intern'],
    headline: 'ECE student | Hardware & embedded internships',
    bio: 'Third-year ECE student. Built Arduino projects for college exhibitions. Seeking embedded systems internship.',
  },
  {
    name: 'Vivaan Joshi',
    gender: 'male',
    city: 'Pune',
    degree: 'BBA',
    field: 'Human Resources',
    college: 'Symbiosis Centre for Management Studies',
    startYear: 2024,
    endYear: 2027,
    skills: ['MS Office', 'Communication', 'Recruitment Basics', 'Teamwork'],
    roles: ['HR Intern', 'Talent Acquisition Intern'],
    headline: 'BBA HR student | Campus HR internship',
    bio: 'Helped organize campus placement drives and student volunteering. Looking for an HR or TA internship.',
  },
  {
    name: 'Meera Iyer',
    gender: 'female',
    city: 'Chennai',
    degree: 'B.A',
    field: 'English Literature',
    college: 'Loyola College',
    startYear: 2023,
    endYear: 2026,
    skills: ['Content Writing', 'Editing', 'Public Speaking', 'Research'],
    roles: ['Content Intern', 'Editorial Intern'],
    headline: 'BA English student | Content & editorial intern',
    bio: 'Third-year literature student and college magazine editor. Looking for content writing or editorial internships.',
  },
  {
    name: 'Aditya Gupta',
    gender: 'male',
    city: 'Noida',
    degree: 'B.Tech',
    field: 'Mechanical Engineering',
    college: 'JIIT Noida',
    startYear: 2022,
    endYear: 2026,
    skills: ['AutoCAD', 'SolidWorks', 'MS Excel', 'Manufacturing Basics'],
    roles: ['Mechanical Intern', 'Production Intern'],
    headline: 'Mechanical Engg student | Production internship',
    bio: 'Final-year mechanical student with CAD coursework. Seeking a plant or design internship in NCR.',
  },
  {
    name: 'Diya Kapoor',
    gender: 'female',
    city: 'Delhi',
    degree: 'B.Des',
    field: 'Graphic Design',
    college: 'National Institute of Fashion Technology',
    startYear: 2023,
    endYear: 2027,
    skills: ['Figma', 'Photoshop', 'Illustrator', 'Brand Design'],
    roles: ['Design Intern', 'UI Design Intern'],
    headline: 'B.Des student | Graphic / UI design intern',
    bio: 'Design student creating posters and brand kits for campus clubs. Open to graphic or junior UI internships.',
  },
  {
    name: 'Harsh Malhotra',
    gender: 'male',
    city: 'Chandigarh',
    degree: 'B.Com',
    field: 'Banking & Insurance',
    college: 'Panjab University',
    startYear: 2024,
    endYear: 2027,
    skills: ['Excel', 'Customer Service', 'Banking Basics', 'Hindi'],
    roles: ['Banking Intern', 'Operations Intern'],
    headline: 'B.Com Banking student | Branch / ops intern',
    bio: 'Second-year commerce student interested in banking operations and customer-facing campus roles.',
  },
  {
    name: 'Aisha Khan',
    gender: 'female',
    city: 'Lucknow',
    degree: 'B.Sc',
    field: 'Statistics',
    college: 'University of Lucknow',
    startYear: 2023,
    endYear: 2026,
    skills: ['R', 'Excel', 'Data Analysis', 'Statistics'],
    roles: ['Data Analyst Intern', 'Research Intern'],
    headline: 'B.Sc Statistics student | Data analysis intern',
    bio: 'Working on college data projects in R and Excel. Looking for a data or research internship.',
  },
  {
    name: 'Yash Agarwal',
    gender: 'male',
    city: 'Jaipur',
    degree: 'BBA',
    field: 'Sales & Marketing',
    college: 'Manipal University Jaipur',
    startYear: 2024,
    endYear: 2027,
    skills: ['Sales Pitch', 'Communication', 'MS PowerPoint', 'CRM Basics'],
    roles: ['Sales Intern', 'Business Development Intern'],
    headline: 'BBA student | Sales & BD internship',
    bio: 'Active in college sales club and fest sponsorships. Seeking a field or inside-sales internship.',
  },
  {
    name: 'Kiara Das',
    gender: 'female',
    city: 'Kolkata',
    degree: 'B.Tech',
    field: 'Computer Science',
    college: 'Jadavpur University',
    startYear: 2023,
    endYear: 2027,
    skills: ['Java', 'Spring Boot Basics', 'Git', 'SQL'],
    roles: ['Backend Intern', 'Software Intern'],
    headline: 'CSE student | Backend / software intern',
    bio: 'Third-year CSE student learning Spring Boot and SQL. Looking for a backend engineering internship.',
  },
  {
    name: 'Arjun Rao',
    gender: 'male',
    city: 'Hyderabad',
    degree: 'BCA',
    field: 'Computer Applications',
    college: 'Osmania University College for Women Extension',
    startYear: 2022,
    endYear: 2025,
    skills: ['PHP', 'MySQL', 'HTML', 'CSS'],
    roles: ['Web Developer Intern', 'IT Intern'],
    headline: 'Final-year BCA | Web development intern',
    bio: 'Built small college websites with PHP and MySQL. Available for a web development internship before final exams.',
  },
  {
    name: 'Nisha Bansal',
    gender: 'female',
    city: 'Indore',
    degree: 'B.Pharm',
    field: 'Pharmacy',
    college: 'Devi Ahilya Vishwavidyalaya',
    startYear: 2023,
    endYear: 2027,
    skills: ['Pharmacology Basics', 'MS Office', 'Attention to Detail', 'Communication'],
    roles: ['Pharmacy Intern', 'Medical Ops Intern'],
    headline: 'B.Pharm student | Pharmacy / medical ops intern',
    bio: 'Pharmacy student seeking hospital or retail pharmacy internship experience during semester breaks.',
  },
  {
    name: 'Siddharth Jain',
    gender: 'male',
    city: 'Pune',
    degree: 'B.Tech',
    field: 'Civil Engineering',
    college: 'College of Engineering Pune',
    startYear: 2022,
    endYear: 2026,
    skills: ['AutoCAD', 'Site Survey Basics', 'MS Project', 'Excel'],
    roles: ['Civil Intern', 'Site Engineer Intern'],
    headline: 'Civil Engg student | Site / design intern',
    bio: 'Final-year civil student with surveying lab experience. Looking for a site or structural design internship.',
  },
  {
    name: 'Tara Menon',
    gender: 'female',
    city: 'Kochi',
    degree: 'BBA',
    field: 'Tourism & Hospitality',
    college: 'CUSAT School of Management Studies',
    startYear: 2024,
    endYear: 2027,
    skills: ['Guest Handling', 'Communication', 'MS Office', 'Event Planning'],
    roles: ['Hospitality Intern', 'Front Desk Intern'],
    headline: 'Hospitality BBA student | Front desk intern',
    bio: 'Volunteered at campus guest events. Seeking a hotel front-desk or hospitality internship.',
  },
  {
    name: 'Nikhil Choudhary',
    gender: 'male',
    city: 'Delhi',
    degree: 'B.A',
    field: 'Economics',
    college: 'Hindu College, University of Delhi',
    startYear: 2023,
    endYear: 2026,
    skills: ['Economics', 'Excel', 'Research', 'Presentation'],
    roles: ['Research Intern', 'Business Analyst Intern'],
    headline: 'BA Economics student | Research / BA intern',
    bio: 'Third-year economics student writing term papers on Indian markets. Open to research or analyst internships.',
  },
];

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    phone: String,
    passwordHash: String,
    passwordSet: { type: Boolean, default: false },
    role: String,
    avatar: { type: String, default: '' },
    status: { type: String, default: 'active' },
    emailVerified: { type: Boolean, default: true },
    phoneVerified: { type: Boolean, default: true },
    lastLoginAt: Date,
    deletedAt: Date,
  },
  { timestamps: true, collection: 'users' },
);

const candidateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    headline: String,
    bio: String,
    profilePhoto: String,
    dateOfBirth: Date,
    gender: String,
    currentLocation: String,
    preferredLocations: [String],
    preferredRoles: [String],
    preferredCategories: [String],
    preferredJobTypes: [String],
    preferredWorkModes: [String],
    currentJobTitle: { type: String, default: '' },
    currentCompany: { type: String, default: '' },
    totalExperience: { type: Number, default: 0 },
    expectedSalary: Number,
    noticePeriod: { type: Number, default: 0 },
    availableFrom: Date,
    openToWork: { type: Boolean, default: true },
    employmentStatus: String,
    education: [
      {
        degree: String,
        fieldOfStudy: String,
        institution: String,
        startYear: Number,
        endYear: Number,
        grade: String,
        description: String,
      },
    ],
    skills: [String],
    languages: [{ name: String, proficiency: String }],
    workExperience: { type: Array, default: [] },
    certifications: { type: Array, default: [] },
    profileVisibility: { type: String, default: 'public' },
    profileCompletion: { type: Number, default: 70 },
    verificationStatus: { type: String, default: 'unverified' },
    seedTag: String,
  },
  { timestamps: true, collection: 'candidates' },
);

const User = mongoose.models.User || mongoose.model('User', userSchema);
const Candidate =
  mongoose.models.Candidate || mongoose.model('Candidate', candidateSchema);

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const passwordHash = await bcrypt.hash('Student@123', 10);
  let upserted = 0;

  for (let i = 0; i < STUDENTS.length; i += 1) {
    const s = STUDENTS[i];
    const n = i + 1;
    const phone = `${PHONE_PREFIX}${String(n).padStart(5, '0')}`;
    const email = `campus.student${String(n).padStart(2, '0')}@jobever.demo`;
    const dobYear = 2003 + (i % 4); // ~19–22 years old students

    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: s.name,
          email,
          phone,
          passwordHash,
          passwordSet: false,
          role: 'candidate',
          status: 'active',
          emailVerified: true,
          phoneVerified: true,
          avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(s.name)}`,
          lastLoginAt: new Date(Date.now() - (i % 7) * 86_400_000),
        },
        $unset: { deletedAt: 1 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    await Candidate.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          headline: s.headline,
          bio: s.bio,
          profilePhoto: user.avatar || '',
          dateOfBirth: new Date(dobYear, (i * 3) % 12, 5 + (i % 20)),
          gender: s.gender,
          currentLocation: s.city,
          preferredLocations: [s.city],
          preferredRoles: s.roles,
          preferredCategories: ['Campus Hiring', 'Internship', 'Fresher Jobs'],
          preferredJobTypes: ['internship', 'full-time'],
          preferredWorkModes: ['onsite', 'hybrid'],
          currentJobTitle: '',
          currentCompany: '',
          totalExperience: 0,
          expectedSalary: 8000 + (i % 5) * 2000,
          noticePeriod: 0,
          availableFrom: new Date(),
          openToWork: true,
          employmentStatus: 'student',
          education: [
            {
              degree: s.degree,
              fieldOfStudy: s.field,
              institution: s.college,
              startYear: s.startYear,
              endYear: s.endYear,
              grade: '',
              description: 'Currently pursuing — campus Only Students seed',
            },
          ],
          skills: s.skills,
          languages: [
            { name: 'English', proficiency: 'fluent' },
            { name: 'Hindi', proficiency: 'native' },
          ],
          workExperience: [],
          certifications: [],
          profileVisibility: 'public',
          profileCompletion: 78,
          verificationStatus: 'unverified',
          seedTag: TAG,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    upserted += 1;
    console.log(`✓ ${n}. ${s.name} (${s.city}) · ${phone} · student`);
  }

  const count = await Candidate.countDocuments({
    employmentStatus: 'student',
    totalExperience: 0,
    profileVisibility: { $in: ['public', 'employers_only'] },
  });

  console.log(`\nDone. Upserted ${upserted} campus-only students.`);
  console.log(`Public students with 0 experience now in DB: ${count}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
