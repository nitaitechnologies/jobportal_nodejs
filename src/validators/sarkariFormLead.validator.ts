import { z } from 'zod';

export const sarkariFormLeadCreateSchema = z
  .object({
    jobSlug: z.string().trim().min(1).max(200),
    jobTitle: z.string().trim().min(1).max(300),
    candidateId: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{24}$/)
      .optional()
      .nullable(),
    name: z.string().trim().min(2).max(120),
    phone: z
      .string()
      .trim()
      .min(10)
      .max(20)
      .refine((value) => value.replace(/\D/g, '').length >= 10, {
        message: 'Phone must have at least 10 digits',
      }),
    email: z.string().trim().email().max(200).optional().nullable().or(z.literal('')),
  })
  .strict();

export const sarkariFormLeadListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  })
  .strict();

export type SarkariFormLeadCreate = z.infer<typeof sarkariFormLeadCreateSchema>;
export type SarkariFormLeadListQuery = z.infer<typeof sarkariFormLeadListQuerySchema>;
