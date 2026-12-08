import type { AnyBulkWriteOperation } from 'mongoose';
import {
  MasterItem,
  normalizeMasterName,
  type IMasterItem,
  type MasterKind,
} from '../../models/MasterItem';
import { slugify } from '../../utils/slug';
import {
  DEGREE_SEED,
  INDUSTRY_SEED,
  JOB_AREA_SEED,
  JOB_ROLE_SEED,
  JOB_TITLE_SEED,
  SKILL_SEED,
} from '../data/masters/catalog';
import {
  ensureAisheInstitutionsCsv,
  loadAisheInstitutions,
  type AisheInstitutionRow,
} from '../data/masters/aishe';

const BATCH_SIZE = 500;

export type MastersSeedSummary = {
  degree: number;
  specialization: number;
  skill: number;
  industry: number;
  job_role: number;
  job_area: number;
  job_title: number;
  college: number;
  collegeSkipped: number;
};

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max - 1).trimEnd();
}

function collegeSlug(aisheCode: string): string {
  return truncate(`aishe-${slugify(aisheCode)}`, 220);
}

function collegeDisplayName(row: AisheInstitutionRow, usedNames: Set<string>): string {
  const base = truncate(row.name, 260);
  let candidate = base;
  let normalized = normalizeMasterName(candidate);

  if (!usedNames.has(normalized)) {
    usedNames.add(normalized);
    return candidate;
  }

  const stateBit = row.stateName || row.districtName;
  if (stateBit) {
    candidate = truncate(`${base} (${stateBit})`, 300);
    normalized = normalizeMasterName(candidate);
    if (!usedNames.has(normalized)) {
      usedNames.add(normalized);
      return candidate;
    }
  }

  candidate = truncate(`${base} (${row.aisheCode})`, 300);
  normalized = normalizeMasterName(candidate);
  let suffix = 2;
  while (usedNames.has(normalized)) {
    candidate = truncate(`${base} (${row.aisheCode}-${suffix})`, 300);
    normalized = normalizeMasterName(candidate);
    suffix += 1;
  }
  usedNames.add(normalized);
  return candidate;
}

async function flushBulk(
  kind: MasterKind,
  ops: AnyBulkWriteOperation<IMasterItem>[],
): Promise<number> {
  if (ops.length === 0) return 0;
  const result = await MasterItem.bulkWrite(ops, { ordered: false });
  const touched =
    (result.upsertedCount ?? 0) + (result.modifiedCount ?? 0) + (result.matchedCount ?? 0);
  console.log(
    `[seed:masters] ${kind}: batch ${ops.length} (upserted=${result.upsertedCount ?? 0}, modified=${result.modifiedCount ?? 0})`,
  );
  return touched;
}

async function upsertSimpleNames(
  kind: Exclude<MasterKind, 'degree' | 'specialization' | 'job_title' | 'college'>,
  names: string[],
): Promise<number> {
  const existing = await MasterItem.find({ kind }).select({ externalKey: 1, slug: 1 }).lean();
  const slugByKey = new Map(
    existing
      .filter((r) => typeof r.externalKey === 'string' && r.externalKey)
      .map((r) => [r.externalKey as string, r.slug as string]),
  );
  const usedSlugs = new Set(existing.map((r) => r.slug as string).filter(Boolean));

  const ops: AnyBulkWriteOperation<IMasterItem>[] = [];
  let sortOrder = 0;
  let total = 0;

  for (const raw of names) {
    const name = truncate(raw.trim().replace(/\s+/g, ' '), 300);
    if (!name) continue;
    const normalizedName = normalizeMasterName(name);
    const externalKey = `seed:${kind}:${normalizedName}`;

    let slug = slugByKey.get(externalKey);
    if (!slug) {
      const base = truncate(`${kind}-${slugify(name)}`, 200) || `${kind}-item`;
      slug = base;
      let n = 2;
      while (usedSlugs.has(slug)) {
        slug = truncate(`${base}-${n}`, 220);
        n += 1;
      }
      usedSlugs.add(slug);
      slugByKey.set(externalKey, slug);
    }

    ops.push({
      updateOne: {
        filter: { kind, externalKey },
        update: {
          $set: {
            kind,
            name,
            normalizedName,
            slug,
            parentId: null,
            roleIds: [],
            aliases: [],
            level: null,
            sortOrder,
            status: 'active',
            source: 'seed',
            externalKey,
            mergedIntoId: null,
          },
        },
        upsert: true,
      },
    });
    sortOrder += 1;

    if (ops.length >= BATCH_SIZE) {
      total += await flushBulk(kind, ops.splice(0, ops.length));
    }
  }

  total += await flushBulk(kind, ops);
  return MasterItem.countDocuments({ kind, source: 'seed', status: 'active' });
}

