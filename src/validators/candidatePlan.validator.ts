import { z } from 'zod';

export const candidatePlanCheckoutSchema = z
  .object({
    planId: z.string().trim().min(1).max(80),
    variantId: z.string().trim().min(1).max(80),
    promoCode: z.string().trim().max(40).optional(),
    coinsUsed: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export type CandidatePlanCheckoutInput = z.infer<typeof candidatePlanCheckoutSchema>;
