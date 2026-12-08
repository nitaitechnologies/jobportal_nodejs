import mongoose from 'mongoose';
import { HTTP_STATUS } from '../constants';
import type { JobStatus } from '../constants/enums';
import { Application } from '../models/Application';
import { Candidate } from '../models/Candidate';
import { Category } from '../models/Category';
import { Company } from '../models/Company';
import { Job } from '../models/Job';
import { Location } from '../models/Location';
import { User } from '../models/User';
import type { AuthenticatedEmployer } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { isCompanyPubliclyVisible } from '../utils/companyMapper';
import { isJobPubliclyVisible } from '../utils/jobVisibility';
import {
  mapEmployerJob,
  mapPublicJob,
  mapPublicJobSummary,
  type JobCategorySummary,
  type JobCompanySummary,
  type JobLocationSummary,
} from '../utils/jobMapper';
import { createUniqueSlug } from '../utils/slug';
import { stampMasterList, stampMasterRef } from '../utils/masterRefs';
import {
  buildEducationFilter,
  buildExperienceOverlapFilter,
  buildKeywordFilter,
  buildPostedWithinFilter,
  buildPublicVisibilityFilter,
  buildSalaryOverlapFilter,
  buildSkillsFilter,
  buildWorkingDaysFilter,
  mergeFilters,
  resolveFresherMode,
  resolvePublicSort,
  sanitizeTextSearch,
} from '../utils/jobSearchQuery';
import {
  getEmployerEntitlements,
  markExpiredJobsForCompany,
  enforcePublishedJobQuota,
  countPublishedJobs,
  FREE_ENTITLEMENTS,
  canFeatureJob,
} from './entitlement.service';
import { trackSafely } from './analytics.service';
import { jobAlertService } from './jobAlert.service';
import { settingsService } from './settings.service';
import { companyUsesPackageWallets } from './cityPackage.service';
import { walletService } from './wallet.service';
import { resolveCreditCosts } from './creditCatalog.service';
import { resolveJobExpiresAt, addDays } from '../utils/jobListingExpiry';
import { haversineKm, resolveSearchOrigin, DELHI_ORIGIN } from '../utils/geo';
import { scoreJobMatch } from '../utils/matchScore';
import { placesService, type ResolvedPlace } from './places.service';
import type {
  EmployerJobQuery,
  JobCreateInput,
  JobUpdateInput,
  PublicJobQuery,
} from '../validators/job.validator';

type JobDocument = mongoose.Document & {
  _id: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  employerId: mongoose.Types.ObjectId;
  title: string;
  titleId?: mongoose.Types.ObjectId | null;
  roleName?: string;
  roleId?: mongoose.Types.ObjectId | null;
  slug: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  skillIds?: mongoose.Types.ObjectId[];
  categoryId?: mongoose.Types.ObjectId | null;
  location?: {
    locationId?: mongoose.Types.ObjectId | null;
    city?: string;
    state?: string;
    country?: string;
    area?: string;
    areaId?: mongoose.Types.ObjectId | null;
    displayName?: string;
    address?: string;
    placeId?: string;
    latitude?: number;
    longitude?: number;
  };
  workMode: string;
  employmentType: string;
  experienceMin?: number;
  experienceMax?: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: string;
  openings?: number;
  education?: string;
  screeningQuestions?: Array<{
    id: string;
    text: string;
    required?: boolean;
    type?: string;
  }>;
  screeningAutoFilter?: {
    enabled?: boolean;
    minMatchScore?: number;
  };
  shift?: string;
  workingDays?: string[];
  workingHours?: string;
  genderPreference?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  benefits: string[];
  incentives?: boolean;
  interviewProcess?: string;
  applicationDeadline?: Date;
  applicationMethod?: string;
  status: JobStatus;
  featured?: boolean;
  urgent?: boolean;
  campusHiring?: boolean;
  campusHiringDetails?: {
    freshGraduatesOnly?: boolean | null;
    maxYearsSinceGraduation?: string;
    startType?: 'internship' | 'full-time' | 'part-time' | 'contract' | null;
  };
  featuredAt?: Date | null;
  boostBaseline?: {
    views?: number;
    applicationsCount?: number;
    capturedAt?: Date | null;
  } | null;
  boostNotifySentAt?: Date | null;
  boostNotifyCount?: number;
  boostCharges?: number;
  views?: number;
  applicationsCount?: number;
  publishedAt?: Date;
  expiresAt?: Date;
  renewalCount?: number;
  lastRenewedAt?: Date;
  expiryReminderSentAt?: Date;
  deletedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  save(): Promise<JobDocument>;
};

interface LocationSnapshot {
  locationId?: mongoose.Types.ObjectId;
  city: string;
  state: string;
  country: string;
  area: string;
  areaId?: mongoose.Types.ObjectId | null;
  displayName: string;
  address: string;
  placeId: string;
  latitude?: number;
  longitude?: number;
}

async function resolveAreaForCity(
  cityLocationId: string | undefined,
  locality?: string | null,
  areaId?: string | null,
): Promise<{ area: string; areaId: mongoose.Types.ObjectId | null }> {
  if (areaId && mongoose.Types.ObjectId.isValid(areaId)) {
    const areaDoc = await Location.findById(areaId).select('name type status parentId');
    if (areaDoc && areaDoc.status === 'active' && areaDoc.type === 'area') {
      return { area: areaDoc.name, areaId: areaDoc._id };
    }
  }

  const name = locality?.trim() ?? '';
  if (!name || !cityLocationId || !mongoose.Types.ObjectId.isValid(cityLocationId)) {
    return { area: name, areaId: null };
  }

  const match = await Location.findOne({
    parentId: new mongoose.Types.ObjectId(cityLocationId),
    type: 'area',
    status: 'active',
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  }).select('name');

  if (match) {
    return { area: match.name, areaId: match._id };
  }
  return { area: name, areaId: null };
}

const PUBLISH_READY_STATUSES: JobStatus[] = ['draft', 'pending'];

async function uniqueJobSlug(title: string, excludeId?: string): Promise<string> {
  return createUniqueSlug(title, async (value) => {
    const query: Record<string, unknown> = { slug: value };
    if (excludeId) {
      query._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
    }
    const existing = await Job.findOne(query).select('_id');
    return Boolean(existing);
  });
}

async function assertCompanyCanPost(companyId: string): Promise<void> {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new AppError('Company not found for this employer', HTTP_STATUS.FORBIDDEN);
  }
  if (company.status !== 'active') {
    throw new AppError('Company is not allowed to post jobs', HTTP_STATUS.FORBIDDEN);
  }
  if (company.verificationStatus === 'rejected') {
    throw new AppError('Company is not allowed to post jobs', HTTP_STATUS.FORBIDDEN);
  }
}

async function assertActiveCategory(categoryId: string): Promise<JobCategorySummary> {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new AppError('Invalid categoryId', HTTP_STATUS.BAD_REQUEST);
  }
  const category = await Category.findById(categoryId).select('name slug status');
  if (!category || category.status !== 'active') {
    throw new AppError('Category not found or inactive', HTTP_STATUS.BAD_REQUEST);
  }
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
  };
}

async function buildLocationSnapshot(locationId: string): Promise<LocationSnapshot> {
  if (!mongoose.Types.ObjectId.isValid(locationId)) {
    throw new AppError('Invalid locationId', HTTP_STATUS.BAD_REQUEST);
  }

  const location = await Location.findById(locationId);
  if (!location || location.status !== 'active') {
    throw new AppError('Location not found or inactive', HTTP_STATUS.BAD_REQUEST);
  }

  let city = '';
  let state = '';
  let country = '';
  let area = '';
  const names: string[] = [];

  let cursor: typeof location | null = location;
  const guard = new Set<string>();

  while (cursor) {
    const id = cursor._id.toString();
    if (guard.has(id)) {
      break;
    }
    guard.add(id);

    names.push(cursor.name);
    if (cursor.type === 'area') {
      area = cursor.name;
    } else if (cursor.type === 'city') {
      city = cursor.name;
    } else if (cursor.type === 'state') {
      state = cursor.name;
    } else if (cursor.type === 'country') {
      country = cursor.name;
    }

    if (!cursor.parentId) {
      break;
    }
    cursor = await Location.findById(cursor.parentId);
  }

  return {
    locationId: location._id,
    city,
    state,
    country,
    area,
    displayName: names.join(', '),
    address: '',
    placeId: '',
    latitude: typeof location.latitude === 'number' ? location.latitude : undefined,
    longitude: typeof location.longitude === 'number' ? location.longitude : undefined,
  };
}

function emptyOfficeLocation(): LocationSnapshot {
  return {
    city: '',
    state: '',
    country: '',
    area: '',
    displayName: '',
    address: '',
    placeId: '',
  };
}

function officeFromJob(job: JobDocument): LocationSnapshot {
  const location = job.location;
  return {
    locationId: location?.locationId ?? undefined,
    city: location?.city ?? '',
    state: location?.state ?? '',
    country: location?.country ?? '',
    area: location?.area ?? '',
    displayName: location?.displayName ?? '',
    address: location?.address ?? '',
    placeId: location?.placeId ?? '',
    latitude: location?.latitude,
    longitude: location?.longitude,
  };
}

