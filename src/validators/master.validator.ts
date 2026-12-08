import { z } from 'zod';
import {
  MASTER_EDUCATION_LEVELS,
  MASTER_KINDS,
  MASTER_SOURCES,
  MASTER_STATUSES,
} from '../models/MasterItem';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format');

export const masterListQuerySchema = z
  .object({
    kind: z.enum(MASTER_KINDS),
    q: z.string().trim().max(120).optional(),
    parentId: objectIdSchema.optional(),
    level: z.enum(MASTER_EDUCATION_LEVELS).optional(),
    status: z.enum(MASTER_STATUSES).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  })
  .strict();

export const masterResolveSchema = z
  .object({
    kind: z.enum(MASTER_KINDS),
    name: z.string().trim().min(1).max(300),
    parentId: objectIdSchema.optional(),
    level: z.enum(MASTER_EDUCATION_LEVELS).optional(),
  })
  .strict();

export const masterCreateSchema = z
  .object({
    kind: z.enum(MASTER_KINDS),
    name: z.string().trim().min(1).max(300),
    slug: z
      .string()
      .trim()
      .max(220)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format')
      .optional(),
    parentId: objectIdSchema.optional().nullable(),
    roleIds: z.array(objectIdSchema).max(50).optional().default([]),
    aliases: z.array(z.string().trim().min(1).max(120)).max(30).optional().default([]),
    level: z.enum(MASTER_EDUCATION_LEVELS).optional().nullable(),
    externalKey: z.string().trim().min(1).max(80).optional().nullable(),
    sortOrder: z.number().int().min(0).max(100000).optional().default(0),
    status: z.enum(MASTER_STATUSES).optional().default('active'),
    source: z.enum(MASTER_SOURCES).optional().default('admin'),
  })
  .strict();

export const masterUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(300).optional(),
    slug: z
      .string()
      .trim()
      .max(220)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format')
      .optional(),
    parentId: objectIdSchema.optional().nullable(),
    roleIds: z.array(objectIdSchema).max(50).optional(),
    aliases: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
    level: z.enum(MASTER_EDUCATION_LEVELS).optional().nullable(),
    externalKey: z.string().trim().min(1).max(80).optional().nullable(),
    sortOrder: z.number().int().min(0).max(100000).optional(),
    status: z.enum(MASTER_STATUSES).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({ code: 'custom', message: 'At least one field is required' });
    }
  });

export const masterMergeSchema = z
  .object({
    targetId: objectIdSchema,
  })
  .strict();

export const masterIdParamSchema = z.object({ id: objectIdSchema });

export type MasterListQuery = z.infer<typeof masterListQuerySchema>;
export type MasterResolveInput = z.infer<typeof masterResolveSchema>;
export type MasterCreateInput = z.infer<typeof masterCreateSchema>;
export type MasterUpdateInput = z.infer<typeof masterUpdateSchema>;
export type MasterMergeInput = z.infer<typeof masterMergeSchema>;
