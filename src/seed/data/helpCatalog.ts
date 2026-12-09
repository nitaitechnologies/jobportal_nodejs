const APP_NAME = "JobEver";

type HelpContentBlock = Record<string, unknown> & { type: string };
type HelpCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  audience: string;
  icon: string;
};
type HelpArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  audience: string;
  categorySlug: string;
  tags: string[];
  popular?: boolean;
  updatedAt: string;
  content: HelpContentBlock[];
  relatedArticleSlugs?: string[];
  relatedCta?: { label: string; href: string };
};

function blocks(...items: HelpContentBlock[]): HelpContentBlock[] {
  return items;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: "help-finding-jobs",
    slug: "finding-jobs",
    name: "Finding Jobs",
    description: "Search, filters and discovery pages for candidates.",
    audience: "candidate",
    icon: "Search",
  },
  {
    id: "help-applying",
    slug: "applying-for-jobs",
    name: "Applying for Jobs",
    description: "How to apply and what to expect after submitting.",
    audience: "candidate",
    icon: "Send",
  },
  {
    id: "help-profile",
    slug: "managing-profile",
    name: "Managing Your Profile",
    description: "Keep your candidate profile and details up to date.",
    audience: "candidate",
    icon: "UserRound",
  },
  {
    id: "help-saved",
    slug: "saved-jobs",
    name: "Saved Jobs",
    description: "Bookmark roles and return when you are ready.",
    audience: "candidate",
    icon: "Bookmark",
  },
  {
    id: "help-applications",
    slug: "applications",
    name: "Applications",
    description: "Track and manage the roles you have applied to.",
    audience: "candidate",
    icon: "ClipboardList",
  },
  {
    id: "help-notifications",
    slug: "notifications",
    name: "Notifications",
    description: "Review alerts and notification preferences.",
    audience: "candidate",
    icon: "Bell",
  },
  {
    id: "help-account-security",
    slug: "account-security",
    name: "Account & Security",
    description: "Sign-in, settings and safer account habits.",
    audience: "candidate",
    icon: "Shield",
  },
  {
    id: "help-employer-account",
    slug: "employer-account",
    name: "Employer Account",
    description: "Create and manage your employer account.",
    audience: "employer",
    icon: "Building2",
  },
  {
    id: "help-company-profile",
    slug: "company-profile",
    name: "Company Profile",
    description: "Present your company clearly to candidates.",
    audience: "employer",
    icon: "Store",
  },
  {
    id: "help-posting-jobs",
    slug: "posting-jobs",
    name: "Posting Jobs",
    description: "Create clear job listings candidates can trust.",
    audience: "employer",
    icon: "Briefcase",
  },
  {
    id: "help-managing-jobs",
    slug: "managing-jobs",
    name: "Managing Jobs",
    description: "Edit, pause and organise your open roles.",
    audience: "employer",
    icon: "Layers",
  },
  {
    id: "help-applicants",
    slug: "applicants",
    name: "Applicants",
    description: "Review applications and move candidates forward.",
    audience: "employer",
    icon: "Users",
  },
  {
    id: "help-interviews",
    slug: "interviews",
    name: "Interviews",
    description: "Schedule and track interview activity.",
    audience: "employer",
    icon: "CalendarDays",
  },
  {
    id: "help-analytics",
    slug: "analytics",
    name: "Analytics",
    description: "Review hiring activity available in your account.",
    audience: "employer",
    icon: "BarChart3",
  },
  {
    id: "help-subscription",
    slug: "subscription-billing",
    name: "Subscription & Billing",
    description: "Explore plans and subscription screens.",
    audience: "employer",
    icon: "CreditCard",
  },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "ha-1",
    title: "How to Search for Jobs",
    slug: "how-to-search-for-jobs",
    categorySlug: "finding-jobs",
    audience: "candidate",
    excerpt: "Use keywords and filters to shortlist relevant openings.",
    updatedAt: "2026-05-01T09:00:00.000Z",
    popular: true,
    tags: ["search", "filters", "jobs"],
    relatedArticleSlugs: ["how-to-save-a-job", "how-to-apply-for-a-job"],
    relatedCta: { href: "/jobs", label: "Browse Jobs" },
    content: blocks(
      {
        type: "paragraph",
        text: "Start from Find Jobs and enter a role, skill or company keyword. Then use filters to narrow by city, category, experience, job type or work mode.",
      },
      { type: "heading", level: 2, text: "Discovery shortcuts" },
      {
        type: "list",
        style: "bullet",
        items: [
          "Fresher Jobs for entry-level openings",
          "Work From Home Jobs for remote-friendly roles",
          "Part-Time Jobs for flexible schedules",
          "Jobs by Salary and Jobs by Location for focused browsing",
        ],
      },
      { type: "cta", title: "Ready to explore?", href: "/jobs", label: "Open Jobs" },
    ),
  },
  {
    id: "ha-2",
    title: "How to Create Your Candidate Profile",
    slug: "how-to-create-your-candidate-profile",
    categorySlug: "managing-profile",
    audience: "candidate",
    excerpt: "Complete your profile so applications start with accurate details.",
    updatedAt: "2026-04-20T09:00:00.000Z",
    popular: true,
    tags: ["profile", "onboarding"],
    relatedArticleSlugs: ["how-to-update-your-resume", "how-to-apply-for-a-job"],
    relatedCta: { href: "/profile", label: "Open Profile" },
    content: blocks(
      {
        type: "paragraph",
        text: "After registering as a candidate, complete onboarding and your profile with basic details, skills, education and preferences.",
      },
      {
        type: "list",
        style: "number",
        items: [
          "Create your account",
          "Finish onboarding steps",
          "Add skills and education",
          "Review preferences before applying",
        ],
      },
      {
        type: "callout",
        variant: "tip",
        title: "Tip",
        text: "Keep your profile honest and up to date. Clear details help you apply faster.",
      },
    ),
  },
  {
    id: "ha-3",
    title: "How to Save a Job",
    slug: "how-to-save-a-job",
    categorySlug: "saved-jobs",
    audience: "candidate",
    excerpt: "Bookmark roles from job cards or job details and revisit them later.",
    updatedAt: "2026-04-12T09:00:00.000Z",
    popular: true,
    tags: ["saved-jobs", "bookmark"],
    relatedArticleSlugs: ["how-to-apply-for-a-job", "how-to-search-for-jobs"],
    relatedCta: { href: "/saved-jobs", label: "Open Saved Jobs" },
    content: blocks(
      {
        type: "paragraph",
        text: "Use the Save control on a job card or job details page. Saved roles appear in Saved Jobs so you can compare and apply when ready.",
      },
      {
        type: "callout",
        variant: "info",
        title: "Note",
        text: "Saved Jobs follow the candidate saved-jobs experience already available in the product.",
      },
    ),
  },
  {
    id: "ha-4",
    title: "How to Apply for a Job",
    slug: "how-to-apply-for-a-job",
    categorySlug: "applying-for-jobs",
    audience: "candidate",
    excerpt: "Submit an application from a job details page using the apply flow.",
    updatedAt: "2026-05-02T09:00:00.000Z",
    popular: true,
    tags: ["apply", "application"],
    relatedArticleSlugs: ["how-to-track-an-application", "how-to-create-your-candidate-profile"],
    relatedCta: { href: "/jobs", label: "Find a Role to Apply" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open a job details page, review responsibilities and requirements, then choose Apply. Complete the required fields and submit.",
      },
      {
        type: "list",
        style: "number",
        items: ["Review the job carefully", "Open Apply", "Complete the form", "Submit and confirm success"],
      },
      {
        type: "callout",
        variant: "warning",
        title: "Stay safe",
        text: "Never pay to apply. Report suspicious listings from the job page.",
      },
    ),
  },
  {
    id: "ha-5",
    title: "How to Track an Application",
    slug: "how-to-track-an-application",
    categorySlug: "applications",
    audience: "candidate",
    excerpt: "Review submitted applications and status updates in Applications.",
    updatedAt: "2026-04-28T09:00:00.000Z",
    popular: true,
    tags: ["applications", "status"],
    relatedArticleSlugs: ["how-to-apply-for-a-job"],
    relatedCta: { href: "/applications", label: "View Applications" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Applications from your account navigation to see roles you have applied to and their current status on the platform.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Check status updates as employers review applications",
          "Open the related job when you need to revisit details",
          "Use withdraw actions when they are available for that application",
        ],
      },
    ),
  },
  {
    id: "ha-6",
    title: "How to Update Your Resume Details",
    slug: "how-to-update-your-resume",
    categorySlug: "managing-profile",
    audience: "candidate",
    excerpt: "Keep skills, education and experience current in your profile.",
    updatedAt: "2026-03-18T09:00:00.000Z",
    tags: ["resume", "profile"],
    relatedArticleSlugs: ["how-to-create-your-candidate-profile"],
    relatedCta: { href: "/profile/edit", label: "Edit Profile" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Profile Edit to update education, skills, experience and other details used when you apply for roles.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Tip",
        text: "Update your profile before applying to new categories so your details match the roles you want.",
      },
    ),
  },
  {
    id: "ha-7",
    title: "How to Manage Notifications",
    slug: "how-to-manage-notifications",
    categorySlug: "notifications",
    audience: "candidate",
    excerpt: "Review alerts and adjust notification preferences in settings.",
    updatedAt: "2026-04-05T09:00:00.000Z",
    tags: ["notifications", "settings"],
    relatedArticleSlugs: ["how-to-protect-your-account"],
    relatedCta: { href: "/settings/notifications", label: "Notification Settings" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Notifications to review recent alerts. Use Settings → Notifications to control which updates you want to receive.",
      },
      {
        type: "list",
        style: "bullet",
        items: ["Review unread alerts regularly", "Adjust preferences for application or account updates", "Keep important alerts enabled while you are actively applying"],
      },
    ),
  },
  {
    id: "ha-8",
    title: "How to Protect Your Account",
    slug: "how-to-protect-your-account",
    categorySlug: "account-security",
    audience: "candidate",
    excerpt: "Use strong sign-in habits and avoid sharing sensitive account details.",
    updatedAt: "2026-05-04T09:00:00.000Z",
    tags: ["security", "password"],
    relatedArticleSlugs: ["how-to-manage-notifications"],
    relatedCta: { href: "/settings", label: "Open Settings" },
    content: blocks(
      {
        type: "paragraph",
        text: "Use Forgot Password if you need to reset access, keep your login details private, and avoid sharing OTPs or passwords with anyone claiming to offer a job.",
      },
      {
        type: "callout",
        variant: "warning",
        title: "Important",
        text: `${APP_NAME} will not ask you to pay to apply for a job or to share banking passwords.`,
      },
    ),
  },
  {
    id: "ha-9",
    title: "How to Browse Jobs by City or Category",
    slug: "how-to-browse-jobs-by-city-or-category",
    categorySlug: "finding-jobs",
    audience: "candidate",
    excerpt: "Use Jobs by Location and Job Categories for focused discovery.",
    updatedAt: "2026-03-30T09:00:00.000Z",
    tags: ["location", "categories"],
    relatedArticleSlugs: ["how-to-search-for-jobs"],
    relatedCta: { href: "/job-categories", label: "Browse Categories" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Jobs by Location to explore city pages, or Job Categories to browse roles such as sales, delivery and customer support.",
      },
      {
        type: "list",
        style: "bullet",
        items: ["/jobs-by-location for cities", "/job-categories for role types", "Company pages for employer-specific openings"],
      },
    ),
  },
  {
    id: "ha-10",
    title: "How to Report a Suspicious Job",
    slug: "how-to-report-a-suspicious-job",
    categorySlug: "account-security",
    audience: "candidate",
    excerpt: "Use Report Job on a listing, or contact support with the Job Listing category.",
    updatedAt: "2026-05-06T09:00:00.000Z",
    popular: true,
    tags: ["safety", "report"],
    relatedArticleSlugs: ["how-to-apply-for-a-job"],
    relatedCta: { href: "/report-job", label: "Report a Job" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open the job details page and use Report Job to choose a reason. You can also visit Contact and select Job Listing if you need support help.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Never pay to apply",
          "Avoid sharing OTPs or bank details in unofficial chats",
          "Report pressure tactics or misleading listings quickly",
        ],
      },
      { type: "cta", title: "Need more help?", href: "/safety", label: "Read Safety Guidance" },
    ),
  },
  {
    id: "ha-11",
    title: "How to Create an Employer Account",
    slug: "how-to-create-an-employer-account",
    categorySlug: "employer-account",
    audience: "employer",
    excerpt: "Register as an employer and complete onboarding to start hiring.",
    updatedAt: "2026-04-15T09:00:00.000Z",
    popular: true,
    tags: ["employer", "register"],
    relatedArticleSlugs: ["how-to-create-a-company-profile", "how-to-post-a-job"],
    relatedCta: { href: "/employer/register", label: "Employer Register" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Employer Register, create your account, then complete employer onboarding so you can access posting and applicant tools.",
      },
      {
        type: "list",
        style: "number",
        items: ["Register your employer account", "Complete onboarding", "Set up company details", "Open the employer dashboard"],
      },
    ),
  },
  {
    id: "ha-12",
    title: "How to Create a Company Profile",
    slug: "how-to-create-a-company-profile",
    categorySlug: "company-profile",
    audience: "employer",
    excerpt: "Add company details candidates see on jobs and company pages.",
    updatedAt: "2026-04-18T09:00:00.000Z",
    popular: true,
    tags: ["company", "profile"],
    relatedArticleSlugs: ["how-to-post-a-job"],
    relatedCta: { href: "/employer/company-profile", label: "Company Profile" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Company Profile in the employer area and add accurate company information, locations and other profile fields available in the form.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Tip",
        text: "Clear company details help candidates trust your openings.",
      },
    ),
  },
  {
    id: "ha-13",
    title: "How to Post a Job",
    slug: "how-to-post-a-job",
    categorySlug: "posting-jobs",
    audience: "employer",
    excerpt: "Create a job listing with role details, location, pay and requirements.",
    updatedAt: "2026-05-03T09:00:00.000Z",
    popular: true,
    tags: ["post-job", "listing"],
    relatedArticleSlugs: ["how-to-edit-a-job", "how-to-manage-applicants"],
    relatedCta: { href: "/employer/post-job", label: "Post a Job" },
    content: blocks(
      {
        type: "paragraph",
        text: "From the employer area, open Post a Job and complete the posting flow with title, description, location, salary and requirements.",
      },
      {
        type: "list",
        style: "number",
        items: ["Enter role basics", "Add location and compensation", "Describe responsibilities and requirements", "Review and publish"],
      },
    ),
  },
  {
    id: "ha-14",
    title: "How to Edit a Job",
    slug: "how-to-edit-a-job",
    categorySlug: "managing-jobs",
    audience: "employer",
    excerpt: "Update an existing listing from Manage Jobs when details change.",
    updatedAt: "2026-04-22T09:00:00.000Z",
    tags: ["edit-job", "manage-jobs"],
    relatedArticleSlugs: ["how-to-post-a-job"],
    relatedCta: { href: "/employer/jobs", label: "Manage Jobs" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Manage Jobs, select the listing you want to change, and use the edit actions available for that job’s status.",
      },
      {
        type: "callout",
        variant: "info",
        title: "Note",
        text: "Some actions such as pause or close depend on the current job status in the employer jobs tools.",
      },
    ),
  },
  {
    id: "ha-15",
    title: "How to Manage Applicants",
    slug: "how-to-manage-applicants",
    categorySlug: "applicants",
    audience: "employer",
    excerpt: "Review applications and update candidate progress for each job.",
    updatedAt: "2026-05-05T09:00:00.000Z",
    popular: true,
    tags: ["applicants", "hiring"],
    relatedArticleSlugs: ["how-to-shortlist-candidates", "how-to-schedule-an-interview"],
    relatedCta: { href: "/employer/applicants", label: "Open Applicants" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Applicants for a job to review submissions, update statuses and move candidates through the hiring steps available in your employer tools.",
      },
      {
        type: "list",
        style: "bullet",
        items: ["Review application details", "Update status as you progress", "Shortlist strong fits", "Schedule interviews when ready"],
      },
    ),
  },
  {
    id: "ha-16",
    title: "How to Shortlist Candidates",
    slug: "how-to-shortlist-candidates",
    categorySlug: "applicants",
    audience: "employer",
    excerpt: "Use shortlist actions from applicant workflows to focus your pipeline.",
    updatedAt: "2026-04-25T09:00:00.000Z",
    tags: ["shortlist"],
    relatedArticleSlugs: ["how-to-manage-applicants", "how-to-schedule-an-interview"],
    relatedCta: { href: "/employer/shortlisted", label: "View Shortlisted" },
    content: blocks(
      {
        type: "paragraph",
        text: "From an applicants list, use shortlist actions to mark candidates you want to keep moving. Review shortlisted candidates in the shortlisted area.",
      },
    ),
  },
  {
    id: "ha-17",
    title: "How to Schedule an Interview",
    slug: "how-to-schedule-an-interview",
    categorySlug: "interviews",
    audience: "employer",
    excerpt: "Set interview details for candidates progressing through hiring.",
    updatedAt: "2026-04-27T09:00:00.000Z",
    popular: true,
    tags: ["interview", "schedule"],
    relatedArticleSlugs: ["how-to-manage-applicants"],
    relatedCta: { href: "/employer/interviews", label: "Open Interviews" },
    content: blocks(
      {
        type: "paragraph",
        text: "From applicant or shortlist workflows, use interview scheduling tools to capture interview details and track interview status.",
      },
      {
        type: "callout",
        variant: "tip",
        title: "Tip",
        text: "Keep interview notes clear so your team can follow up consistently.",
      },
    ),
  },
  {
    id: "ha-18",
    title: "How to View Hiring Analytics",
    slug: "how-to-view-hiring-analytics",
    categorySlug: "analytics",
    audience: "employer",
    excerpt: "Open Analytics to review hiring activity available for your account.",
    updatedAt: "2026-03-26T09:00:00.000Z",
    tags: ["analytics"],
    relatedArticleSlugs: ["how-to-manage-applicants"],
    relatedCta: { href: "/employer/analytics", label: "Open Analytics" },
    content: blocks(
      {
        type: "paragraph",
        text: "Employer Analytics summarises hiring activity available in the current product experience, such as job and applicant activity tracked for your account.",
      },
    ),
  },
  {
    id: "ha-19",
    title: "How to Manage Subscription",
    slug: "how-to-manage-subscription",
    categorySlug: "subscription-billing",
    audience: "employer",
    excerpt: "Review pricing and subscription screens in the employer area.",
    updatedAt: "2026-04-08T09:00:00.000Z",
    tags: ["subscription", "billing"],
    relatedArticleSlugs: ["how-to-create-an-employer-account"],
    relatedCta: { href: "/employer/subscription", label: "View Subscription" },
    content: blocks(
      {
        type: "paragraph",
        text: "Open Pricing or Subscription in the employer area to review plan options and billing screens available in the current demo experience.",
      },
      {
        type: "callout",
        variant: "info",
        title: "Demo note",
        text: "Billing flows are UI/demo oriented until live payment systems are connected.",
      },
    ),
  },
  {
    id: "ha-20",
    title: "How to Pause or Close a Job",
    slug: "how-to-pause-or-close-a-job",
    categorySlug: "managing-jobs",
    audience: "employer",
    excerpt: "Change listing status when you need to pause hiring or close a role.",
    updatedAt: "2026-04-30T09:00:00.000Z",
    tags: ["pause", "close", "jobs"],
    relatedArticleSlugs: ["how-to-edit-a-job", "how-to-post-a-job"],
    relatedCta: { href: "/employer/jobs", label: "Manage Jobs" },
    content: blocks(
      {
        type: "paragraph",
        text: "In Manage Jobs, open the listing and use pause or close actions when they are available for that job’s status.",
      },
      {
        type: "list",
        style: "bullet",
        items: ["Pause when hiring is temporarily on hold", "Close when the role is filled or no longer active", "Edit details before republishing if needed"],
      },
    ),
  },
  {
    id: "ha-21",
    title: "How to Explore Career Advice",
    slug: "how-to-explore-career-advice",
    categorySlug: "finding-jobs",
    audience: "candidate",
    excerpt: "Use Career Advice guides for resumes, interviews and job-search tips.",
    updatedAt: "2026-05-07T09:00:00.000Z",
    tags: ["career-advice", "guides"],
    relatedArticleSlugs: ["how-to-search-for-jobs"],
    relatedCta: { href: "/career-advice", label: "Open Career Advice" },
    content: blocks(
      {
        type: "paragraph",
        text: "Career Advice includes practical guides for resumes, interviews, fresher careers, remote work and salary conversations. Many guides also link to related job discovery pages.",
      },
    ),
  },
];