async function withOffice(
  snapshot: LocationSnapshot,
  placeId: string,
): Promise<LocationSnapshot> {
  const place: ResolvedPlace = await placesService.resolve(placeId);
  return {
    ...snapshot,
    address: place.address,
    placeId: place.placeId,
    latitude: place.latitude,
    longitude: place.longitude,
    city: snapshot.city || place.city,
    state: snapshot.state || place.state,
    country: snapshot.country || place.country || 'India',
    area: snapshot.area || place.area,
    displayName: snapshot.displayName || place.address,
  };
}

async function loadCategoryMap(
  categoryIds: mongoose.Types.ObjectId[],
): Promise<Map<string, JobCategorySummary>> {
  if (categoryIds.length === 0) {
    return new Map();
  }
  const categories = await Category.find({ _id: { $in: categoryIds } }).select('name slug');
  return new Map(
    categories.map((category) => [
      category._id.toString(),
      {
        id: category._id.toString(),
        name: category.name,
        slug: category.slug,
      },
    ]),
  );
}


function buildGenderPreferenceFilter(raw?: string): Record<string, unknown> | null {
  if (!raw?.trim()) return null;
  const values = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item === 'male' || item === 'female' || item === 'any');
  if (!values.length) return null;
  if (values.includes('any') && values.length === 1) {
    return { genderPreference: 'any' };
  }
  const prefs = values.filter((item) => item !== 'any');
  if (!prefs.length) return null;
  return { genderPreference: { $in: prefs } };
}

async function loadCompanyMap(
  companyIds: mongoose.Types.ObjectId[],
): Promise<Map<string, JobCompanySummary>> {
  if (companyIds.length === 0) {
    return new Map();
  }
  const companies = await Company.find({ _id: { $in: companyIds } }).select(
    'name slug logo industry companySize headquarters verificationStatus status contactPhone contactWhatsapp',
  );
  return new Map(
    companies.map((company) => [
      company._id.toString(),
      {
        id: company._id.toString(),
        name: company.name,
        slug: company.slug,
        logo: company.logo ?? '',
        industry: company.industry ?? '',
        companySize: company.companySize ?? null,
        headquarters: company.headquarters ?? '',
        verificationStatus: company.verificationStatus,
        contactPhone: company.contactPhone?.trim() || undefined,
        contactWhatsapp: company.contactWhatsapp?.trim() || undefined,
      },
    ]),
  );
}

async function resolveActiveCategoryId(
  categoryId?: string,
  categorySlug?: string,
): Promise<mongoose.Types.ObjectId | null> {
  if (!categoryId && !categorySlug) {
    return null;
  }

  if (categoryId) {
    const category = await Category.findById(categoryId).select('status');
    if (!category || category.status !== 'active') {
      throw new AppError('Category not found or inactive', HTTP_STATUS.BAD_REQUEST);
    }
    return category._id;
  }

  const category = await Category.findOne({
    slug: categorySlug!.trim().toLowerCase(),
    status: 'active',
  }).select('_id');

  if (!category) {
    throw new AppError('Category not found or inactive', HTTP_STATUS.BAD_REQUEST);
  }
  return category._id;
}

/**
 * Collect a location and its active descendants (bounded BFS; hierarchy max depth is 4).
 */
async function collectActiveLocationSubtreeIds(
  rootId: mongoose.Types.ObjectId,
): Promise<mongoose.Types.ObjectId[]> {
  const ids: mongoose.Types.ObjectId[] = [rootId];
  let frontier: mongoose.Types.ObjectId[] = [rootId];

  // country → state → city → area (at most a few iterations)
  for (let depth = 0; depth < 4 && frontier.length > 0; depth += 1) {
    const children = await Location.find({
      parentId: { $in: frontier },
      status: 'active',
    }).select('_id');
    frontier = children.map((child) => child._id);
    ids.push(...frontier);
  }

  return ids;
}

async function resolveActiveLocationIds(
  locationId?: string,
  locationSlugOrName?: string,
): Promise<mongoose.Types.ObjectId[] | null> {
  if (!locationId && !locationSlugOrName) {
    return null;
  }

  let rootId: mongoose.Types.ObjectId | null = null;

  if (locationId) {
    const root = await Location.findById(locationId).select('_id status');
    if (!root || root.status !== 'active') {
      throw new AppError('Location not found or inactive', HTTP_STATUS.BAD_REQUEST);
    }
    rootId = root._id;
  } else if (locationSlugOrName) {
    const key = locationSlugOrName.trim().toLowerCase();
    const root = await Location.findOne({
      status: 'active',
      $or: [
        { slug: key },
        { name: new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      ],
    }).select('_id');
    if (!root) {
      throw new AppError('Location not found or inactive', HTTP_STATUS.BAD_REQUEST);
    }
    rootId = root._id;
  }

  if (!rootId) {
    return null;
  }

  return collectActiveLocationSubtreeIds(rootId);
}

async function loadLocationSummaryMap(
  locationIds: mongoose.Types.ObjectId[],
): Promise<Map<string, { name: string; slug: string; type: string }>> {
  if (locationIds.length === 0) {
    return new Map();
  }
  const locations = await Location.find({ _id: { $in: locationIds } }).select('name slug type');
  return new Map(
    locations.map((location) => [
      location._id.toString(),
      { name: location.name, slug: location.slug, type: location.type },
    ]),
  );
}

function toLocationSummary(
  job: {
    location?: {
      locationId?: mongoose.Types.ObjectId | null;
      city?: string | null;
      state?: string | null;
      country?: string | null;
      area?: string | null;
      displayName?: string | null;
      address?: string | null;
      placeId?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    } | null;
  },
  locationMap: Map<string, { name: string; slug: string; type: string }>,
): JobLocationSummary | null {
  const snapshot = job.location;
  if (!snapshot) {
    return null;
  }
  const id = snapshot.locationId?.toString() ?? null;
  const meta = id ? locationMap.get(id) : undefined;
  return {
    locationId: id,
    name: meta?.name,
    slug: meta?.slug,
    type: meta?.type,
    city: snapshot.city ?? '',
    state: snapshot.state ?? '',
    country: snapshot.country ?? '',
    area: snapshot.area ?? '',
    displayName: snapshot.displayName ?? meta?.name ?? '',
    address: snapshot.address ?? '',
    placeId: snapshot.placeId ?? '',
    latitude: typeof snapshot.latitude === 'number' ? snapshot.latitude : null,
    longitude: typeof snapshot.longitude === 'number' ? snapshot.longitude : null,
  };
}

function assertOwned(job: JobDocument, employer: AuthenticatedEmployer): void {
  if (
    job.employerId.toString() !== employer.employerId ||
    job.companyId.toString() !== employer.companyId
  ) {
    throw new AppError('Job not found', HTTP_STATUS.NOT_FOUND);
  }
}

async function findOwnedJob(id: string, employer: AuthenticatedEmployer): Promise<JobDocument> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Job not found', HTTP_STATUS.NOT_FOUND);
  }

  const job = (await Job.findOne({
    _id: id,
    deletedAt: null,
  })) as JobDocument | null;

  if (!job) {
    throw new AppError('Job not found', HTTP_STATUS.NOT_FOUND);
  }

  assertOwned(job, employer);
  return job;
}

function assertPublishReady(job: JobDocument): void {
  const errors: Array<{ path: string; message: string }> = [];

  if (!job.title?.trim()) {
    errors.push({ path: 'title', message: 'Title is required' });
  }
  if (!job.description?.trim() || job.description.trim().length < 20) {
    errors.push({ path: 'description', message: 'Description is required' });
  }
  if (!job.categoryId) {
    errors.push({ path: 'categoryId', message: 'Category is required to publish' });
  }
  if (!job.location?.locationId && job.workMode !== 'remote') {
    errors.push({ path: 'locationId', message: 'Location is required to publish' });
  }
  // Office map pin is preferred but not required — city/area locationId is enough
  // for first-time / quick hire posts to go live (Activated).
  if (!job.workMode) {
    errors.push({ path: 'workMode', message: 'Work mode is required' });
  }
  if (!job.employmentType) {
    errors.push({ path: 'employmentType', message: 'Employment type is required' });
  }
  if (job.experienceMin === undefined || job.experienceMin === null) {
    errors.push({ path: 'experience', message: 'Experience is required' });
  }
  if (!job.openings || job.openings < 1) {
    errors.push({ path: 'openings', message: 'Openings must be at least 1' });
  }
  if (!job.applicationMethod) {
    errors.push({ path: 'applicationMethod', message: 'Application method is required' });
  }
  if (!job.applicationDeadline) {
    errors.push({ path: 'deadline', message: 'Deadline is required to publish' });
  } else if (job.applicationDeadline.getTime() <= Date.now()) {
    errors.push({ path: 'deadline', message: 'Deadline must be in the future' });
  }

  if (errors.length > 0) {
    throw new AppError('Job is incomplete and cannot be published', HTTP_STATUS.BAD_REQUEST, errors);
  }
}

