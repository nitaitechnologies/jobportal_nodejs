import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

/** Marketing pages stored as JSON so the site does not ship a local catalog. */
const siteContentSchema = new Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 80 },
    body: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, collection: 'site_content' },
);

siteContentSchema.index({ key: 1 }, { unique: true });

export type ISiteContent = InferSchemaType<typeof siteContentSchema>;
export type SiteContentModel = Model<ISiteContent>;

export const SiteContent: SiteContentModel =
  (models.SiteContent as SiteContentModel) || model<ISiteContent>('SiteContent', siteContentSchema);
