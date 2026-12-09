const APP_NAME = "JobEver";
export const SAFETY_PAGE = {
  title: "Stay Safe While Searching for Jobs",
  description:
    "Practical guidance for candidates and employers. These tips help you stay alert — they are not a guarantee against every risk.",
  seoTitle: "Job Search Safety | Stay Safe While Looking for Work",
  seoDescription:
    `Practical job-search safety guidance on ${APP_NAME} — never pay to apply, verify employers, protect sensitive information and report suspicious listings.`,
  candidateGuidelines: [
    {
      id: "never-pay",
      title: "Never Pay to Get a Job",
      text: "Do not pay anyone to apply, train or receive an offer letter. Report payment requests immediately.",
      icon: "Ban",
    },
    {
      id: "verify-employer",
      title: "Verify the Employer",
      text: "Review company profile details, job responsibilities and communication channels before sharing extra information.",
      icon: "Building2",
    },
    {
      id: "protect-info",
      title: "Protect Sensitive Information",
      text: "Avoid sharing OTPs, bank passwords or unnecessary identity documents through unofficial chats.",
      icon: "Shield",
    },
    {
      id: "unrealistic-offers",
      title: "Be Careful With Unrealistic Offers",
      text: "Treat extreme salary promises or “guaranteed hiring” claims with caution.",
      icon: "AlertTriangle",
    },
    {
      id: "review-description",
      title: "Review the Job Description",
      text: "Read responsibilities, location, shift and requirements carefully before applying.",
      icon: "FileText",
    },
    {
      id: "official-channels",
      title: "Use Official Communication Channels",
      text: "Prefer in-product application flows over pressure to move conversations to unverified payment apps.",
      icon: "MessageSquare",
    },
  ],
  warningSigns: [
    "Request for money to apply, train or secure an offer",
    "Request for banking credentials or OTPs",
    "Pressure to act immediately without time to review",
    "Unrealistic salary promises for the role and experience",
    "Vague job descriptions with little company detail",
    "Suspicious external links asking for payments",
    "Impersonation of known companies",
  ],
  employerTips: [
    "Publish accurate job and company information",
    "Never ask candidates to pay to apply",
    "Communicate professionally and keep hiring expectations clear",
  ],
} as const;
