import mongoose from 'mongoose';
import { HTTP_STATUS } from '../constants';
import { Company } from '../models/Company';
import { SavedCompany } from '../models/SavedCompany';
import type { AuthenticatedCandidate } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import type { SavedCompanyListQuery } from '../validators/savedCompany.validator';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

async function assertCompanyForSave(companyId: string) {
  if (!mongoose.Types.ObjectId.isValid(companyId)) {
    throw new AppError('Invalid company id', HTTP_STATUS.BAD_REQUEST);
  }

  const company = await Company.findById(companyId).select(
    'name slug logo status verificationStatus',
  );
  if (!company) {
    throw new AppError('Company not found', HTTP_STATUS.NOT_FOUND);
  }
  if (company.status === 'suspended' || company.status === 'inactive') {
    throw new AppError('Company is not available to save', HTTP_STATUS.BAD_REQUEST);
  }
  return company;
}

export class SavedCompanyService {
  async save(candidate: AuthenticatedCandidate, companyId: string) {
    await assertCompanyForSave(companyId);

    try {
      const saved = await SavedCompany.create({
        candidateId: new mongoose.Types.ObjectId(candidate.candidateId),
        companyId: new mongoose.Types.ObjectId(companyId),
      });

      return {
        saved: true,
        alreadySaved: false,
        savedCompanyId: saved._id.toString(),
        companyId,
        savedAt: saved.createdAt,
      };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        const existing = await SavedCompany.findOne({
          candidateId: candidate.candidateId,
          companyId,
        });
        return {
          saved: true,
          alreadySaved: true,
          savedCompanyId: existing?._id.toString() ?? null,
          companyId,
          savedAt: existing?.createdAt ?? null,
        };
      }
      throw error;
    }
  }

  async unsave(candidate: AuthenticatedCandidate, companyId: string) {
    if (!mongoose.Types.ObjectId.isValid(companyId)) {
      throw new AppError('Invalid company id', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await SavedCompany.findOneAndDelete({
      candidateId: candidate.candidateId,
      companyId,
    });

    if (!result) {
      throw new AppError('Saved company not found', HTTP_STATUS.NOT_FOUND);
    }

    return {
      saved: false,
      companyId,
    };
  }

  async toggle(candidate: AuthenticatedCandidate, companyId: string) {
    if (!mongoose.Types.ObjectId.isValid(companyId)) {
      throw new AppError('Invalid company id', HTTP_STATUS.BAD_REQUEST);
    }

    const existing = await SavedCompany.findOne({
      candidateId: candidate.candidateId,
      companyId,
    }).select('_id');

    if (existing) {
      return this.unsave(candidate, companyId);
    }

    const saved = await this.save(candidate, companyId);
    return {
      saved: true,
      companyId: saved.companyId,
      alreadySaved: saved.alreadySaved,
    };
  }

  async getStatus(candidate: AuthenticatedCandidate, companyId: string) {
    if (!mongoose.Types.ObjectId.isValid(companyId)) {
      throw new AppError('Invalid company id', HTTP_STATUS.BAD_REQUEST);
    }

    const existing = await SavedCompany.findOne({
      candidateId: candidate.candidateId,
      companyId,
    }).select('_id');

    return {
      saved: Boolean(existing),
      companyId,
    };
  }

  async list(candidate: AuthenticatedCandidate, query: SavedCompanyListQuery) {
    const filter = {
      candidateId: new mongoose.Types.ObjectId(candidate.candidateId),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      SavedCompany.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
      SavedCompany.countDocuments(filter),
    ]);

    const companyIds = items.map((item) => item.companyId);
    const companies = companyIds.length
      ? await Company.find({ _id: { $in: companyIds } }).select(
          'name slug logo industry companySize headquarters status',
        )
      : [];
    const companyMap = new Map(companies.map((company) => [company._id.toString(), company]));

    const savedCompanies = items.map((item) => {
      const company = companyMap.get(item.companyId.toString());
      if (!company) {
        return {
          savedCompanyId: item._id.toString(),
          savedAt: item.createdAt,
          available: false,
          company: null,
        };
      }

      return {
        savedCompanyId: item._id.toString(),
        savedAt: item.createdAt,
        available: company.status !== 'suspended' && company.status !== 'inactive',
        company: {
          id: company._id.toString(),
          name: company.name,
          slug: company.slug,
          logo: company.logo ?? '',
          industry: company.industry ?? '',
          companySize: company.companySize ?? null,
          headquarters: company.headquarters ?? '',
        },
      };
    });

    return {
      savedCompanies,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }
}

export const savedCompanyService = new SavedCompanyService();
