import { Candidate, type ICandidate } from '../models/Candidate';
import { placesService } from './places.service';
import { User } from '../models/User';
import { HTTP_STATUS } from '../constants';
import { AppError } from '../utils/AppError';
import { dateFromNoticeDays, noticeDaysUntil } from '../utils/availability';
import {
  deriveTotalExperienceYears,
  getCandidateProfileCompletionDetails,
} from '../utils/candidateProfileCompletion';
import {
  mapCandidateProfileResponse,
  mapResumeMetadata,
} from '../utils/candidateProfileMapper';
import { stampEducationEntry, stampMasterList, stampMasterRef } from '../utils/masterRefs';
import type {
  CandidateProfileUpdateInput,
  CertificationCreateInput,
  CertificationUpdateInput,
  EducationCreateInput,
  EducationUpdateInput,
  ExperienceCreateInput,
  ExperienceUpdateInput,
  SkillCreateInput,
} from '../validators/candidateProfile.validator';
import mongoose from 'mongoose';

async function loadOwnedProfile(userId: string) {
  const [user, candidate] = await Promise.all([
    User.findById(userId).select('name email phone role avatar status deletedAt'),
    Candidate.findOne({ userId }),
  ]);

  if (!user || user.role !== 'candidate' || user.deletedAt) {
    throw new AppError('Candidate not found', HTTP_STATUS.NOT_FOUND);
  }

  if (user.status !== 'active') {
    throw new AppError('Candidate access denied', HTTP_STATUS.FORBIDDEN);
  }

  if (!candidate) {
    throw new AppError('Candidate profile not found', HTTP_STATUS.NOT_FOUND);
  }

  return { user, candidate };
}

function applyCompletion(
  user: { name?: string | null; phone?: string | null; avatar?: string | null },
  candidate: ICandidate & { profileCompletion?: number | null },
) {
  const details = getCandidateProfileCompletionDetails(
    { name: user.name, phone: user.phone, avatar: user.avatar },
    candidate,
  );
  candidate.profileCompletion = details.percentage;
  return details;
}

function findSubdocById<T extends { _id?: { toString(): string } }>(
  items: T[],
  id: string,
): T | undefined {
  return items.find((item) => item._id?.toString() === id);
}

function sumBoostCoinsUsed(candidate: {
  get(path: string): unknown;
}): number {
  const purchases = candidate.get('boostPurchases');
  if (!Array.isArray(purchases)) return 0;
  return purchases.reduce((sum, item) => {
    const row = item as { coinsUsed?: number };
    return sum + (Number(row.coinsUsed) || 0);
  }, 0);
}

function mapBoostPurchase(raw: Record<string, unknown> | null | undefined) {
  if (!raw) return null;
  const until = raw.until ? new Date(raw.until as string | Date) : null;
  const paidAt = raw.paidAt ? new Date(raw.paidAt as string | Date) : new Date();
  return {
    id: String(raw.purchaseId ?? ''),
    kind: raw.kind === 'credits' ? 'credits' : 'boost',
    planName: String(raw.planName ?? ''),
    variantLabel: String(raw.variantLabel ?? ''),
    months: Number(raw.months ?? 0),
    days: Number(raw.days ?? 0),
    amount: Number(raw.amount ?? 0),
    coinsUsed: Number(raw.coinsUsed ?? 0),
    coinsAdded: Number(raw.coinsAdded ?? 0),
    paidAt: Number.isNaN(paidAt.getTime()) ? new Date().toISOString() : paidAt.toISOString(),
    until:
      until && !Number.isNaN(until.getTime()) ? until.toISOString() : null,
  };
}

