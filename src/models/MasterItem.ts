import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';
import { slugify } from '../utils/slug';

export const MASTER_KINDS = [
  'degree',
  'specialization',
  'college',
  'skill',
  'industry',
  'job_role',
  'job_title',
  'job_area',
] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];

export const MASTER_STATUSES = ['active', 'pending', 'archived'] as const;
export type MasterStatus = (typeof MASTER_STATUSES)[number];

export const MASTER_SOURCES = ['user', 'admin', 'seed'] as const;
export type MasterSource = (typeof MASTER_SOURCES)[number];

/** Education levels used when kind is degree. */
export const MASTER_EDUCATION_LEVELS = [
  '10th-or-below',
  '12th',
  'diploma',
  'iti',
  'graduate',
  'post-graduate',
] as const;
export type MasterEducationLevel = (typeof MASTER_EDUCATION_LEVELS)[number];

export function normalizeMasterName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

const masterItemSchema = new Schema(
  {
    kind: {
      type: String,
      enum: MASTER_KINDS,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 320,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 220,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'MasterItem',
      default: null,
      index: true,
    },
    /** Job title → area-of-work role ids. */
    roleIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'MasterItem' }],
      default: [],
    },
    aliases: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    /** Degree education level (degrees only). */
    level: {
      type: String,
      enum: MASTER_EDUCATION_LEVELS,
      default: null,
    },
    /**
     * Stable external id for seeded rows (e.g. AISHE code `C-22936`).
     * Used for idempotent upserts when display names collide.
     */
    externalKey: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80,
    },
    sortOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: MASTER_STATUSES,
      default: 'active',
      index: true,
    },
    source: {
      type: String,
      enum: MASTER_SOURCES,
      default: 'admin',
    },
    /** When this row was merged into another master item. */
    mergedIntoId: {
      type: Schema.Types.ObjectId,
      ref: 'MasterItem',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'master_items',
  },
);

masterItemSchema.pre('validate', function preValidate() {
  if (this.name) {
    this.normalizedName = normalizeMasterName(this.name);
    if (!this.slug) {
      this.slug = slugify(this.name);
    }
  }
});

masterItemSchema.index(
  { kind: 1, parentId: 1, normalizedName: 1 },
  { unique: true },
);
masterItemSchema.index({ kind: 1, slug: 1 }, { unique: true });
masterItemSchema.index(
  { kind: 1, externalKey: 1 },
  {
    unique: true,
    partialFilterExpression: { externalKey: { $type: 'string' } },
  },
);
masterItemSchema.index({ kind: 1, status: 1, sortOrder: 1 });
masterItemSchema.index({ kind: 1, level: 1, status: 1 });

export type IMasterItem = InferSchemaType<typeof masterItemSchema>;
export type MasterItemModel = Model<IMasterItem>;

export const MasterItem: MasterItemModel =
  (models.MasterItem as MasterItemModel) || model<IMasterItem>('MasterItem', masterItemSchema);
