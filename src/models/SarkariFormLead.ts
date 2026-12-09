import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const sarkariFormLeadSchema = new Schema(
  {
    jobSlug: { type: String, required: true, trim: true, maxlength: 200 },
    jobTitle: { type: String, required: true, trim: true, maxlength: 300 },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'Candidate',
      default: null,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, default: '', maxlength: 200 },
    channel: { type: String, enum: ['request', 'call', 'whatsapp'], default: 'request' },
    cafeId: { type: Schema.Types.ObjectId, ref: 'CyberCafe', default: null },
    cafeName: { type: String, trim: true, default: '', maxlength: 120 },
    cafePhone: { type: String, trim: true, default: '', maxlength: 20 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'sarkari_form_leads',
  },
);

sarkariFormLeadSchema.index({ createdAt: -1 });
sarkariFormLeadSchema.index({ jobSlug: 1, createdAt: -1 });
sarkariFormLeadSchema.index({ phone: 1, createdAt: -1 });

export type ISarkariFormLead = InferSchemaType<typeof sarkariFormLeadSchema>;
export type SarkariFormLeadModel = Model<ISarkariFormLead>;

export const SarkariFormLead: SarkariFormLeadModel =
  (models.SarkariFormLead as SarkariFormLeadModel) ||
  model<ISarkariFormLead>('SarkariFormLead', sarkariFormLeadSchema);
