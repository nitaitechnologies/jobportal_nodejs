import { z } from 'zod';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format');

export const savedCompanyIdParamSchema = z.object({
  companyId: objectIdSchema,
});

export const savedCompanyListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  })
  .strict();

export type SavedCompanyIdParam = z.infer<typeof savedCompanyIdParamSchema>;
export type SavedCompanyListQuery = z.infer<typeof savedCompanyListQuerySchema>;