function mapBoostWallet(candidate: {
  get(path: string): unknown;
}) {
  const bought = Number(candidate.get('boostCoinsBought') ?? 0);
  const spent = sumBoostCoinsUsed(candidate);
  const purchases = Array.isArray(candidate.get('boostPurchases'))
    ? (candidate.get('boostPurchases') as Record<string, unknown>[])
    : [];
  const until = candidate.get('profileBoostUntil') as Date | null | undefined;
  return {
    boughtCoins: bought,
    spentCoins: spent,
    coinBalance: Math.max(0, bought - spent),
    profileBoostUntil:
      until && new Date(until).getTime() > Date.now()
        ? new Date(until).toISOString()
        : null,
    profileBoostPlan: String(candidate.get('profileBoostPlan') ?? ''),
    profileBoosted: Boolean(until && new Date(until).getTime() > Date.now()),
    purchases: purchases.map((item) => mapBoostPurchase(item)).filter(Boolean),
  };
}

export class CandidateProfileService {
  async activateDemoBoost(
    userId: string,
    months: number,
    planName: string,
    days = 0,
    meta?: {
      purchaseId?: string;
      variantLabel?: string;
      amount?: number;
      coinsUsed?: number;
    },
  ) {
    const { candidate } = await loadOwnedProfile(userId);
    const daySpan = Math.round(days || 0);
    const span =
      daySpan > 0
        ? Math.max(1, Math.min(90, daySpan))
        : Math.max(1, Math.min(24, Math.round(months || 1))) * 30;
    const until = new Date();
    const current = candidate.get('profileBoostUntil') as Date | null | undefined;
    const start =
      current && new Date(current).getTime() > Date.now() ? new Date(current) : until;
    start.setDate(start.getDate() + span);
    candidate.set('profileBoostUntil', start);
    candidate.set('profileBoostPlan', planName.slice(0, 120));

    // coinsUsed may include referral coins (tracked on the frontend wallet) —
    // record the spend in history; bought-coin balance is still source of truth for Credit packs.
    const coinsUsed = Math.max(0, Math.round(meta?.coinsUsed ?? 0));

    const purchases = Array.isArray(candidate.get('boostPurchases'))
      ? ([...(candidate.get('boostPurchases') as object[])] as Record<string, unknown>[])
      : [];
    purchases.unshift({
      purchaseId: (meta?.purchaseId || `boost-${Date.now()}`).slice(0, 80),
      kind: 'boost',
      planName: planName.slice(0, 120),
      variantLabel: String(meta?.variantLabel ?? '').slice(0, 120),
      months: daySpan > 0 ? 0 : Math.max(1, Math.min(24, Math.round(months || 1))),
      days: span,
      amount: Math.max(0, Math.round(meta?.amount ?? 0)),
      coinsUsed,
      coinsAdded: 0,
      paidAt: new Date(),
      until: start,
    });
    candidate.set('boostPurchases', purchases.slice(0, 50));
    await candidate.save();
    return {
      boosted: true,
      profileBoostUntil: start.toISOString(),
      planName,
      months: daySpan > 0 ? 0 : Math.max(1, Math.min(24, Math.round(months || 1))),
      days: span,
      purchase: mapBoostPurchase(purchases[0]),
      wallet: mapBoostWallet(candidate),
    };
  }

  async purchaseBoostCredits(
    userId: string,
    input: {
      coins: number;
      amount?: number;
      planName?: string;
      variantLabel?: string;
      purchaseId?: string;
    },
  ) {
    const { candidate } = await loadOwnedProfile(userId);
    const coins = Math.max(0, Math.round(input.coins || 0));
    if (coins < 1) {
      throw new AppError('Coins must be at least 1', HTTP_STATUS.BAD_REQUEST, [
        { path: 'coins', message: 'Coins must be at least 1' },
      ]);
    }
    const bought = Number(candidate.get('boostCoinsBought') ?? 0) + coins;
    candidate.set('boostCoinsBought', bought);

    const purchases = Array.isArray(candidate.get('boostPurchases'))
      ? ([...(candidate.get('boostPurchases') as object[])] as Record<string, unknown>[])
      : [];
    purchases.unshift({
      purchaseId: (input.purchaseId || `credits-${Date.now()}`).slice(0, 80),
      kind: 'credits',
      planName: String(input.planName || 'JobEver Credit').slice(0, 120),
      variantLabel: String(input.variantLabel || `${coins} coins`).slice(0, 120),
      months: 0,
      days: 0,
      amount: Math.max(0, Math.round(input.amount ?? 0)),
      coinsUsed: 0,
      coinsAdded: coins,
      paidAt: new Date(),
      until: null,
    });
    candidate.set('boostPurchases', purchases.slice(0, 50));
    await candidate.save();
    return {
      coinsAdded: coins,
      boostCoinsBought: bought,
      purchase: mapBoostPurchase(purchases[0]),
      wallet: mapBoostWallet(candidate),
    };
  }

