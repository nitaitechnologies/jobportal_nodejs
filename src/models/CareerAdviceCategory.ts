import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const careerAdviceCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true, collection: 'career_advice_categories' },
);

careerAdviceCategorySchema.index({ slug: 1 }, { unique: true });
careerAdviceCategorySchema.index({ name: 1 }, { unique: true });

export type ICareerAdviceCategory = InferSchemaType<typeof careerAdviceCategorySchema>;
export type CareerAdviceCategoryModel = Model<ICareerAdviceCategory>;
export const CareerAdviceCategory: CareerAdviceCategoryModel =
  (models.CareerAdviceCategory as CareerAdviceCategoryModel) ||
  model<ICareerAdviceCategory>('CareerAdviceCategory', careerAdviceCategorySchema);