function applyEditableFields(
  job: JobDocument,
  input: JobUpdateInput | JobCreateInput,
  location?: LocationSnapshot | null,
): void {
  if ('title' in input && input.title !== undefined) {
    job.title = input.title;
  }
  if ('titleId' in input) {
    job.titleId = input.titleId
      ? new mongoose.Types.ObjectId(input.titleId)
      : undefined;
  }
  if ('roleName' in input && input.roleName !== undefined) {
    job.roleName = input.roleName ?? '';
  }
  if ('roleId' in input) {
    job.roleId = input.roleId ? new mongoose.Types.ObjectId(input.roleId) : undefined;
  }
  if ('description' in input && input.description !== undefined) {
    job.description = input.description;
  }
  if ('responsibilities' in input && input.responsibilities !== undefined) {
    job.responsibilities = input.responsibilities;
  }
  if ('requirements' in input && input.requirements !== undefined) {
    job.requirements = input.requirements;
  }
  if ('skills' in input && input.skills !== undefined) {
    job.skills = input.skills;
  }
  if ('skillIds' in input && input.skillIds !== undefined) {
    job.skillIds = input.skillIds.map((id) => new mongoose.Types.ObjectId(id));
  }
  if ('workMode' in input && input.workMode !== undefined) {
    job.workMode = input.workMode;
  }
  if ('employmentType' in input && input.employmentType !== undefined) {
    job.employmentType = input.employmentType;
  }
  if ('experience' in input && input.experience !== undefined) {
    job.experienceMin = input.experience.min;
    job.experienceMax = input.experience.max;
  }
  if ('salary' in input && input.salary !== undefined) {
    if (input.salary.min !== undefined) {
      job.salaryMin = input.salary.min;
    }
    if (input.salary.max !== undefined) {
      job.salaryMax = input.salary.max;
    }
    if (input.salary.period !== undefined) {
      job.salaryPeriod = input.salary.period;
    }
  }
  if ('openings' in input && input.openings !== undefined) {
    job.openings = input.openings;
  }
  if ('education' in input && input.education !== undefined) {
    job.education = input.education;
  }
  if ('screeningQuestions' in input && input.screeningQuestions !== undefined) {
    job.screeningQuestions = input.screeningQuestions;
  }
  if ('screeningAutoFilter' in input && input.screeningAutoFilter !== undefined) {
    job.screeningAutoFilter = {
      enabled: input.screeningAutoFilter.enabled ?? false,
      minMatchScore: input.screeningAutoFilter.minMatchScore ?? 40,
    };
  }
  if ('shift' in input && input.shift !== undefined) {
    job.shift = input.shift ?? undefined;
  }
  if ('workingDays' in input && input.workingDays !== undefined) {
    job.workingDays = input.workingDays;
  }
  if ('workingHours' in input && input.workingHours !== undefined) {
    job.workingHours = input.workingHours ?? '';
  }
  if ('genderPreference' in input && input.genderPreference !== undefined) {
    job.genderPreference = input.genderPreference;
  }
  if ('contactPhone' in input && input.contactPhone !== undefined) {
    job.contactPhone = input.contactPhone ?? '';
  }
  if ('contactWhatsapp' in input && input.contactWhatsapp !== undefined) {
    job.contactWhatsapp = input.contactWhatsapp ?? '';
  }
  if ('benefits' in input && input.benefits !== undefined) {
    job.benefits = input.benefits;
  }
  if ('incentives' in input && input.incentives !== undefined) {
    job.incentives = input.incentives;
  }
  if ('interviewProcess' in input && input.interviewProcess !== undefined) {
    job.interviewProcess = input.interviewProcess ?? '';
  }
  if ('urgent' in input && input.urgent !== undefined) {
    job.urgent = input.urgent;
  }
  if ('campusHiring' in input && input.campusHiring !== undefined) {
    job.campusHiring = input.campusHiring;
    if (!input.campusHiring && !('campusHiringDetails' in input)) {
      job.campusHiringDetails = {
        freshGraduatesOnly: null,
        maxYearsSinceGraduation: '',
        startType: null,
      };
    }
  }
  if ('campusHiringDetails' in input && input.campusHiringDetails !== undefined) {
    if (input.campusHiringDetails === null) {
      job.campusHiringDetails = {
        freshGraduatesOnly: null,
        maxYearsSinceGraduation: '',
        startType: null,
      };
    } else {
      const freshOnly =
        input.campusHiringDetails.freshGraduatesOnly === undefined
          ? (job.campusHiringDetails?.freshGraduatesOnly ?? null)
          : input.campusHiringDetails.freshGraduatesOnly;
      job.campusHiringDetails = {
        freshGraduatesOnly: freshOnly,
        maxYearsSinceGraduation:
          freshOnly === true ? (input.campusHiringDetails.maxYearsSinceGraduation ?? '') : '',
        startType: input.campusHiringDetails.startType ?? null,
      };
    }
  }
  if ('applicationMethod' in input && input.applicationMethod !== undefined) {
    job.applicationMethod = input.applicationMethod;
  }
  if ('deadline' in input) {
    if (input.deadline === null) {
      job.applicationDeadline = undefined;
    } else if (input.deadline !== undefined) {
      job.applicationDeadline = input.deadline;
    }
  }
  if ('categoryId' in input) {
    if (input.categoryId === null) {
      job.categoryId = undefined;
    } else if (input.categoryId !== undefined) {
      job.categoryId = new mongoose.Types.ObjectId(input.categoryId);
    }
  }
  if (location) {
    job.location = location;
  } else if ('locationId' in input && input.locationId === null) {
    job.location = {
      locationId: undefined,
      city: '',
      state: '',
      country: '',
      area: '',
      displayName: '',
      address: '',
      placeId: '',
    };
  }
}

const HOT_LEAD_MIN_SCORE = 45;

const MATCH_STOP_WORDS = new Set([
  'and',
  'the',
  'for',
  'with',
  'from',
  'this',
  'that',
  'job',
  'role',
  'years',
  'year',
  'per',
  'month',
  'good',
  'strong',
  'excellent',
  'must',
  'have',
  'using',
  'ability',
  'required',
  'preferred',
  'candidate',
  'working',
  'work',
  'skills',
  'skill',
]);

