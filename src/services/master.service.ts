import mongoose from 'mongoose';
import { HTTP_STATUS } from '../constants';
import {
  MasterItem,
  MASTER_KINDS,
  MASTER_STATUSES,
  normalizeMasterName,
  type MasterEducationLevel,
  type MasterKind,
  type MasterSource,
  type MasterStatus,
} from '../models/MasterItem';
import { Candidate } from '../models/Candidate';
import { Company } from '../models/Company';
import { Job } from '../models/Job';
import { AppError } from '../utils/AppError';
import { createUniqueSlug, slugify } from '../utils/slug';
import type {
  MasterCreateInput,
  MasterListQuery,
  MasterMergeInput,
  MasterResolveInput,
  MasterUpdateInput,
} from '../validators/master.validator';

const CACHE_TTL_MS = 5 * 60 * 1000;

export type MasterItemDto = {
  id: string;
  kind: MasterKind;
  name: string;
  slug: string;
  parentId: string | null;
  roleIds: string[];
  aliases: string[];
  level: MasterEducationLevel | null;
  externalKey: string | null;
  sortOrder: number;
  status: MasterStatus;
  source: MasterSource;
  mergedIntoId: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

type CacheEntry = {
  items: MasterItemDto[];
  expiresAt: number;
};

const kindCache = new Map<MasterKind, CacheEntry>();

function mapItem(doc: {
  _id: { toString(): string };
  kind: string;
  name: string;
  slug: string;
  parentId?: { toString(): string } | null;
  roleIds?: Array<{ toString(): string } | string> | null;
  aliases?: string[] | null;
  level?: string | null;
  externalKey?: string | null;
  sortOrder?: number | null;
  status?: string;
  source?: string;
  mergedIntoId?: { toString(): string } | null;
  createdAt?: Date;
  updatedAt?: Date;
}): MasterItemDto {
  return {
    id: doc._id.toString(),
    kind: doc.kind as MasterKind,
    name: doc.name,
    slug: doc.slug,
    parentId: doc.parentId ? doc.parentId.toString() : null,
    roleIds: (doc.roleIds ?? []).map((id) => (typeof id === 'string' ? id : id.toString())),
    aliases: doc.aliases ?? [],
    level: (doc.level as MasterEducationLevel | null | undefined) ?? null,
    externalKey: doc.externalKey ?? null,
    sortOrder: doc.sortOrder ?? 0,
    status: (doc.status as MasterStatus) ?? 'active',
    source: (doc.source as MasterSource) ?? 'admin',
    mergedIntoId: doc.mergedIntoId ? doc.mergedIntoId.toString() : null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

function invalidateKind(kind?: MasterKind): void {
  if (kind) kindCache.delete(kind);
  else kindCache.clear();
}

async function loadKind(kind: MasterKind): Promise<MasterItemDto[]> {
  const cached = kindCache.get(kind);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }
  const rows = await MasterItem.find({ kind }).sort({ sortOrder: 1, name: 1 }).lean();
  const items = rows.map((row) => mapItem(row));
  kindCache.set(kind, { items, expiresAt: Date.now() + CACHE_TTL_MS });
  return items;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesQuery(item: MasterItemDto, q?: string): boolean {
  if (!q?.trim()) return true;
  const needle = normalizeMasterName(q);
  if (item.name.toLowerCase().includes(needle)) return true;
  if (item.slug.includes(needle)) return true;
  return item.aliases.some((alias) => alias.toLowerCase().includes(needle));
}

async function uniqueSlug(kind: MasterKind, source: string, excludeId?: string) {
  return createUniqueSlug(source, async (value) => {
    const query: Record<string, unknown> = { kind, slug: value };
    if (excludeId) query._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
    return Boolean(await MasterItem.findOne(query).select('_id'));
  });
}

function assertKind(kind: string): asserts kind is MasterKind {
  if (!(MASTER_KINDS as readonly string[]).includes(kind)) {
    throw new AppError('Invalid master kind', HTTP_STATUS.BAD_REQUEST);
  }
}

/** Resolve canonical name for a master id (follows merge). */
export async function getMasterNameById(id: string | null | undefined): Promise<string | null> {
  if (!id || !mongoose.isValidObjectId(id)) return null;
  const item = await MasterItem.findById(id).lean();
  if (!item) return null;
  if (item.mergedIntoId) {
    const target = await MasterItem.findById(item.mergedIntoId).lean();
    return target?.name ?? item.name;
  }
  return item.name;
}

export async function getMasterById(id: string): Promise<MasterItemDto | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  const item = await MasterItem.findById(id).lean();
  if (!item) return null;
  if (item.mergedIntoId) {
    const target = await MasterItem.findById(item.mergedIntoId).lean();
    if (target) return mapItem(target);
  }
  return mapItem(item);
}

/**
 * Ensure a master row exists for the given name.
 * Returns existing active/pending match, or creates a pending user-sourced row.
 */
export async function resolveMasterItem(input: {
  kind: MasterKind;
  name: string;
  parentId?: string | null;
  level?: MasterEducationLevel | null;
  source?: MasterSource;
  status?: MasterStatus;
}): Promise<MasterItemDto> {
  assertKind(input.kind);
  const name = input.name.trim();
  if (!name) throw new AppError('Name is required', HTTP_STATUS.BAD_REQUEST);

  const normalized = normalizeMasterName(name);
  const parentId =
    input.parentId && mongoose.isValidObjectId(input.parentId)
      ? new mongoose.Types.ObjectId(input.parentId)
      : null;

  const existing = await MasterItem.findOne({
    kind: input.kind,
    parentId,
    normalizedName: normalized,
    status: { $ne: 'archived' },
  });

  if (existing) {
    if (existing.mergedIntoId) {
      const target = await MasterItem.findById(existing.mergedIntoId);
      if (target) return mapItem(target);
    }
    return mapItem(existing);
  }

  // Also match aliases on cached list for job titles.
  if (input.kind === 'job_title') {
    const cached = await loadKind('job_title');
    const byAlias = cached.find(
      (item) =>
        item.status !== 'archived' &&
        (item.parentId ?? null) === (parentId?.toString() ?? null) &&
        (normalizeMasterName(item.name) === normalized ||
          item.aliases.some((a) => normalizeMasterName(a) === normalized)),
    );
    if (byAlias) {
      if (byAlias.mergedIntoId) {
        const target = await getMasterById(byAlias.mergedIntoId);
        if (target) return target;
      }
      return byAlias;
    }
  }

  const slug = await uniqueSlug(input.kind, slugify(name));
  try {
    const created = await MasterItem.create({
      kind: input.kind,
      name,
      normalizedName: normalized,
      slug,
      parentId,
      level: input.kind === 'degree' ? (input.level ?? null) : null,
      status: input.status ?? 'pending',
      source: input.source ?? 'user',
      sortOrder: 0,
      aliases: [],
      roleIds: [],
    });
    invalidateKind(input.kind);
    return mapItem(created);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      const race = await MasterItem.findOne({
        kind: input.kind,
        parentId,
        normalizedName: normalized,
      });
      if (race) return mapItem(race);
    }
    throw error;
  }
}

async function rewriteNameSnapshots(kind: MasterKind, id: string, newName: string): Promise<void> {
  const oid = new mongoose.Types.ObjectId(id);
  switch (kind) {
    case 'degree':
      await Candidate.updateMany(
        { 'education.degreeId': oid },
        { $set: { 'education.$[e].degree': newName } },
        { arrayFilters: [{ 'e.degreeId': oid }] },
      );
      break;
    case 'specialization':
      await Candidate.updateMany(
        { 'education.fieldOfStudyId': oid },
        { $set: { 'education.$[e].fieldOfStudy': newName } },
        { arrayFilters: [{ 'e.fieldOfStudyId': oid }] },
      );
      break;
    case 'college':
      await Candidate.updateMany(
        { 'education.institutionId': oid },
        { $set: { 'education.$[e].institution': newName } },
        { arrayFilters: [{ 'e.institutionId': oid }] },
      );
      break;
    case 'skill':
      // skills stay as parallel string arrays; rewrite matching names by position is hard —
      // update documents that include this skillId and rebuild skills from skillIds.
      {
        const candidates = await Candidate.find({ skillIds: oid }).select('skills skillIds');
        for (const candidate of candidates) {
          const ids = (candidate.skillIds ?? []).map((sid) => sid.toString());
          const idx = ids.indexOf(id);
          if (idx >= 0 && Array.isArray(candidate.skills) && candidate.skills[idx] !== undefined) {
            candidate.skills[idx] = newName;
            candidate.markModified('skills');
            await candidate.save();
          }
        }
        const jobs = await Job.find({ skillIds: oid }).select('skills skillIds');
        for (const job of jobs) {
          const ids = (job.skillIds ?? []).map((sid) => sid.toString());
          const idx = ids.indexOf(id);
          if (idx >= 0 && Array.isArray(job.skills) && job.skills[idx] !== undefined) {
            job.skills[idx] = newName;
            job.markModified('skills');
            await job.save();
          }
        }
      }
      break;
    case 'industry':
      await Company.updateMany({ industryId: oid }, { $set: { industry: newName } });
      break;
    case 'job_role':
      {
        const candidates = await Candidate.find({ preferredRoleIds: oid }).select(
          'preferredRoles preferredRoleIds',
        );
        for (const candidate of candidates) {
          const ids = (candidate.preferredRoleIds ?? []).map((sid) => sid.toString());
          const idx = ids.indexOf(id);
          if (
            idx >= 0 &&
            Array.isArray(candidate.preferredRoles) &&
            candidate.preferredRoles[idx] !== undefined
          ) {
            candidate.preferredRoles[idx] = newName;
            candidate.markModified('preferredRoles');
            await candidate.save();
          }
        }
      }
      break;
    case 'job_title':
      await Job.updateMany({ titleId: oid }, { $set: { title: newName } });
      break;
    case 'job_area':
      await Job.updateMany({ roleId: oid }, { $set: { roleName: newName } });
      break;
    default:
      break;
  }
}

async function rewriteIdReferences(
  kind: MasterKind,
  fromId: string,
  toId: string,
  toName: string,
): Promise<void> {
  const fromOid = new mongoose.Types.ObjectId(fromId);
  const toOid = new mongoose.Types.ObjectId(toId);

  switch (kind) {
    case 'degree':
      await Candidate.updateMany(
        { 'education.degreeId': fromOid },
        { $set: { 'education.$[e].degreeId': toOid, 'education.$[e].degree': toName } },
        { arrayFilters: [{ 'e.degreeId': fromOid }] },
      );
      break;
    case 'specialization':
      await Candidate.updateMany(
        { 'education.fieldOfStudyId': fromOid },
        {
          $set: {
            'education.$[e].fieldOfStudyId': toOid,
            'education.$[e].fieldOfStudy': toName,
          },
        },
        { arrayFilters: [{ 'e.fieldOfStudyId': fromOid }] },
      );
      break;
    case 'college':
      await Candidate.updateMany(
        { 'education.institutionId': fromOid },
        {
          $set: {
            'education.$[e].institutionId': toOid,
            'education.$[e].institution': toName,
          },
        },
        { arrayFilters: [{ 'e.institutionId': fromOid }] },
      );
      break;
    case 'skill':
      await Candidate.updateMany({ skillIds: fromOid }, { $set: { 'skillIds.$': toOid } });
      await Job.updateMany({ skillIds: fromOid }, { $set: { 'skillIds.$': toOid } });
      await rewriteNameSnapshots('skill', toId, toName);
      break;
    case 'industry':
      await Company.updateMany(
        { industryId: fromOid },
        { $set: { industryId: toOid, industry: toName } },
      );
      break;
    case 'job_role':
      await Candidate.updateMany(
        { preferredRoleIds: fromOid },
        { $set: { 'preferredRoleIds.$': toOid } },
      );
      await rewriteNameSnapshots('job_role', toId, toName);
      break;
    case 'job_title':
      await Job.updateMany({ titleId: fromOid }, { $set: { titleId: toOid, title: toName } });
      break;
    case 'job_area':
      await Job.updateMany({ roleId: fromOid }, { $set: { roleId: toOid, roleName: toName } });
      await MasterItem.updateMany({ roleIds: fromOid }, { $set: { 'roleIds.$': toOid } });
      invalidateKind('job_title');
      break;
    default:
      break;
  }
}

export class MasterService {
  async listPublic(query: MasterListQuery) {
    const kind = query.kind;
    assertKind(kind);
    const items = await loadKind(kind);
    const visible = items.filter((item) => {
      if (item.status === 'archived') return false;
      if (query.parentId && (item.parentId ?? '') !== query.parentId) return false;
      if (query.level && item.level !== query.level) return false;
      return matchesQuery(item, query.q);
    });
    const limit = query.limit ?? 50;
    return {
      items: visible.slice(0, limit),
      count: Math.min(visible.length, limit),
      total: visible.length,
    };
  }

  async resolve(input: MasterResolveInput) {
    const item = await resolveMasterItem({
      kind: input.kind,
      name: input.name,
      parentId: input.parentId,
      level: input.level,
      source: 'user',
      status: 'pending',
    });
    return { item };
  }

  async listAdmin(query: MasterListQuery & { status?: MasterStatus; page?: number }) {
    assertKind(query.kind);
    const filter: Record<string, unknown> = { kind: query.kind };
    if (query.status) filter.status = query.status;
    if (query.parentId) {
      filter.parentId = mongoose.isValidObjectId(query.parentId)
        ? new mongoose.Types.ObjectId(query.parentId)
        : null;
    }
    if (query.level) filter.level = query.level;
    if (query.q?.trim()) {
      const raw = query.q.trim();
      const normalized = normalizeMasterName(raw);
      const escaped = escapeRegex(raw);
      const escapedNorm = escapeRegex(normalized);
      // Prefer prefix matches (cheaper on large kinds like colleges); keep contains for short queries.
      const clauses: Record<string, unknown>[] = [
        { normalizedName: new RegExp(`^${escapedNorm}`) },
        { externalKey: new RegExp(`^${escaped}`, 'i') },
        { slug: new RegExp(`^${escapeRegex(raw.toLowerCase())}`) },
      ];
      if (raw.length >= 3) {
        clauses.push(
          { name: new RegExp(escaped, 'i') },
          { aliases: new RegExp(escaped, 'i') },
        );
      }
      filter.$or = clauses;
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const skip = (page - 1) * limit;
    const [total, rows] = await Promise.all([
      MasterItem.countDocuments(filter),
      MasterItem.find(filter)
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    return {
      items: rows.map((row) => mapItem(row)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getById(id: string) {
    const item = await getMasterById(id);
    if (!item) throw new AppError('Master item not found', HTTP_STATUS.NOT_FOUND);
    return { item };
  }

  async create(input: MasterCreateInput) {
    assertKind(input.kind);
    if (input.kind === 'specialization' && !input.parentId) {
      throw new AppError('parentId (degree) is required for specialization', HTTP_STATUS.BAD_REQUEST);
    }
    if (input.kind === 'degree' && !input.level) {
      throw new AppError('level is required for degree', HTTP_STATUS.BAD_REQUEST);
    }
    if (input.parentId) {
      const parent = await MasterItem.findById(input.parentId);
      if (!parent) throw new AppError('Parent master item not found', HTTP_STATUS.NOT_FOUND);
    }
    const slug = await uniqueSlug(
      input.kind,
      input.slug?.trim() ? input.slug : slugify(input.name),
    );
    try {
      const created = await MasterItem.create({
        kind: input.kind,
        name: input.name.trim(),
        normalizedName: normalizeMasterName(input.name),
        slug,
        parentId: input.parentId ?? null,
        roleIds: input.roleIds ?? [],
        aliases: input.aliases ?? [],
        level: input.kind === 'degree' ? input.level : null,
        externalKey: input.externalKey?.trim() ? input.externalKey.trim() : null,
        sortOrder: input.sortOrder ?? 0,
        status: input.status ?? 'active',
        source: input.source ?? 'admin',
      });
      invalidateKind(input.kind);
      return { item: mapItem(created) };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new AppError(
          'A master item with this name or slug already exists',
          HTTP_STATUS.CONFLICT,
        );
      }
      throw error;
    }
  }

  async update(id: string, input: MasterUpdateInput) {
    const item = await MasterItem.findById(id);
    if (!item) throw new AppError('Master item not found', HTTP_STATUS.NOT_FOUND);
    if (item.status === 'archived' && input.status !== 'active' && input.status !== 'pending') {
      throw new AppError('Archived item cannot be updated', HTTP_STATUS.BAD_REQUEST);
    }

    const previousName = item.name;
    if (input.name !== undefined) item.name = input.name.trim();
    if (input.aliases !== undefined) item.aliases = input.aliases;
    if (input.roleIds !== undefined) {
      item.roleIds = input.roleIds.map((rid) => new mongoose.Types.ObjectId(rid));
    }
    if (input.level !== undefined && item.kind === 'degree') item.level = input.level;
    if (input.sortOrder !== undefined) item.sortOrder = input.sortOrder;
    if (input.status !== undefined) item.status = input.status;
    if (input.externalKey !== undefined) {
      item.externalKey = input.externalKey?.trim() ? input.externalKey.trim() : null;
    }
    if (input.parentId !== undefined) {
      item.parentId = input.parentId
        ? new mongoose.Types.ObjectId(input.parentId)
        : null;
    }
    if (input.slug !== undefined && input.slug.trim()) {
      item.slug = await uniqueSlug(item.kind as MasterKind, input.slug, id);
    }

    await item.save();
    invalidateKind(item.kind as MasterKind);

    if (input.name !== undefined && input.name.trim() !== previousName) {
      await rewriteNameSnapshots(item.kind as MasterKind, id, item.name);
    }

    return { item: mapItem(item) };
  }

  async archive(id: string) {
    const item = await MasterItem.findById(id);
    if (!item) throw new AppError('Master item not found', HTTP_STATUS.NOT_FOUND);
    item.status = 'archived';
    await item.save();
    invalidateKind(item.kind as MasterKind);
    return { item: mapItem(item) };
  }

  async merge(id: string, input: MasterMergeInput) {
    if (id === input.targetId) {
      throw new AppError('Cannot merge an item into itself', HTTP_STATUS.BAD_REQUEST);
    }
    const source = await MasterItem.findById(id);
    if (!source) throw new AppError('Source master item not found', HTTP_STATUS.NOT_FOUND);
    const target = await MasterItem.findById(input.targetId);
    if (!target) throw new AppError('Target master item not found', HTTP_STATUS.NOT_FOUND);
    if (source.kind !== target.kind) {
      throw new AppError('Cannot merge items of different kinds', HTTP_STATUS.BAD_REQUEST);
    }
    if (target.status === 'archived') {
      throw new AppError('Cannot merge into an archived item', HTTP_STATUS.BAD_REQUEST);
    }

    await rewriteIdReferences(
      source.kind as MasterKind,
      id,
      input.targetId,
      target.name,
    );

    source.status = 'archived';
    source.mergedIntoId = target._id;
    await source.save();
    invalidateKind(source.kind as MasterKind);

    return {
      source: mapItem(source),
      target: mapItem(target),
    };
  }
}

export const masterService = new MasterService();

export { invalidateKind as invalidateMasterCache, MASTER_STATUSES };