  async getBoostWallet(userId: string) {
    const { candidate } = await loadOwnedProfile(userId);
    return mapBoostWallet(candidate);
  }

  async getOwnProfile(userId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const previous = candidate.profileCompletion ?? 0;
    const details = applyCompletion(user, candidate);
    if (previous !== details.percentage) {
      await candidate.save();
    }
    return mapCandidateProfileResponse(user, candidate, details);
  }

  async getCompletion(userId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const previous = candidate.profileCompletion ?? 0;
    const details = applyCompletion(user, candidate);
    if (previous !== details.percentage) {
      await candidate.save();
    }
    return {
      percentage: details.percentage,
      completedSections: details.completedSections,
      missingSections: details.missingSections,
      missingFields: details.missingFields,
      sections: details.sections,
    };
  }

  async updateOwnProfile(userId: string, input: CandidateProfileUpdateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);

    if (input.phone && input.phone !== user.phone) {
      const phoneOwner = await User.findOne({
        phone: input.phone,
        _id: { $ne: user._id },
      }).select('_id');

      if (phoneOwner) {
        throw new AppError('An account with this phone already exists', HTTP_STATUS.CONFLICT);
      }
    }

    if (input.email && input.email !== user.email) {
      const emailOwner = await User.findOne({
        email: input.email,
        _id: { $ne: user._id },
      }).select('_id');

      if (emailOwner) {
        throw new AppError('An account with this email already exists', HTTP_STATUS.CONFLICT);
      }
    }

    if (input.name !== undefined) {
      user.name = input.name;
    }
    if (input.email !== undefined) {
      user.email = input.email;
    }
    if (input.phone !== undefined) {
      user.phone = input.phone;
    }
    if (input.avatar !== undefined) {
      user.avatar = input.avatar;
    }

    if (input.locationPlaceId) {
      const place = await placesService.resolve(input.locationPlaceId);
      candidate.currentLocation = place.address;
      candidate.placeId = place.placeId;
      candidate.latitude = place.latitude;
      candidate.longitude = place.longitude;
    }

    /** Fresher option: clear experience path so profile completion stays consistent. */
    if (input.isFresher === true) {
      candidate.workExperience = [] as unknown as typeof candidate.workExperience;
      candidate.totalExperience = 0;
      candidate.currentJobTitle = '';
      candidate.currentCompany = '';
      if (input.employmentStatus === undefined) {
        candidate.employmentStatus = 'looking';
      }
    }

    const candidateFields: Array<keyof CandidateProfileUpdateInput> = [
      'headline',
      'bio',
      'profilePhoto',
      'dateOfBirth',
      'gender',
      'currentLocation',
      'preferredLocations',
      'preferredRoles',
      'preferredCategories',
      'preferredJobTypes',
      'preferredWorkModes',
      'preferredWorkingDays',
      'preferredShifts',
      'currentJobTitle',
      'currentCompany',
      'totalExperience',
      'currentSalary',
      'expectedSalary',
      'noticePeriod',
      'openToWork',
      'employmentStatus',
      'skills',
      'education',
      'workExperience',
      'certifications',
      'languages',
      'portfolio',
      'socialLinks',
      'profileVisibility',
      'allowEmployerContact',
      'resumeVisibleToEmployers',
      'useActivityForRecommendations',
      'notificationPreferences',
      'resume',
    ];

