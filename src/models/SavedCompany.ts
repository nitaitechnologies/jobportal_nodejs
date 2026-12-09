import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const savedCompanySchema = new Schema(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
    },
    companyId: {
      type: Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'saved_companies',
  },
);

savedCompanySchema.index({ candidateId: 1, companyId: 1 }, { unique: true });
savedCompanySchema.index({ candidateId: 1, createdAt: -1 });
savedCompanySchema.index({ companyId: 1 });

export type ISavedCompany = InferSchemaType<typeof savedCompanySchema>;
export type SavedCompanyModel = Model<ISavedCompany>;

export const SavedCompany: SavedCompanyModel =
  (models.SavedCompany as SavedCompanyModel) ||
  model<ISavedCompany>('SavedCompany', savedCompanySchema);
