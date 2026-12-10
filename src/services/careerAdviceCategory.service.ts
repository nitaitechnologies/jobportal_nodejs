import { HTTP_STATUS } from '../constants';
import { CareerAdviceCategory } from '../models/CareerAdviceCategory';
import { AppError } from '../utils/AppError';
import { slugify } from '../utils/slug';
import type {
  CareerAdviceCategoryInput,
  CareerAdviceCategoryUpdateInput,
} from '../validators/careerAdvice.validator';

function mapCategory(doc: {
  _id: { toString(): string };
  name: string;
  slug: string;
  status?: string;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    status: doc.status === 'inactive' ? 'inactive' : 'active',
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

async function assertUnique(name: string, slug: string, excludeId?: string) {
  const clash = await CareerAdviceCategory.findOne({
    $or: [{ name }, { slug }],
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).select('_id name slug');
  if (!clash) return;
  if (clash.slug === slug) {
    throw new AppError('A category with this slug already exists', HTTP_STATUS.CONFLICT);
  }
  throw new AppError('A category with this name already exists', HTTP_STATUS.CONFLICT);
}

export class CareerAdviceCategoryService {
  async list() {
    const rows = await CareerAdviceCategory.find().sort({ name: 1 }).lean();
    return { categories: rows.map((row) => mapCategory(row)) };
  }

  async create(input: CareerAdviceCategoryInput) {
    const name = input.name.trim();
    const slug = slugify(input.slug?.trim() || name);
    await assertUnique(name, slug);
    const doc = await CareerAdviceCategory.create({ name, slug });
    return { category: mapCategory(doc) };
  }

  async update(id: string, input: CareerAdviceCategoryUpdateInput) {
    const doc = await CareerAdviceCategory.findById(id);
    if (!doc) throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    const name = input.name?.trim() || doc.name;
    const slug = input.slug?.trim() ? slugify(input.slug) : doc.slug;
    await assertUnique(name, slug, doc.id);
    doc.name = name;
    doc.slug = slug;
    if (input.status) doc.status = input.status;
    await doc.save();
    return { category: mapCategory(doc) };
  }

  async remove(id: string) {
    const doc = await CareerAdviceCategory.findByIdAndDelete(id);
    if (!doc) throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    return { id };
  }
}

export const careerAdviceCategoryService = new CareerAdviceCategoryService();