    for (const field of candidateFields) {
      if (input[field] === undefined) {
        continue;
      }

      if (field === 'currentLocation') {
        if (input.locationPlaceId) {
          continue;
        }
        candidate.currentLocation = input.currentLocation ?? '';
        candidate.placeId = '';
        candidate.set('latitude', undefined);
        candidate.set('longitude', undefined);
        continue;
      }

      if (field === 'workExperience' && Array.isArray(input.workExperience)) {
        if (input.isFresher === true) {
          continue;
        }
        candidate.workExperience = input.workExperience.map((item) => ({
          ...item,
          endDate: item.isCurrent ? undefined : item.endDate ?? undefined,
        })) as typeof candidate.workExperience;
        candidate.totalExperience = deriveTotalExperienceYears(candidate.workExperience);
        continue;
      }

      if (field === 'education' && Array.isArray(input.education)) {
        const stamped = [];
        for (const item of input.education) {
          stamped.push(await stampEducationEntry(item));
        }
        candidate.education = stamped.map((item) => ({
          ...item,
          degreeId: item.degreeId
            ? new mongoose.Types.ObjectId(item.degreeId)
            : undefined,
          fieldOfStudyId: item.fieldOfStudyId
            ? new mongoose.Types.ObjectId(item.fieldOfStudyId)
            : undefined,
          institutionId: item.institutionId
            ? new mongoose.Types.ObjectId(item.institutionId)
            : undefined,
        })) as typeof candidate.education;
        continue;
      }

      if (field === 'skills' && Array.isArray(input.skills)) {
        const stamped = await stampMasterList({
          kind: 'skill',
          ids: input.skillIds,
          names: input.skills,
        });
        candidate.skills = stamped.names;
        candidate.skillIds = stamped.ids.map((id) => new mongoose.Types.ObjectId(id));
        continue;
      }

      if (field === 'preferredRoles' && Array.isArray(input.preferredRoles)) {
        const stamped = await stampMasterList({
          kind: 'job_role',
          ids: input.preferredRoleIds,
          names: input.preferredRoles,
        });
        candidate.preferredRoles = stamped.names;
        candidate.preferredRoleIds = stamped.ids.map((id) => new mongoose.Types.ObjectId(id));
        continue;
      }

      if (field === 'totalExperience' && input.isFresher === true) {
        continue;
      }

      if (field === 'socialLinks' && input.socialLinks) {
        candidate.socialLinks = {
          linkedin: input.socialLinks.linkedin ?? candidate.socialLinks?.linkedin ?? '',
          twitter: input.socialLinks.twitter ?? candidate.socialLinks?.twitter ?? '',
          facebook: input.socialLinks.facebook ?? candidate.socialLinks?.facebook ?? '',
          instagram: input.socialLinks.instagram ?? candidate.socialLinks?.instagram ?? '',
          github: input.socialLinks.github ?? candidate.socialLinks?.github ?? '',
          website: input.socialLinks.website ?? candidate.socialLinks?.website ?? '',
        };
        continue;
      }

      if (field === 'notificationPreferences' && input.notificationPreferences) {
        const current = (candidate.notificationPreferences ?? {}) as {
          jobRecommendations?: boolean;
          applicationUpdates?: boolean;
          interviewUpdates?: boolean;
          savedJobAlerts?: boolean;
          jobAlerts?: boolean;
          platformUpdates?: boolean;
        };
        const next = input.notificationPreferences;
        candidate.notificationPreferences = {
          jobRecommendations:
            next.jobRecommendations ?? current.jobRecommendations ?? true,
          applicationUpdates:
            next.applicationUpdates ?? current.applicationUpdates ?? true,
          interviewUpdates: next.interviewUpdates ?? current.interviewUpdates ?? true,
          savedJobAlerts: next.savedJobAlerts ?? current.savedJobAlerts ?? true,
          jobAlerts: next.jobAlerts ?? current.jobAlerts ?? true,
          platformUpdates: next.platformUpdates ?? current.platformUpdates ?? false,
        };
        continue;
      }

      if (field === 'expectedSalary') {
        candidate.expectedSalary = input.expectedSalary ?? undefined;
        continue;
      }

      if (field === 'currentSalary') {
        candidate.currentSalary = input.currentSalary ?? undefined;
        continue;
      }

      if (field === 'dateOfBirth') {
        candidate.dateOfBirth = input.dateOfBirth ?? undefined;
        continue;
      }

      (candidate as unknown as Record<string, unknown>)[field] = input[field];
    }

