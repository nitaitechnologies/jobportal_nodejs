import { z } from 'zod';

const phoneSchema = z
  .string()
  .trim()
  .min(10)
  .max(20)
  .refine((value) => value.replace(/\D/g, '').length >= 10, {
    message: 'Phone must have at least 10 digits',
  });

export const cyberCafeCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    owner: z.string().trim().max(80).optional().default(''),
    city: z.string().trim().max(60).optional().default(''),
    area: z.string().trim().max(120).optional().default(''),
    clickLimit: z.coerce.number().int().min(1).max(1000).optional().default(10),
  })
  .strict();

export const cyberCafeUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: phoneSchema.optional(),
    owner: z.string().trim().max(80).optional(),
    city: z.string().trim().max(60).optional(),
    area: z.string().trim().max(120).optional(),
    isActive: z.boolean().optional(),
    clickLimit: z.coerce.number().int().min(1).max(1000).optional(),
    clickCount: z.coerce.number().int().min(0).max(1000).optional(),
  })
  .strict();

export const cyberCafeIdParamsSchema = z
  .object({
    id: z.string().trim().regex(/^[a-fA-F0-9]{24}$/),
  })
  .strict();

export const partnerClickSchema = z
  .object({
    channel: z.enum(['call', 'whatsapp']),
    jobSlug: z.string().trim().min(1).max(200),
    jobTitle: z.string().trim().min(1).max(300),
    candidateId: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{24}$/)
      .optional()
      .nullable(),
    name: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    email: z.string().trim().email().max(200).optional().nullable().or(z.literal('')),
  })
  .strict();

export type CyberCafeCreate = z.infer<typeof cyberCafeCreateSchema>;
export type CyberCafeUpdate = z.infer<typeof cyberCafeUpdateSchema>;
export type PartnerClick = z.infer<typeof partnerClickSchema>;
