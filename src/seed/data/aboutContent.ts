const APP_NAME = "JobEver";
export const ABOUT_CONTENT = {
  hero: {
    title: "Helping People Find Better Work",
    description:
      `${APP_NAME} is a job marketplace built to help candidates discover relevant opportunities and help employers connect with talent — with clearer information and a safer search experience.`,
  },
  mission: {
    title: "Our Mission",
    intro:
      "We focus on making job discovery simpler and more trustworthy for everyday hiring across India.",
    points: [
      {
        title: "Simpler job discovery",
        text: "Help candidates find roles by city, category, salary, experience and work mode without unnecessary friction.",
      },
      {
        title: "Informed career decisions",
        text: "Give candidates clearer job and company information, plus practical career guidance they can use while applying.",
      },
      {
        title: "Better employer-candidate matching",
        text: "Support employers with company profiles, job posting and applicant workflows designed for day-to-day hiring.",
      },
      {
        title: "A safer job-search experience",
        text: "Encourage transparency, reporting tools and no-payment-to-apply guidance so candidates can stay alert.",
      },
    ],
  },
  values: [
    {
      title: "Candidate First",
      text: "Design decisions prioritise clarity for people searching and applying for work.",
      icon: "Users",
    },
    {
      title: "Transparency",
      text: "Job and company details should be easy to understand before someone applies.",
      icon: "Eye",
    },
    {
      title: "Trust & Safety",
      text: "Practical safety guidance and reporting paths matter as much as discovery tools.",
      icon: "Shield",
    },
    {
      title: "Simplicity",
      text: "Search, apply and hiring flows should feel straightforward on mobile and desktop.",
      icon: "Sparkles",
    },
    {
      title: "Continuous Improvement",
      text: "We keep refining discovery and hiring experiences based on real product needs.",
      icon: "TrendingUp",
    },
  ],
  candidateSteps: [
    { title: "Search Jobs", text: "Find openings by keyword, city, category and more." },
    { title: "Explore Opportunities", text: "Compare roles, companies and discovery pages." },
    { title: "Apply", text: "Submit applications from job details pages." },
    { title: "Track Applications", text: "Follow progress in your applications list." },
    { title: "Grow Your Career", text: "Use career advice and keep building skills." },
  ],
  employerSteps: [
    { title: "Create Company Profile", text: "Present your company clearly to candidates." },
    { title: "Post Jobs", text: "Publish role details candidates can trust." },
    { title: "Discover Candidates", text: "Review applications as they arrive." },
    { title: "Manage Applicants", text: "Shortlist, update status and organise hiring." },
    { title: "Hire", text: "Move strong fits through interviews and offers." },
  ],
  safety: {
    title: "Building a Safer Job Search",
    intro:
      "Safer hiring starts with clearer information and practical caution — not impossible guarantees.",
    points: [
      "Job details should be readable before you apply",
      "Company information helps candidates evaluate openings",
      "Suspicious listings can be reported from job pages",
      "Never pay to apply for a job",
      "Be careful with requests for sensitive financial information",
    ],
  },
} as const;

export const CONTACT_CATEGORIES = [
  { value: "candidate-support", label: "Candidate Support" },
  { value: "employer-support", label: "Employer Support" },
  { value: "job-listing", label: "Job Listing" },
  { value: "technical-issue", label: "Technical Issue" },
  { value: "billing", label: "Billing" },
  { value: "partnership", label: "Partnership" },
  { value: "other", label: "Other" },
] as const;

export const CONTACT_SUPPORT_PATHS = [
  {
    title: "Candidate Support",
    description: "Help with search, applications, profile and account questions.",
    href: "/contact?category=candidate-support",
    icon: "UserRound",
  },
  {
    title: "Employer Support",
    description: "Help with posting jobs, applicants and employer account tools.",
    href: "/contact?category=employer-support",
    icon: "Building2",
  },
  {
    title: "Report a Job",
    description: "Flag suspicious or misleading listings for review.",
    href: "/report-job",
    icon: "Flag",
  },
  {
    title: "Business / Partnership Enquiry",
    description: "Share partnership or business questions through the contact form.",
    href: "/contact?category=partnership",
    icon: "Handshake",
  },
] as const;
