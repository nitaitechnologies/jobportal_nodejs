import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const cyberCafeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    owner: { type: String, trim: true, default: '', maxlength: 80 },
    city: { type: String, trim: true, default: '', maxlength: 60 },
    area: { type: String, trim: true, default: '', maxlength: 120 },
    isActive: { type: Boolean, default: true },
    clickLimit: { type: Number, default: 10, min: 1, max: 1000 },
    clickCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    collection: 'cyber_cafes',
  },
);

cyberCafeSchema.index({ isActive: 1, createdAt: 1 });

export type ICyberCafe = InferSchemaType<typeof cyberCafeSchema>;
export type CyberCafeModel = Model<ICyberCafe>;

export const CyberCafe: CyberCafeModel =
  (models.CyberCafe as CyberCafeModel) || model<ICyberCafe>('CyberCafe', cyberCafeSchema);