function escapeMatchText(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function jobKeywordNeedles(title?: string | null, skills?: string[] | null) {
  const terms = [title, ...(skills ?? [])].filter(
    (term): term is string => Boolean(term && term.trim().length > 1),
  );
  const needles = new Set<string>();
  for (const term of terms) {
    const words = term
      .trim()
      .split(/[^a-z0-9+#]+/i)
      .filter((word) => word.length > 2 && !MATCH_STOP_WORDS.has(word.toLowerCase()));
    if (words.length >= 2) needles.add(words.join(' '));
    for (const word of words) needles.add(word);
  }
  return [...needles].sort((left, right) => right.length - left.length);
}

function textHitsKeywords(text: string, needles: string[]) {
  if (!text || needles.length === 0) return false;
  const pattern = new RegExp(
    `(?<![a-z0-9+#])(?:${needles.map(escapeMatchText).join('|')})(?![a-z0-9+#])`,
    'i',
  );
  return pattern.test(text);
}

async function countDatabaseMatches(
  jobs: Array<{
    _id: mongoose.Types.ObjectId;
    title?: string | null;
    skills?: string[] | null;
  }>,
) {
  const counts = new Map<string, number>();
  if (!jobs.length) return counts;

  const candidates = await Candidate.find({
    profileVisibility: { $in: ['public', 'employers_only'] },
  })
    .select('userId currentJobTitle skills workExperience.jobTitle workExperience.company')
    .limit(500)
    .lean<
      Array<{
        userId: mongoose.Types.ObjectId;
        currentJobTitle?: string | null;
        skills?: string[] | null;
        workExperience?: Array<{ jobTitle?: string | null; company?: string | null }>;
      }>
    >();

  const users = await User.find({
    _id: { $in: candidates.map((candidate) => candidate.userId) },
    role: 'candidate',
    status: 'active',
  }).select('_id');
  const activeIds = new Set(users.map((user) => user._id.toString()));
  const visible = candidates.filter((candidate) => activeIds.has(candidate.userId.toString()));

  for (const job of jobs) {
    const needles = jobKeywordNeedles(job.title, job.skills);
    let count = 0;
    if (needles.length > 0) {
      for (const candidate of visible) {
        const currentJob = candidate.currentJobTitle ?? '';
        const experience = (candidate.workExperience ?? [])
          .map((item) => `${item.jobTitle ?? ''} ${item.company ?? ''}`)
          .join(' ');
        const skills = (candidate.skills ?? []).join(' ');
        if (
          textHitsKeywords(currentJob, needles) ||
          textHitsKeywords(experience, needles) ||
          textHitsKeywords(skills, needles)
        ) {
          count += 1;
        }
      }
    }
    counts.set(job._id.toString(), count);
  }
  return counts;
}

async function countHotLeads(
  jobs: Array<{
    _id: mongoose.Types.ObjectId;
    title?: string | null;
    skills?: string[] | null;
    requirements?: string[] | null;
    experienceMin?: number | null;
    experienceMax?: number | null;
    salaryMin?: number | null;
    salaryMax?: number | null;
    workMode?: string | null;
    location?: {
      displayName?: string | null;
      city?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    } | null;
  }>,
) {
  const counts = new Map<string, number>();
  if (!jobs.length) return counts;
  const candidates = await Candidate.find({
    profileVisibility: { $in: ['public', 'employers_only'] },
  })
    .select(
      'headline currentJobTitle skills totalExperience expectedSalary currentLocation latitude longitude openToWork availableFrom noticePeriod',
    )
    .limit(200)
    .lean();

  for (const job of jobs) {
    const locationText = [job.location?.displayName, job.location?.city].filter(Boolean).join(', ');
    let count = 0;
    for (const candidate of candidates) {
      const match = scoreJobMatch(
        {
          title: job.title,
          skills: job.skills,
          requirements: job.requirements,
          experienceMin: job.experienceMin,
          experienceMax: job.experienceMax,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          workMode: job.workMode,
          locationText,
          latitude: job.location?.latitude,
          longitude: job.location?.longitude,
        },
        {
          headline: candidate.headline,
          currentJobTitle: candidate.currentJobTitle,
          skills: candidate.skills,
          totalExperience: candidate.totalExperience,
          expectedSalary: candidate.expectedSalary,
          currentLocation: candidate.currentLocation,
          latitude: candidate.latitude,
          longitude: candidate.longitude,
          openToWork: candidate.openToWork,
          availableFrom: candidate.availableFrom,
          noticePeriod: candidate.noticePeriod,
        },
      );
      if (match.overall >= HOT_LEAD_MIN_SCORE) count += 1;
    }
    counts.set(job._id.toString(), count);
  }
  return counts;
}

async function loadEmployerJobActivity(jobIds: mongoose.Types.ObjectId[]) {
  const shortlistedRows = jobIds.length
    ? await Application.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
        { $match: { jobId: { $in: jobIds }, status: 'shortlisted' } },
        { $group: { _id: '$jobId', count: { $sum: 1 } } },
      ])
    : [];
  return {
    shortlisted: new Map(shortlistedRows.map((row) => [row._id.toString(), row.count])),
  };
}

export class JobService {
  async create(employer: AuthenticatedEmployer, input: JobCreateInput) {
    await assertCompanyCanPost(employer.companyId);

    const packageWallets = await companyUsesPackageWallets(employer.companyId);
    if (packageWallets) {
      const left = await walletService.bucketBalance(employer.companyId, 'jobPosts');
      if (left < 1) {
        throw new AppError('Not enough job post credits', HTTP_STATUS.FORBIDDEN, [
          { path: 'jobPosts', message: `Available job post credits: ${left}` },
        ]);
      }
    } else {
      const entitlements = await getEmployerEntitlements(employer);
      if (entitlements.usage.jobsPostedInPeriod >= entitlements.limits.jobPostLimit) {
        throw new AppError(
          'Job post limit reached for your current subscription',
          HTTP_STATUS.FORBIDDEN,
          [
            {
              path: 'subscription',
              message: `jobPostLimit is ${entitlements.limits.jobPostLimit}`,
            },
          ],
        );
      }
    }

    if (input.categoryId) {
      await assertActiveCategory(input.categoryId);
    }

    let location: LocationSnapshot | undefined;
    if (input.locationId) {
      location = await buildLocationSnapshot(input.locationId);
      const areaResolved = await resolveAreaForCity(
        location.locationId?.toString(),
        input.locality,
        input.areaId,
      );
      if (areaResolved.area || areaResolved.areaId) {
        location = {
          ...location,
          area: areaResolved.area || location.area,
          areaId: areaResolved.areaId,
          displayName: [areaResolved.area, location.city, location.state]
            .filter(Boolean)
            .join(', ') || location.displayName,
        };
      }
    }
    if (input.officePlaceId) {
      location = await withOffice(location ?? emptyOfficeLocation(), input.officePlaceId);
    }

    if (input.deadline && input.deadline.getTime() <= Date.now()) {
      throw new AppError('Deadline must be in the future', HTTP_STATUS.BAD_REQUEST, [
        { path: 'deadline', message: 'Deadline must be in the future' },
      ]);
    }

    const titleStamp = await stampMasterRef({
      kind: 'job_title',
      id: input.titleId,
      name: input.title,
    });
    const roleStamp = await stampMasterRef({
      kind: 'job_area',
      id: input.roleId,
      name: input.roleName,
    });
    const skillsStamp = await stampMasterList({
      kind: 'skill',
      ids: input.skillIds,
      names: input.skills,
    });

    const slug = await uniqueJobSlug(titleStamp.name || input.title);

    if (packageWallets) {
      await walletService.debitBucket({
        companyId: employer.companyId,
        bucket: 'jobPosts',
        credits: 1,
        type: 'spend_job_post',
        description: 'Job post',
      });
    }

    const job = (await Job.create({
      companyId: new mongoose.Types.ObjectId(employer.companyId),
      employerId: new mongoose.Types.ObjectId(employer.employerId),
      title: titleStamp.name || input.title,
      titleId: titleStamp.id ? new mongoose.Types.ObjectId(titleStamp.id) : undefined,
      roleName: roleStamp.name || input.roleName || '',
      roleId: roleStamp.id ? new mongoose.Types.ObjectId(roleStamp.id) : undefined,
      slug,
      description: input.description,
      responsibilities: input.responsibilities,
      requirements: input.requirements,
      skills: skillsStamp.names.length ? skillsStamp.names : input.skills,
      skillIds: skillsStamp.ids.map((id) => new mongoose.Types.ObjectId(id)),
      categoryId: input.categoryId
        ? new mongoose.Types.ObjectId(input.categoryId)
        : undefined,
      location: location ?? {},
      workMode: input.workMode,
      employmentType: input.employmentType,
      experienceMin: input.experience?.min ?? 0,
      experienceMax: input.experience?.max,
      salaryMin: input.salary?.min,
      salaryMax: input.salary?.max,
      salaryPeriod: input.salary?.period ?? 'monthly',
      openings: input.openings,
      education: input.education,
      screeningQuestions: input.screeningQuestions ?? [],
      screeningAutoFilter: {
        enabled: input.screeningAutoFilter?.enabled ?? false,
        minMatchScore: input.screeningAutoFilter?.minMatchScore ?? 40,
      },
      shift: input.shift,
      workingDays: input.workingDays ?? [],
      workingHours: input.workingHours ?? '',
      genderPreference: input.genderPreference,
      contactPhone: input.contactPhone ?? '',
      contactWhatsapp: input.contactWhatsapp ?? '',
      benefits: input.benefits,
      incentives: input.incentives ?? false,
      interviewProcess: input.interviewProcess ?? '',
      applicationDeadline: input.deadline,
      applicationMethod: input.applicationMethod,
      status: 'draft',
      featured: false,
      urgent: input.urgent ?? false,
      campusHiring: input.campusHiring ?? false,
      campusHiringDetails: input.campusHiring
        ? {
            freshGraduatesOnly: input.campusHiringDetails?.freshGraduatesOnly ?? null,
            maxYearsSinceGraduation:
              input.campusHiringDetails?.freshGraduatesOnly === true
                ? (input.campusHiringDetails?.maxYearsSinceGraduation ?? '')
                : '',
            startType: input.campusHiringDetails?.startType ?? null,
          }
        : {
            freshGraduatesOnly: null,
            maxYearsSinceGraduation: '',
            startType: null,
          },
      views: 0,
      applicationsCount: 0,
    })) as JobDocument;

    await trackSafely({
      eventType: 'job_created',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
    });

    return {
      job: mapEmployerJob(job, {
        category: input.categoryId ? await assertActiveCategory(input.categoryId) : null,
      }),
    };
  }

  async listEmployer(employer: AuthenticatedEmployer, query: EmployerJobQuery) {
    await markExpiredJobsForCompany(employer.companyId);
    // Free / over-quota companies must not keep live Active jobs without a plan slot.
    await enforcePublishedJobQuota(employer.companyId);

    const filter: Record<string, unknown> = {
      employerId: new mongoose.Types.ObjectId(employer.employerId),
      companyId: new mongoose.Types.ObjectId(employer.companyId),
      deletedAt: null,
    };

    if (query.status) {
      filter.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
      Job.countDocuments(filter),
    ]);

    const categoryMap = await loadCategoryMap(
      items
        .map((item) => item.categoryId)
        .filter((id): id is mongoose.Types.ObjectId => Boolean(id)),
    );
    const companyMap = await loadCompanyMap([new mongoose.Types.ObjectId(employer.companyId)]);
    const jobIds = items.map((item) => item._id as mongoose.Types.ObjectId);
    const [activity, hotLeads, databaseMatches] = await Promise.all([
      loadEmployerJobActivity(jobIds),
      countHotLeads(items),
      countDatabaseMatches(items),
    ]);

    return {
      jobs: items.map((item) =>
        mapEmployerJob(item, {
          category: item.categoryId
            ? categoryMap.get(item.categoryId.toString()) ?? null
            : null,
          company: companyMap.get(employer.companyId) ?? null,
          shortlistedCount: activity.shortlisted.get(item._id.toString()) ?? 0,
          hotLeadCount: hotLeads.get(item._id.toString()) ?? 0,
          databaseCandidateCount: databaseMatches.get(item._id.toString()) ?? 0,
        }),
      ),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getEmployerById(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    const [category, company, activity, hotLeads, databaseMatches] = await Promise.all([
      job.categoryId
        ? Category.findById(job.categoryId).select('name slug')
        : Promise.resolve(null),
      Company.findById(job.companyId).select(
        'name slug logo industry companySize headquarters verificationStatus',
      ),
      loadEmployerJobActivity([job._id as mongoose.Types.ObjectId]),
      countHotLeads([job]),
      countDatabaseMatches([job]),
    ]);

    return {
      job: mapEmployerJob(job, {
        category: category
          ? { id: category._id.toString(), name: category.name, slug: category.slug }
          : null,
        shortlistedCount: activity.shortlisted.get(job._id.toString()) ?? 0,
        hotLeadCount: hotLeads.get(job._id.toString()) ?? 0,
        databaseCandidateCount: databaseMatches.get(job._id.toString()) ?? 0,
        company: company
          ? {
              id: company._id.toString(),
              name: company.name,
              slug: company.slug,
              logo: company.logo ?? '',
              industry: company.industry ?? '',
              companySize: company.companySize ?? null,
              headquarters: company.headquarters ?? '',
              verificationStatus: company.verificationStatus,
            }
          : null,
      }),
    };
  }

  async update(employer: AuthenticatedEmployer, id: string, input: JobUpdateInput) {
    await assertCompanyCanPost(employer.companyId);
    const job = await findOwnedJob(id, employer);

    if (['closed', 'expired', 'rejected'].includes(job.status)) {
      throw new AppError('Closed, expired, or rejected jobs cannot be updated', HTTP_STATUS.CONFLICT);
    }

    if (input.categoryId) {
      await assertActiveCategory(input.categoryId);
    }

    let location: LocationSnapshot | null | undefined;
    if (input.locationId) {
      location = await buildLocationSnapshot(input.locationId);
      if (input.officePlaceId === undefined && job.location?.placeId) {
        location = await withOffice(location, job.location.placeId);
      }
    } else if (input.locationId === null) {
      location = null;
    }
    if (input.officePlaceId) {
      const base = location === null ? emptyOfficeLocation() : (location ?? officeFromJob(job));
      location = await withOffice(base, input.officePlaceId);
    } else if (input.officePlaceId === null && location !== null) {
      const base = location ?? officeFromJob(job);
      location = {
        ...base,
        address: '',
        placeId: '',
        latitude: undefined,
        longitude: undefined,
      };
    }

    if (location && (input.locality !== undefined || input.areaId !== undefined)) {
      const cityId =
        location.locationId?.toString() ??
        job.location?.locationId?.toString();
      const areaResolved = await resolveAreaForCity(cityId, input.locality, input.areaId);
      location = {
        ...location,
        area: areaResolved.area || location.area,
        areaId: areaResolved.areaId,
      };
    }

    if (input.deadline && input.deadline.getTime() <= Date.now()) {
      throw new AppError('Deadline must be in the future', HTTP_STATUS.BAD_REQUEST, [
        { path: 'deadline', message: 'Deadline must be in the future' },
      ]);
    }

    const stampedInput = { ...input };
    if (input.title !== undefined || input.titleId !== undefined) {
      const titleStamp = await stampMasterRef({
        kind: 'job_title',
        id: input.titleId ?? job.titleId?.toString(),
        name: input.title ?? job.title,
      });
      stampedInput.title = titleStamp.name || input.title;
      stampedInput.titleId = titleStamp.id;
    }
    if (input.roleName !== undefined || input.roleId !== undefined) {
      const roleStamp = await stampMasterRef({
        kind: 'job_area',
        id: input.roleId ?? job.roleId?.toString(),
        name: input.roleName ?? job.roleName,
      });
      stampedInput.roleName = roleStamp.name || input.roleName || '';
      stampedInput.roleId = roleStamp.id;
    }
    if (input.skills !== undefined || input.skillIds !== undefined) {
      const skillsStamp = await stampMasterList({
        kind: 'skill',
        ids: input.skillIds,
        names: input.skills ?? job.skills,
      });
      stampedInput.skills = skillsStamp.names;
      stampedInput.skillIds = skillsStamp.ids;
    }

    applyEditableFields(job, stampedInput, location === undefined ? undefined : location);

    // Keep slug stable on title changes for SEO URLs.
    await job.save();

    return this.getEmployerById(employer, id);
  }

  async remove(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);

    // Soft-delete to protect future applications / saved jobs / interviews.
    job.deletedAt = new Date();
    if (job.status === 'published' || job.status === 'paused') {
      job.status = 'closed';
    }
    await job.save();

    return {
      deleted: true,
      softDeleted: true,
      id: job._id.toString(),
      status: job.status,
    };
  }

  async publish(employer: AuthenticatedEmployer, id: string) {
    await assertCompanyCanPost(employer.companyId);
    const job = await findOwnedJob(id, employer);

    // Allow activating paused (Not active) jobs as well as draft/pending.
    if (
      !PUBLISH_READY_STATUSES.includes(job.status) &&
      job.status !== 'paused'
    ) {
      throw new AppError(
        `Cannot publish a job with status "${job.status}"`,
        HTTP_STATUS.CONFLICT,
      );
    }

    // Fill common gaps from quick / first-time posts before validation.
    if (job.experienceMin === undefined || job.experienceMin === null) {
      job.experienceMin = 0;
    }
    if (!job.applicationDeadline) {
      job.applicationDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }
    if (!job.categoryId) {
      const fallbackCategory = await Category.findOne({ status: 'active' })
        .sort({ sortOrder: 1, name: 1 })
        .select('_id');
      if (fallbackCategory) {
        job.categoryId = fallbackCategory._id as mongoose.Types.ObjectId;
      }
    }
    if (
      job.location?.locationId &&
      typeof job.location.latitude !== 'number'
    ) {
      try {
        const snap = await buildLocationSnapshot(job.location.locationId.toString());
        job.location.latitude = snap.latitude;
        job.location.longitude = snap.longitude;
        if (!job.location.displayName && snap.displayName) {
          job.location.displayName = snap.displayName;
        }
        if (!job.location.city && snap.city) job.location.city = snap.city;
      } catch {
        /* city taxonomy may lack coordinates */
      }
    }

    assertPublishReady(job);

    const entitlements = await getEmployerEntitlements(employer);
    const packageWallets = await companyUsesPackageWallets(employer.companyId);

    if (!packageWallets && job.status !== 'published' && job.status !== 'paused') {
      if (entitlements.usage.activeJobs >= entitlements.limits.activeJobLimit) {
        throw new AppError(
          'Active job limit reached for your current subscription',
          HTTP_STATUS.FORBIDDEN,
          [
            {
              path: 'subscription',
              message: `activeJobLimit is ${entitlements.limits.activeJobLimit}`,
            },
          ],
        );
      }
    }

    if (job.categoryId) {
      await assertActiveCategory(job.categoryId.toString());
    }
    if (job.location?.locationId) {
      await buildLocationSnapshot(job.location.locationId.toString());
    }

    // B11: no admin moderation gate yet — draft/pending publish directly.
    // Future admin approval can insert draft → pending → published.
    const publishedAt = new Date();
    job.status = 'published';
    job.publishedAt = job.publishedAt ?? publishedAt;
    job.expiresAt = resolveJobExpiresAt({
      publishedAt: job.publishedAt,
      applicationDeadline: job.applicationDeadline,
      jobListingLifetimeDays: entitlements.limits.jobListingLifetimeDays,
    });
    await job.save();

    await trackSafely({
      eventType: 'job_published',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
    });

    void jobAlertService.onJobPublished(job._id).catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : 'unknown error';
      console.error(`[job-alerts] publish hook failed: ${reason}`);
    });

    return this.getEmployerById(employer, id);
  }

  /**
   * Renew an expired job listing. Consumes one jobPostLimit credit and
   * resets listing lifetime from now (Free = 10 days).
   */
  async renew(employer: AuthenticatedEmployer, id: string) {
    await assertCompanyCanPost(employer.companyId);
    await markExpiredJobsForCompany(employer.companyId);
    const job = await findOwnedJob(id, employer);

    if (job.status !== 'expired') {
      throw new AppError(
        'Only expired jobs can be renewed',
        HTTP_STATUS.CONFLICT,
        [{ path: 'status', message: `Current status is "${job.status}"` }],
      );
    }

    assertPublishReady(job);

    const packageWallets = await companyUsesPackageWallets(employer.companyId);
    if (packageWallets) {
      await walletService.debitBucket({
        companyId: employer.companyId,
        bucket: 'jobPosts',
        credits: 1,
        type: 'spend_job_post',
        description: `Renew job ${id}`,
        metadata: { jobId: id },
      });
    }
    const entitlements = await getEmployerEntitlements(employer);
    if (!packageWallets && entitlements.usage.jobsPostedInPeriod >= entitlements.limits.jobPostLimit) {
      throw new AppError(
        'Job post limit reached for your current subscription. Renewing uses one post credit.',
        HTTP_STATUS.FORBIDDEN,
        [
          {
            path: 'subscription',
            message: `jobPostLimit is ${entitlements.limits.jobPostLimit}`,
          },
        ],
      );
    }

    if (entitlements.usage.activeJobs >= entitlements.limits.activeJobLimit) {
      throw new AppError(
        'Active job limit reached for your current subscription',
        HTTP_STATUS.FORBIDDEN,
        [
          {
            path: 'subscription',
            message: `activeJobLimit is ${entitlements.limits.activeJobLimit}`,
          },
        ],
      );
    }

    if (job.categoryId) {
      await assertActiveCategory(job.categoryId.toString());
    }
    if (job.location?.locationId) {
      await buildLocationSnapshot(job.location.locationId.toString());
    }

    const now = new Date();
    const lifetimeDays =
      entitlements.limits.jobListingLifetimeDays > 0
        ? entitlements.limits.jobListingLifetimeDays
        : FREE_ENTITLEMENTS.limits.jobListingLifetimeDays;

    // Extend deadline if it has already passed so renew can go live.
    if (!job.applicationDeadline || job.applicationDeadline.getTime() <= now.getTime()) {
      job.applicationDeadline = new Date(now.getTime() + lifetimeDays * 24 * 60 * 60 * 1000);
    }

    job.status = 'published';
    job.publishedAt = now;
    job.lastRenewedAt = now;
    job.renewalCount = (job.renewalCount ?? 0) + 1;
    job.expiresAt = resolveJobExpiresAt({
      publishedAt: now,
      applicationDeadline: job.applicationDeadline,
      jobListingLifetimeDays: lifetimeDays,
    });
    await job.save();

    await trackSafely({
      eventType: 'job_published',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
      metadata: { source: 'renew', renewalCount: job.renewalCount },
    });

    return this.getEmployerById(employer, id);
  }

  async pause(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    // Published → Not active (temporarily off).
    // Draft/pending → Not active for quick-post / first-time hire (complete but not live yet).
    if (
      job.status !== 'published' &&
      job.status !== 'draft' &&
      job.status !== 'pending'
    ) {
      throw new AppError(
        'Only published, draft, or pending jobs can be moved to Not active',
        HTTP_STATUS.CONFLICT,
      );
    }
    job.status = 'paused';
    await job.save();

    await trackSafely({
      eventType: 'job_paused',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
    });

    return this.getEmployerById(employer, id);
  }

  async resume(employer: AuthenticatedEmployer, id: string) {
    await assertCompanyCanPost(employer.companyId);
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'paused') {
      throw new AppError('Only paused jobs can be resumed', HTTP_STATUS.CONFLICT);
    }
    if (job.applicationDeadline && job.applicationDeadline.getTime() <= Date.now()) {
      throw new AppError('Cannot resume a job past its deadline', HTTP_STATUS.CONFLICT);
    }

    const entitlements = await getEmployerEntitlements(employer);
    const packageWallets = await companyUsesPackageWallets(employer.companyId);
    if (!packageWallets) {
      const publishedCount = await countPublishedJobs(employer.companyId);
      if (publishedCount >= entitlements.limits.activeJobLimit) {
        throw new AppError(
          'Active job limit reached for your current subscription',
          HTTP_STATUS.FORBIDDEN,
          [
            {
              path: 'subscription',
              message: `activeJobLimit is ${entitlements.limits.activeJobLimit}`,
            },
          ],
        );
      }
    }

    job.status = 'published';
    await job.save();

    await trackSafely({
      eventType: 'job_published',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
      metadata: { source: 'resume' },
    });

    return this.getEmployerById(employer, id);
  }

  async close(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused') {
      throw new AppError('Only published or paused jobs can be closed', HTTP_STATUS.CONFLICT);
    }
    job.status = 'closed';
    await job.save();

    await trackSafely({
      eventType: 'job_closed',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
    });

    return this.getEmployerById(employer, id);
  }

  /**
   * Extend a live listing window (and deadline if present) without consuming a renew credit.
   */
  async extend(employer: AuthenticatedEmployer, id: string, daysRaw?: number) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused') {
      throw new AppError(
        'Only published or paused jobs can be extended',
        HTTP_STATUS.CONFLICT,
      );
    }

    const entitlements = await getEmployerEntitlements(employer);
    const defaultDays =
      entitlements.limits.jobListingLifetimeDays > 0
        ? Math.min(entitlements.limits.jobListingLifetimeDays, 30)
        : 7;
    const days =
      typeof daysRaw === 'number' && Number.isFinite(daysRaw)
        ? Math.min(90, Math.max(1, Math.floor(daysRaw)))
        : defaultDays;

    const now = new Date();
    const baseExpiry =
      job.expiresAt && job.expiresAt.getTime() > now.getTime() ? job.expiresAt : now;
    job.expiresAt = addDays(baseExpiry, days);

    if (job.applicationDeadline) {
      const baseDeadline =
        job.applicationDeadline.getTime() > now.getTime()
          ? job.applicationDeadline
          : now;
      job.applicationDeadline = addDays(baseDeadline, days);
    }

    job.expiryReminderSentAt = undefined;
    await job.save();

    return this.getEmployerById(employer, id);
  }

  /** Mark a live job expired early (stops public visibility without soft-delete). */
  async expire(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused') {
      throw new AppError(
        'Only published or paused jobs can be expired',
        HTTP_STATUS.CONFLICT,
      );
    }
    job.status = 'expired';
    job.expiresAt = new Date();
    await job.save();
    return this.getEmployerById(employer, id);
  }

  /**
   * Republish: resume paused jobs, or renew expired jobs (one post credit).
   */
  async republish(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    if (job.status === 'paused') {
      return this.resume(employer, id);
    }
    if (job.status === 'expired') {
      return this.renew(employer, id);
    }
    throw new AppError(
      'Only paused or expired jobs can be republished',
      HTTP_STATUS.CONFLICT,
      [{ path: 'status', message: `Current status is "${job.status}"` }],
    );
  }

  /**
   * Spend one plan job-boost credit, mark the listing boosted, and refresh visibility.
   * WorkIndia-style: re-boost only allowed 24 hours after the last featuredAt.
   */
  async boost(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused') {
      throw new AppError('Only live jobs can be boosted', HTTP_STATUS.CONFLICT);
    }

    const BOOST_COOLDOWN_MS = 24 * 60 * 60 * 1000;
    if (job.featured && job.featuredAt) {
      const elapsed = Date.now() - new Date(job.featuredAt).getTime();
      if (Number.isFinite(elapsed) && elapsed < BOOST_COOLDOWN_MS) {
        const hoursLeft = Math.max(1, Math.ceil((BOOST_COOLDOWN_MS - elapsed) / (60 * 60 * 1000)));
        throw new AppError(
          `You can boost this job again after 24 hours. Try again in about ${hoursLeft} hour${hoursLeft === 1 ? '' : 's'}.`,
          HTTP_STATUS.CONFLICT,
        );
      }
    }

    const entitlements = await getEmployerEntitlements(employer);
    const limit = entitlements.limits.featuredJobLimit ?? 0;
    const used = entitlements.usage.boostsUsed ?? 0;
    if (limit <= 0 || used >= limit) {
      throw new AppError(
        limit <= 0
          ? 'Your plan does not include job boosts. Upgrade to boost this job.'
          : `Job boosts used up (${used}/${limit}). Upgrade your plan for more boosts.`,
        HTTP_STATUS.FORBIDDEN,
      );
    }

    const turningOn = !job.featured;
    job.boostCharges = (job.boostCharges ?? 0) + 1;
    job.featured = true;
    job.featuredAt = new Date();
    if (turningOn) {
      job.set('boostBaseline', {
        views: job.views ?? 0,
        applicationsCount: job.applicationsCount ?? 0,
        capturedAt: new Date(),
      });
    }
    await job.save();

    const detail = await this.getEmployerById(employer, id);
    return {
      ...detail,
      boostsUsed: used + 1,
      boostsLimit: limit,
    };
  }

  async setFeatured(employer: AuthenticatedEmployer, id: string, featured: boolean) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused') {
      throw new AppError(
        'Only published or paused jobs can be featured',
        HTTP_STATUS.CONFLICT,
      );
    }

    if (featured) {
      const entitlements = await getEmployerEntitlements(employer);
      const featuredCount = await Job.countDocuments({
        companyId: new mongoose.Types.ObjectId(employer.companyId),
        deletedAt: null,
        featured: true,
        status: { $in: ['published', 'paused'] },
        _id: { $ne: job._id },
      });
      const limit = entitlements.limits.featuredJobLimit ?? 0;
      const planOk = canFeatureJob(entitlements) && (limit <= 0 || featuredCount < limit);

      if (!planOk && !job.featured) {
        // Pay with wallet credits when plan featured slots are unavailable (sheet 355).
        const costs = await resolveCreditCosts();
        await walletService.debit({
          companyId: employer.companyId,
          credits: costs.featuredJob,
          type: 'spend_featured',
          description: `Featured job ${id}`,
          metadata: { jobId: id },
        });
      }
    }

    const turningOn = featured && !job.featured;
    job.featured = featured;
    if (turningOn) {
      job.featuredAt = new Date();
      job.set('boostBaseline', {
        views: job.views ?? 0,
        applicationsCount: job.applicationsCount ?? 0,
        capturedAt: new Date(),
      });
    } else if (!featured) {
      job.featuredAt = null;
    }
    await job.save();

    if (turningOn && job.status === 'published') {
      await trackSafely({
        eventType: 'job_featured',
        userId: employer.userId,
        actorRole: 'employer',
        entityType: 'job',
        entityId: job._id,
        jobId: job._id,
        companyId: job.companyId,
        employerId: job.employerId,
        metadata: { featured: true, urgent: Boolean(job.urgent) },
      });
      try {
        await jobAlertService.recordBoostMatchNotifications(job._id);
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'unknown error';
        console.error(`[job-alerts] boost match notify failed: ${reason}`);
      }
      void jobAlertService.onJobHotFlagged(job._id).catch(() => undefined);
    }

    return this.getEmployerById(employer, id);
  }

  async setUrgent(employer: AuthenticatedEmployer, id: string, urgent: boolean) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published' && job.status !== 'paused' && job.status !== 'draft') {
      throw new AppError(
        'Urgent flag can only be set on draft, published, or paused jobs',
        HTTP_STATUS.CONFLICT,
      );
    }
    const turningOn = urgent && !job.urgent;
    job.urgent = urgent;
    await job.save();

    if (turningOn && job.status === 'published') {
      void jobAlertService.onJobHotFlagged(job._id).catch(() => undefined);
    }

    return this.getEmployerById(employer, id);
  }

  /**
   * Boost & Featured (318–319): notify matching candidates about a featured/urgent job.
   */
  async notifyBoostMatches(
    employer: AuthenticatedEmployer,
    id: string,
    opts: { minScore?: number; limit?: number } = {},
  ) {
    const job = await findOwnedJob(id, employer);
    if (job.status !== 'published') {
      throw new AppError('Only published jobs can notify matching candidates', HTTP_STATUS.CONFLICT);
    }
    if (!job.featured && !job.urgent) {
      throw new AppError(
        'Mark the job as featured or urgent before sending a boost notify',
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    if (await companyUsesPackageWallets(employer.companyId)) {
      await walletService.debitBucket({
        companyId: employer.companyId,
        bucket: 'boosts',
        credits: 1,
        type: 'spend_boost',
        description: `Boost for job ${id}`,
        metadata: { jobId: id },
      });
    } else {
      const costs = await resolveCreditCosts();
      await walletService.debit({
        companyId: employer.companyId,
        credits: costs.boostNotify,
        type: 'spend_boost',
        description: `Boost notify for job ${id}`,
        metadata: { jobId: id },
      });
    }

    const result = await jobAlertService.notifyMatchingCandidatesForBoost(job._id, {
      minScore: opts.minScore ?? 60,
      limit: opts.limit ?? 40,
    });

    job.boostNotifySentAt = new Date();
    job.boostNotifyCount = (job.boostNotifyCount ?? 0) + result.sent;
    await job.save();

    return {
      jobId: job._id.toString(),
      sent: result.sent,
      scanned: result.scanned,
      boostNotifySentAt: job.boostNotifySentAt.toISOString(),
      boostNotifyCount: job.boostNotifyCount,
    };
  }

  /** Boost performance since featuredAt (320). */
  async getBoostStats(employer: AuthenticatedEmployer, id: string) {
    const job = await findOwnedJob(id, employer);
    const baseline = job.boostBaseline as
      | { views?: number; applicationsCount?: number; capturedAt?: Date | null }
      | undefined;
    const baseViews = baseline?.views ?? 0;
    const baseApps = baseline?.applicationsCount ?? 0;
    const views = job.views ?? 0;
    const applications = job.applicationsCount ?? 0;

    return {
      jobId: job._id.toString(),
      featured: Boolean(job.featured),
      urgent: Boolean(job.urgent),
      featuredAt: job.featuredAt ?? null,
      boostNotifySentAt: job.boostNotifySentAt ?? null,
      boostNotifyCount: job.boostNotifyCount ?? 0,
      baseline: {
        views: baseViews,
        applicationsCount: baseApps,
        capturedAt: baseline?.capturedAt ?? null,
      },
      current: {
        views,
        applicationsCount: applications,
      },
      delta: {
        views: Math.max(0, views - baseViews),
        applicationsCount: Math.max(0, applications - baseApps),
      },
    };
  }

  /** Clone an owned job into a new draft (does not copy metrics / lifecycle). */
  async duplicate(employer: AuthenticatedEmployer, id: string) {
    await assertCompanyCanPost(employer.companyId);
    const source = await findOwnedJob(id, employer);

    const packageWallets = await companyUsesPackageWallets(employer.companyId);
    if (packageWallets) {
      await walletService.debitBucket({
        companyId: employer.companyId,
        bucket: 'jobPosts',
        credits: 1,
        type: 'spend_job_post',
        description: `Duplicate job ${id}`,
        metadata: { jobId: id },
      });
    } else {
      const entitlements = await getEmployerEntitlements(employer);
      if (entitlements.usage.jobsPostedInPeriod >= entitlements.limits.jobPostLimit) {
        throw new AppError(
          'Job post limit reached for your current subscription',
          HTTP_STATUS.FORBIDDEN,
          [
            {
              path: 'subscription',
              message: `jobPostLimit is ${entitlements.limits.jobPostLimit}`,
            },
          ],
        );
      }
    }

    const title = `${source.title} — Copy`.slice(0, 200);
    const slug = await uniqueJobSlug(title);
    const job = (await Job.create({
      companyId: source.companyId,
      employerId: new mongoose.Types.ObjectId(employer.employerId),
      title,
      slug,
      description: source.description,
      videoJd: '',
      responsibilities: source.responsibilities ?? [],
      requirements: source.requirements ?? [],
      skills: source.skills ?? [],
      categoryId: source.categoryId,
      location: source.location ?? {},
      workMode: source.workMode,
      employmentType: source.employmentType,
      experienceMin: source.experienceMin ?? 0,
      experienceMax: source.experienceMax,
      salaryMin: source.salaryMin,
      salaryMax: source.salaryMax,
      salaryPeriod: source.salaryPeriod ?? 'monthly',
      openings: source.openings ?? 1,
      education: source.education ?? '',
      shift: source.shift,
      workingDays: source.workingDays ?? [],
      workingHours: source.workingHours ?? '',
      genderPreference: source.genderPreference ?? 'any',
      benefits: source.benefits ?? [],
      incentives: Boolean(source.incentives),
      interviewProcess: source.interviewProcess ?? '',
      applicationDeadline: source.applicationDeadline,
      applicationMethod: source.applicationMethod ?? 'platform',
      status: 'draft',
      featured: false,
      urgent: Boolean(source.urgent),
      views: 0,
      applicationsCount: 0,
    } as never)) as JobDocument;

    await trackSafely({
      eventType: 'job_created',
      userId: employer.userId,
      actorRole: 'employer',
      entityType: 'job',
      entityId: job._id,
      jobId: job._id,
      companyId: job.companyId,
      employerId: job.employerId,
      categoryId: job.categoryId,
      locationId: job.location?.locationId,
      metadata: { source: 'duplicate', fromJobId: source._id.toString() },
    });

    return this.getEmployerById(employer, job._id.toString());
  }

  async listPublic(query: PublicJobQuery) {
    const limit = await settingsService.clampPublicJobPageSize(query.limit);
    const page = query.page;
    const now = new Date();

    const companyFilter: Record<string, unknown> = {
      status: 'active',
      verificationStatus: { $ne: 'rejected' },
    };
    if (query.verified === true) {
      companyFilter.verificationStatus = 'verified';
    }
    if (query.industry?.trim()) {
      companyFilter.industry = {
        $regex: query.industry.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      };
    }
    if (query.companyId) {
      companyFilter._id = new mongoose.Types.ObjectId(query.companyId);
    } else if (query.companySlug?.trim()) {
      const slugOrName = query.companySlug.trim().toLowerCase();
      companyFilter.$or = [
        { slug: slugOrName },
        { name: { $regex: `^${slugOrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
      ];
    }

    const publicCompanies = await Company.find(companyFilter).select('_id');
    const companyIds = publicCompanies.map((company) => company._id);
    if (companyIds.length === 0) {
      return {
        jobs: [],
        pagination: { page, limit, total: 0, totalPages: 1 },
        meta: { sort: query.sort, q: query.q ?? null },
      };
    }

    const resolvedCategoryId = await resolveActiveCategoryId(query.categoryId, query.category);
    const resolvedLocationIds = await resolveActiveLocationIds(query.locationId, query.location);

    const keywordRaw = query.q?.trim();
    const keywordFilter =
      keywordRaw && sanitizeTextSearch(keywordRaw)
        ? buildKeywordFilter(keywordRaw)
        : null;
    const hasKeyword = Boolean(keywordFilter);

    const fresherResolved = resolveFresherMode(query.fresherMode, {
      experienceMin: query.experienceMin,
      experienceMax: query.experienceMax,
      employmentType: query.employmentType,
      education: query.education,
    });
    const experienceMin =
      fresherResolved.experienceMin !== undefined
        ? fresherResolved.experienceMin
        : query.experienceMin;
    const experienceMax =
      fresherResolved.experienceMax !== undefined
        ? fresherResolved.experienceMax
        : query.experienceMax;
    const employmentType =
      fresherResolved.employmentType ?? query.employmentType;
    const educationLevels = fresherResolved.education ?? query.education;

    const filter = mergeFilters(
      buildPublicVisibilityFilter(companyIds, now),
      keywordFilter,
      resolvedCategoryId ? { categoryId: resolvedCategoryId } : null,
      resolvedLocationIds
        ? { 'location.locationId': { $in: resolvedLocationIds } }
        : null,
      query.workMode ? { workMode: query.workMode } : null,
      employmentType ? { employmentType } : null,
      buildExperienceOverlapFilter(experienceMin, experienceMax),
      buildSalaryOverlapFilter(query.salaryMin, query.salaryMax),
      query.featured === undefined ? null : { featured: query.featured },
      query.urgent === undefined ? null : { urgent: query.urgent },
      query.campusHiring === undefined ? null : { campusHiring: query.campusHiring },
      buildEducationFilter(educationLevels),
      buildSkillsFilter(query.skills),
      buildPostedWithinFilter(query.postedWithinDays, now),
      query.shift ? { shift: query.shift } : null,
      buildWorkingDaysFilter(query.workingDays),
      query.easyApply === true ? { applicationMethod: 'platform' } : null,
      query.easyApply === false
        ? { applicationMethod: { $ne: 'platform' } }
        : null,
      fresherResolved.extraFilter ?? null,
      buildGenderPreferenceFilter(query.genderPreference),
    );

    const sort = resolvePublicSort(query.sort, hasKeyword);
    const skip = (page - 1) * limit;
    const resolvedOrigin = resolveSearchOrigin({ lat: query.lat, lng: query.lng });
    const origin = { latitude: resolvedOrigin.latitude, longitude: resolvedOrigin.longitude };
    const hasClientOrigin = !resolvedOrigin.isDefault;
    const useGeoPool =
      hasClientOrigin && (query.sort === 'nearest' || query.radiusKm !== undefined);

    let items;
    let total: number;

    if (useGeoPool && origin) {
      const pool = await Job.find(filter).limit(500);
      let ranked = pool.map((item) => {
        const distance =
          typeof item.location?.latitude === 'number' &&
          typeof item.location.longitude === 'number'
            ? haversineKm(origin, {
                latitude: item.location.latitude,
                longitude: item.location.longitude,
              })
            : Number.POSITIVE_INFINITY;
        return { item, distance };
      });

      if (query.radiusKm !== undefined) {
        ranked = ranked.filter((row) => row.distance <= query.radiusKm!);
      }

      if (query.sort === 'nearest') {
        ranked.sort((left, right) => left.distance - right.distance);
      } else {
        // Keep DB sort order approximately by publishedAt when radius-only.
        ranked.sort((left, right) => {
          const a = left.item.publishedAt?.getTime() ?? 0;
          const b = right.item.publishedAt?.getTime() ?? 0;
          return b - a;
        });
      }

      total = ranked.length;
      items = ranked.slice(skip, skip + limit).map((row) => row.item);
    } else {
      let findQuery = Job.find(filter).sort(sort).skip(skip).limit(limit);
      if (hasKeyword && query.sort === 'relevance') {
        findQuery = findQuery.select({ score: { $meta: 'textScore' } });
      }
      items = await findQuery;
      total = await Job.countDocuments(filter);
    }

    const categoryMap = await loadCategoryMap(
      items
        .map((item) => item.categoryId)
        .filter((id): id is mongoose.Types.ObjectId => Boolean(id)),
    );
    const companyMap = await loadCompanyMap(items.map((item) => item.companyId));
    const locationMap = await loadLocationSummaryMap(
      items
        .map((item) => item.location?.locationId)
        .filter((id): id is mongoose.Types.ObjectId => Boolean(id)),
    );

    return {
      jobs: items.map((item) =>
        mapPublicJobSummary(item, {
          category: item.categoryId
            ? categoryMap.get(item.categoryId.toString()) ?? null
            : null,
          company: companyMap.get(item.companyId.toString()) ?? null,
          location: toLocationSummary(item, locationMap),
          distanceKm:
            typeof item.location?.latitude === 'number' &&
            typeof item.location.longitude === 'number'
              ? haversineKm(origin, {
                  latitude: item.location.latitude,
                  longitude: item.location.longitude,
                })
              : null,
          contactPhone: item.contactPhone || companyMap.get(item.companyId.toString())?.contactPhone,
          contactWhatsapp:
            item.contactWhatsapp || companyMap.get(item.companyId.toString())?.contactWhatsapp,
        }),
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      meta: {
        sort: query.sort,
        q: query.q ?? null,
        origin: {
          latitude: origin.latitude,
          longitude: origin.longitude,
          city: hasClientOrigin ? undefined : DELHI_ORIGIN.city,
          default: resolvedOrigin.isDefault,
        },
      },
    };
  }

  async getPublicBySlug(
    slug: string,
    geo?: { lat?: number; lng?: number },
  ) {
    // Include closed / expired / paused so deep links can show “no longer available”
    // instead of a hard 404 — but those must not appear in listPublic.
    const job = (await Job.findOne({
      slug: slug.trim().toLowerCase(),
      status: { $in: ['published', 'closed', 'paused', 'expired'] },
      deletedAt: null,
    })) as JobDocument | null;

    if (!job) {
      throw new AppError('Job not found', HTTP_STATUS.NOT_FOUND);
    }

    const company = await Company.findById(job.companyId);
    if (!company || !isCompanyPubliclyVisible(company)) {
      throw new AppError('Job not found', HTTP_STATUS.NOT_FOUND);
    }

    const acceptingApplications = isJobPubliclyVisible(job, company);
    if (acceptingApplications) {
      await Job.updateOne({ _id: job._id }, { $inc: { views: 1 } });
      job.views = (job.views ?? 0) + 1;

      await trackSafely({
        eventType: 'job_view',
        actorRole: 'anonymous',
        entityType: 'job',
        entityId: job._id,
        jobId: job._id,
        companyId: job.companyId,
        employerId: job.employerId,
        categoryId: job.categoryId,
        locationId: job.location?.locationId,
        metadata: { source: 'public_job_detail' },
      });
    }

    const category = job.categoryId
      ? await Category.findById(job.categoryId).select('name slug')
      : null;

    const contactPhone =
      (job.contactPhone?.trim() || company.contactPhone?.trim() || '');
    const contactWhatsapp =
      (job.contactWhatsapp?.trim() || company.contactWhatsapp?.trim() || contactPhone);
    const resolvedOrigin = resolveSearchOrigin({ lat: geo?.lat, lng: geo?.lng });
    const origin = { latitude: resolvedOrigin.latitude, longitude: resolvedOrigin.longitude };
    const distanceKm =
      typeof job.location?.latitude === 'number' &&
      typeof job.location.longitude === 'number'
        ? haversineKm(origin, {
            latitude: job.location.latitude,
            longitude: job.location.longitude,
          })
        : null;

    return {
      job: mapPublicJob(job, {
        category: category
          ? { id: category._id.toString(), name: category.name, slug: category.slug }
          : null,
        company: {
          id: company._id.toString(),
          name: company.name,
          slug: company.slug,
          logo: company.logo ?? '',
          industry: company.industry ?? '',
          companySize: company.companySize ?? null,
          headquarters: company.headquarters ?? '',
          verificationStatus: company.verificationStatus,
          contactPhone: contactPhone || undefined,
          contactWhatsapp: contactWhatsapp || undefined,
        },
        contactPhone: contactPhone || undefined,
        contactWhatsapp: contactWhatsapp || undefined,
        distanceKm,
      }),
    };
  }
}

export const jobService = new JobService();