    if (input.availableFrom) {
      candidate.availableFrom = input.availableFrom;
      candidate.noticePeriod = noticeDaysUntil(input.availableFrom);
    } else if (input.availableFrom === null) {
      candidate.set('availableFrom', undefined);
    } else if (input.noticePeriod !== undefined) {
      candidate.availableFrom = dateFromNoticeDays(input.noticePeriod);
    }

    const details = applyCompletion(user, candidate);
    await Promise.all([user.save(), candidate.save()]);
    return mapCandidateProfileResponse(user, candidate, details);
  }

  async addSkill(userId: string, input: SkillCreateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const stamped = await stampMasterRef({ kind: 'skill', name: input.skill.trim() });
    const skills = [...(candidate.skills ?? [])];
    const skillIds = [...(candidate.skillIds ?? [])].map((id) => id.toString());
    const exists = skills.some((item) => item.toLowerCase() === stamped.name.toLowerCase());
    if (!exists) {
      if (skills.length >= 50) {
        throw new AppError('Maximum of 50 skills allowed', HTTP_STATUS.BAD_REQUEST);
      }
      skills.push(stamped.name);
      candidate.skills = skills;
      if (stamped.id) {
        skillIds.push(stamped.id);
        candidate.skillIds = skillIds.map((id) => new mongoose.Types.ObjectId(id));
      }
    }
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      skills: candidate.skills,
      skillIds: (candidate.skillIds ?? []).map((id) => id.toString()),
      completion: {
        percentage: details.percentage,
        completedSections: details.completedSections,
        missingSections: details.missingSections,
      },
    };
  }

  async removeSkill(userId: string, skillParam: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const key = decodeURIComponent(skillParam).trim().toLowerCase();
    const before = candidate.skills?.length ?? 0;
    const nextSkills: string[] = [];
    const nextIds: mongoose.Types.ObjectId[] = [];
    const ids = candidate.skillIds ?? [];
    (candidate.skills ?? []).forEach((item, index) => {
      if (item.toLowerCase() === key) return;
      nextSkills.push(item);
      if (ids[index]) nextIds.push(ids[index]);
    });
    candidate.skills = nextSkills;
    candidate.skillIds = nextIds;
    if ((candidate.skills?.length ?? 0) === before) {
      throw new AppError('Skill not found', HTTP_STATUS.NOT_FOUND);
    }
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      skills: candidate.skills,
      skillIds: (candidate.skillIds ?? []).map((id) => id.toString()),
      completion: { percentage: details.percentage },
    };
  }

  async addEducation(userId: string, input: EducationCreateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    if ((candidate.education?.length ?? 0) >= 20) {
      throw new AppError('Maximum of 20 education entries allowed', HTTP_STATUS.BAD_REQUEST);
    }
    const stamped = await stampEducationEntry(input);
    candidate.education.push({
      ...stamped,
      degreeId: stamped.degreeId
        ? new mongoose.Types.ObjectId(stamped.degreeId)
        : undefined,
      fieldOfStudyId: stamped.fieldOfStudyId
        ? new mongoose.Types.ObjectId(stamped.fieldOfStudyId)
        : undefined,
      institutionId: stamped.institutionId
        ? new mongoose.Types.ObjectId(stamped.institutionId)
        : undefined,
    } as (typeof candidate.education)[number]);
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      education: candidate.education,
      completion: { percentage: details.percentage },
    };
  }

  async updateEducation(userId: string, educationId: string, input: EducationUpdateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const entry = findSubdocById(candidate.education, educationId);
    if (!entry) {
      throw new AppError('Education entry not found', HTTP_STATUS.NOT_FOUND);
    }

    const stamped = await stampEducationEntry({
      degree: input.degree ?? entry.degree,
      degreeId: input.degreeId ?? entry.degreeId?.toString() ?? null,
      fieldOfStudy: input.fieldOfStudy ?? entry.fieldOfStudy ?? '',
      fieldOfStudyId: input.fieldOfStudyId ?? entry.fieldOfStudyId?.toString() ?? null,
      institution: input.institution ?? entry.institution,
      institutionId: input.institutionId ?? entry.institutionId?.toString() ?? null,
    });
    entry.degree = stamped.degree;
    entry.degreeId = stamped.degreeId
      ? new mongoose.Types.ObjectId(stamped.degreeId)
      : undefined;
    entry.fieldOfStudy = stamped.fieldOfStudy;
    entry.fieldOfStudyId = stamped.fieldOfStudyId
      ? new mongoose.Types.ObjectId(stamped.fieldOfStudyId)
      : undefined;
    entry.institution = stamped.institution;
    entry.institutionId = stamped.institutionId
      ? new mongoose.Types.ObjectId(stamped.institutionId)
      : undefined;
    if (input.startYear !== undefined) entry.startYear = input.startYear;
    if (input.endYear !== undefined) entry.endYear = input.endYear;
    if (input.grade !== undefined) entry.grade = input.grade;
    if (input.description !== undefined) entry.description = input.description;

    const start = entry.startYear;
    const end = entry.endYear;
    if (start !== undefined && end !== undefined && end < start) {
      throw new AppError('endYear must be on or after startYear', HTTP_STATUS.BAD_REQUEST);
    }

    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      education: candidate.education,
      completion: { percentage: details.percentage },
    };
  }

  async removeEducation(userId: string, educationId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const before = candidate.education.length;
    candidate.education = candidate.education.filter(
      (item) => item._id?.toString() !== educationId,
    ) as typeof candidate.education;
    if (candidate.education.length === before) {
      throw new AppError('Education entry not found', HTTP_STATUS.NOT_FOUND);
    }
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      education: candidate.education,
      completion: { percentage: details.percentage },
    };
  }

  async addExperience(userId: string, input: ExperienceCreateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    if ((candidate.workExperience?.length ?? 0) >= 30) {
      throw new AppError('Maximum of 30 work experience entries allowed', HTTP_STATUS.BAD_REQUEST);
    }
    candidate.workExperience.push({
      ...input,
      endDate: input.isCurrent ? undefined : input.endDate ?? undefined,
    } as (typeof candidate.workExperience)[number]);
    candidate.totalExperience = deriveTotalExperienceYears(candidate.workExperience);
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      workExperience: candidate.workExperience,
      totalExperience: candidate.totalExperience,
      completion: { percentage: details.percentage },
    };
  }

  async updateExperience(userId: string, experienceId: string, input: ExperienceUpdateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const entry = findSubdocById(candidate.workExperience, experienceId);
    if (!entry) {
      throw new AppError('Work experience entry not found', HTTP_STATUS.NOT_FOUND);
    }

    if (input.jobTitle !== undefined) entry.jobTitle = input.jobTitle;
    if (input.company !== undefined) entry.company = input.company;
    if (input.location !== undefined) entry.location = input.location;
    if (input.startDate !== undefined) entry.startDate = input.startDate;
    if (input.isCurrent !== undefined) entry.isCurrent = input.isCurrent;
    if (input.description !== undefined) entry.description = input.description;
    if (input.endDate !== undefined) {
      entry.endDate = input.endDate ?? undefined;
    }
    if (entry.isCurrent) {
      entry.endDate = undefined;
    }
    if (entry.startDate && entry.endDate && entry.endDate < entry.startDate) {
      throw new AppError('endDate must be on or after startDate', HTTP_STATUS.BAD_REQUEST);
    }

    candidate.totalExperience = deriveTotalExperienceYears(candidate.workExperience);
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      workExperience: candidate.workExperience,
      totalExperience: candidate.totalExperience,
      completion: { percentage: details.percentage },
    };
  }

  async removeExperience(userId: string, experienceId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const before = candidate.workExperience.length;
    candidate.workExperience = candidate.workExperience.filter(
      (item) => item._id?.toString() !== experienceId,
    ) as typeof candidate.workExperience;
    if (candidate.workExperience.length === before) {
      throw new AppError('Work experience entry not found', HTTP_STATUS.NOT_FOUND);
    }
    candidate.totalExperience = deriveTotalExperienceYears(candidate.workExperience);
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      workExperience: candidate.workExperience,
      totalExperience: candidate.totalExperience,
      completion: { percentage: details.percentage },
    };
  }

  async addCertification(userId: string, input: CertificationCreateInput) {
    const { user, candidate } = await loadOwnedProfile(userId);
    if ((candidate.certifications?.length ?? 0) >= 30) {
      throw new AppError('Maximum of 30 certifications allowed', HTTP_STATUS.BAD_REQUEST);
    }
    candidate.certifications.push(input as (typeof candidate.certifications)[number]);
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      certifications: candidate.certifications,
      completion: { percentage: details.percentage },
    };
  }

  async updateCertification(
    userId: string,
    certificationId: string,
    input: CertificationUpdateInput,
  ) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const entry = findSubdocById(candidate.certifications, certificationId);
    if (!entry) {
      throw new AppError('Certification not found', HTTP_STATUS.NOT_FOUND);
    }

    if (input.name !== undefined) entry.name = input.name;
    if (input.issuer !== undefined) entry.issuer = input.issuer;
    if (input.issueDate !== undefined) entry.issueDate = input.issueDate;
    if (input.expiryDate !== undefined) entry.expiryDate = input.expiryDate;
    if (input.credentialId !== undefined) entry.credentialId = input.credentialId;
    if (input.credentialUrl !== undefined) entry.credentialUrl = input.credentialUrl;

    if (entry.issueDate && entry.expiryDate && entry.expiryDate < entry.issueDate) {
      throw new AppError('expiryDate must be on or after issueDate', HTTP_STATUS.BAD_REQUEST);
    }

    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      certifications: candidate.certifications,
      completion: { percentage: details.percentage },
    };
  }

  async removeCertification(userId: string, certificationId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    const before = candidate.certifications.length;
    candidate.certifications = candidate.certifications.filter(
      (item) => item._id?.toString() !== certificationId,
    ) as typeof candidate.certifications;
    if (candidate.certifications.length === before) {
      throw new AppError('Certification not found', HTTP_STATUS.NOT_FOUND);
    }
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      certifications: candidate.certifications,
      completion: { percentage: details.percentage },
    };
  }

  async getResume(userId: string) {
    const { candidate } = await loadOwnedProfile(userId);
    return mapResumeMetadata(candidate);
  }

  async deleteResume(userId: string) {
    const { user, candidate } = await loadOwnedProfile(userId);
    candidate.resume = '';
    const details = applyCompletion(user, candidate);
    await candidate.save();
    return {
      resume: mapResumeMetadata(candidate),
      completion: {
        percentage: details.percentage,
        completedSections: details.completedSections,
        missingSections: details.missingSections,
      },
    };
  }
}

export const candidateProfileService = new CandidateProfileService();
