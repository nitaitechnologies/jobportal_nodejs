import mongoose from 'mongoose';
import {
  getMasterById,
  getMasterNameById,
  resolveMasterItem,
} from '../services/master.service';
import type { MasterEducationLevel, MasterKind } from '../models/MasterItem';

export type NamedMasterRef = {
  id: string | null;
  name: string;
};

/**
 * Prefer an existing id (load canonical name), else resolve/create from name.
 */
export async function stampMasterRef(input: {
  kind: MasterKind;
  id?: string | null;
  name?: string | null;
  parentId?: string | null;
  level?: MasterEducationLevel | null;
}): Promise<NamedMasterRef> {
  const id = input.id?.trim() || null;
  const name = input.name?.trim() || '';

  if (id && mongoose.isValidObjectId(id)) {
    const item = await getMasterById(id);
    if (item) {
      return { id: item.id, name: item.name };
    }
  }

  if (!name) {
    return { id: null, name: '' };
  }

  const item = await resolveMasterItem({
    kind: input.kind,
    name,
    parentId: input.parentId,
    level: input.level,
    source: 'user',
    status: 'pending',
  });
  return { id: item.id, name: item.name };
}

export async function stampMasterList(input: {
  kind: MasterKind;
  ids?: string[] | null;
  names?: string[] | null;
}): Promise<{ ids: string[]; names: string[] }> {
  const ids = (input.ids ?? []).map((v) => v.trim()).filter(Boolean);
  const names = (input.names ?? []).map((v) => v.trim()).filter(Boolean);

  if (ids.length > 0) {
    const stamped: NamedMasterRef[] = [];
    for (const id of ids) {
      const name = await getMasterNameById(id);
      if (name) stamped.push({ id, name });
    }
    if (stamped.length > 0) {
      return {
        ids: stamped.map((s) => s.id!).filter(Boolean),
        names: stamped.map((s) => s.name),
      };
    }
  }

  const resolved: NamedMasterRef[] = [];
  for (const name of names) {
    resolved.push(await stampMasterRef({ kind: input.kind, name }));
  }
  return {
    ids: resolved.map((s) => s.id!).filter(Boolean),
    names: resolved.map((s) => s.name),
  };
}

export type EducationStampInput = {
  degree: string;
  degreeId?: string | null;
  fieldOfStudy?: string;
  fieldOfStudyId?: string | null;
  institution: string;
  institutionId?: string | null;
  startYear?: number;
  endYear?: number;
  grade?: string;
  description?: string;
  level?: MasterEducationLevel | null;
};

export async function stampEducationEntry<T extends EducationStampInput>(
  entry: T,
): Promise<
  T & {
    degreeId: string | null;
    fieldOfStudyId: string | null;
    institutionId: string | null;
  }
> {
  const degree = await stampMasterRef({
    kind: 'degree',
    id: entry.degreeId,
    name: entry.degree,
    level: entry.level,
  });
  const field = await stampMasterRef({
    kind: 'specialization',
    id: entry.fieldOfStudyId,
    name: entry.fieldOfStudy,
    parentId: degree.id,
  });
  const institution = await stampMasterRef({
    kind: 'college',
    id: entry.institutionId,
    name: entry.institution,
  });

  return {
    ...entry,
    degree: degree.name || entry.degree,
    degreeId: degree.id,
    fieldOfStudy: field.name || entry.fieldOfStudy || '',
    fieldOfStudyId: field.id,
    institution: institution.name || entry.institution,
    institutionId: institution.id,
  };
}