async function seedDegreesAndSpecs(): Promise<{ degree: number; specialization: number }> {
  let degreeOrder = 0;
  let specTotal = 0;

  for (const def of DEGREE_SEED) {
    const name = truncate(def.name.trim(), 300);
    const normalizedName = normalizeMasterName(name);
    const externalKey = `seed:degree:${def.level}:${normalizedName}`;
    const slug = truncate(`degree-${def.level}-${slugify(name)}`, 220);

    const degree = await MasterItem.findOneAndUpdate(
      { kind: 'degree', externalKey },
      {
        $set: {
          kind: 'degree',
          name,
          normalizedName,
          slug,
          parentId: null,
          roleIds: [],
          aliases: [],
          level: def.level,
          sortOrder: degreeOrder,
          status: 'active',
          source: 'seed',
          externalKey,
          mergedIntoId: null,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    degreeOrder += 1;

    const specs = def.specializations ?? [];
    let specOrder = 0;
    const ops: AnyBulkWriteOperation<IMasterItem>[] = [];

    for (const specRaw of specs) {
      const specName = truncate(specRaw.trim().replace(/\s+/g, ' '), 300);
      if (!specName) continue;
      const specNormalized = normalizeMasterName(specName);
      const specExternalKey = `seed:specialization:${degree._id.toString()}:${specNormalized}`;
      const specSlug = truncate(
        `spec-${slugify(def.level)}-${slugify(name)}-${slugify(specName)}`,
        220,
      );

      ops.push({
        updateOne: {
          filter: { kind: 'specialization', externalKey: specExternalKey },
          update: {
            $set: {
              kind: 'specialization',
              name: specName,
              normalizedName: specNormalized,
              slug: specSlug,
              parentId: degree._id,
              roleIds: [],
              aliases: [],
              level: null,
              sortOrder: specOrder,
              status: 'active',
              source: 'seed',
              externalKey: specExternalKey,
              mergedIntoId: null,
            },
          },
          upsert: true,
        },
      });
      specOrder += 1;
      specTotal += 1;
    }

    if (ops.length) {
      await MasterItem.bulkWrite(ops, { ordered: false });
    }
  }

  return {
    degree: await MasterItem.countDocuments({ kind: 'degree', source: 'seed' }),
    specialization: await MasterItem.countDocuments({ kind: 'specialization', source: 'seed' }),
  };
}

async function seedJobTitles(): Promise<number> {
  const areas = await MasterItem.find({ kind: 'job_area', status: 'active' }).lean();
  const areaByName = new Map(areas.map((a) => [normalizeMasterName(a.name), a._id]));

  let sortOrder = 0;
  for (const def of JOB_TITLE_SEED) {
    const name = truncate(def.title.trim(), 300);
    const normalizedName = normalizeMasterName(name);
    const externalKey = `seed:job_title:${normalizedName}`;
    const slug = truncate(`job-title-${slugify(name)}`, 220);
    const roleIds = def.areas
      .map((areaName) => areaByName.get(normalizeMasterName(areaName)))
      .filter((id): id is (typeof areas)[number]['_id'] => Boolean(id));

    await MasterItem.findOneAndUpdate(
      { kind: 'job_title', externalKey },
      {
        $set: {
          kind: 'job_title',
          name,
          normalizedName,
          slug,
          parentId: null,
          roleIds,
          aliases: (def.aliases ?? []).map((a) => truncate(a, 120)),
          level: null,
          sortOrder,
          status: 'active',
          source: 'seed',
          externalKey,
          mergedIntoId: null,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
    sortOrder += 1;
  }

  return MasterItem.countDocuments({ kind: 'job_title', source: 'seed' });
}

async function seedColleges(): Promise<{ college: number; collegeSkipped: number }> {
  const csvPath = await ensureAisheInstitutionsCsv();
  const rows = loadAisheInstitutions(csvPath);
  console.log(`[seed:masters] AISHE institutions loaded: ${rows.length}`);

  const existing = await MasterItem.find({ kind: 'college' })
    .select({ name: 1, normalizedName: 1, slug: 1, externalKey: 1 })
    .lean();

  const usedNames = new Set<string>();
  for (const row of existing) {
    if (row.normalizedName) usedNames.add(row.normalizedName);
  }

  const existingByKey = new Map(
    existing
      .filter((r) => typeof r.externalKey === 'string' && r.externalKey.length > 0)
      .map((r) => [
        r.externalKey as string,
        {
          name: r.name as string,
          normalizedName: r.normalizedName as string,
          slug: r.slug as string,
        },
      ]),
  );

  let ops: AnyBulkWriteOperation<IMasterItem>[] = [];
  let skipped = 0;
  let processed = 0;

  for (const row of rows) {
    const externalKey = row.aisheCode.trim().toUpperCase();
    if (!externalKey || !row.name) {
      skipped += 1;
      continue;
    }

    const prior = existingByKey.get(externalKey);
    const name = prior?.name ?? collegeDisplayName(row, usedNames);
    const normalizedName = prior?.normalizedName ?? normalizeMasterName(name);
    const slug = prior?.slug ?? collegeSlug(externalKey);

    if (!prior) {
      existingByKey.set(externalKey, { name, normalizedName, slug });
    }

    const aliases = [row.stateName, row.districtName, row.institutionType, row.institutionCategory]
      .map((v) => truncate(v.trim(), 120))
      .filter(Boolean)
      .slice(0, 6);

    ops.push({
      updateOne: {
        filter: { kind: 'college', externalKey },
        update: {
          $set: {
            kind: 'college',
            name,
            normalizedName,
            slug,
            parentId: null,
            roleIds: [],
            aliases,
            level: null,
            sortOrder: 0,
            status: 'active',
            source: 'seed',
            externalKey,
            mergedIntoId: null,
          },
        },
        upsert: true,
      },
    });

    processed += 1;
    if (ops.length >= BATCH_SIZE) {
      await flushBulk('college', ops);
      ops = [];
      if (processed % 5000 === 0) {
        console.log(`[seed:masters] college progress: ${processed}/${rows.length}`);
      }
    }
  }

  await flushBulk('college', ops);

  return {
    college: await MasterItem.countDocuments({ kind: 'college', source: 'seed' }),
    collegeSkipped: skipped,
  };
}

export async function seedMasters(): Promise<MastersSeedSummary> {
  console.log('[seed:masters] Seeding India-first master catalog (v1)...');

  const education = await seedDegreesAndSpecs();
  console.log(
    `[seed:masters] degrees=${education.degree} specializations=${education.specialization}`,
  );

  const skill = await upsertSimpleNames('skill', SKILL_SEED);
  console.log(`[seed:masters] skills=${skill}`);

  const industry = await upsertSimpleNames('industry', INDUSTRY_SEED);
  console.log(`[seed:masters] industries=${industry}`);

  const job_role = await upsertSimpleNames('job_role', JOB_ROLE_SEED);
  console.log(`[seed:masters] job_roles=${job_role}`);

  const job_area = await upsertSimpleNames('job_area', JOB_AREA_SEED);
  console.log(`[seed:masters] job_areas=${job_area}`);

  const job_title = await seedJobTitles();
  console.log(`[seed:masters] job_titles=${job_title}`);

  const colleges = await seedColleges();
  console.log(
    `[seed:masters] colleges=${colleges.college} skipped=${colleges.collegeSkipped}`,
  );

  const { refreshAllMasterCaches } = await import('../../services/master.service');
  await refreshAllMasterCaches();
  console.log('[seed:masters] catalog json refreshed');

  return {
    degree: education.degree,
    specialization: education.specialization,
    skill,
    industry,
    job_role,
    job_area,
    job_title,
    college: colleges.college,
    collegeSkipped: colleges.collegeSkipped,
  };
}
