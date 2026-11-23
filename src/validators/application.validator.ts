import { z } from 'zod';
import { APPLICATION_STATUSES } from '../constants/enums';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format');

export const applicationApplySchema = z
  .object({
    coverLetter: z.string().trim().max(10000).optional().default(''),
    answers: z
      .array(
        z
          .object({
            question: z.string().trim().min(1).max(500),
            answer: z.string().trim().max(5000).optional().default(''),
          })
          .strict(),
      )
      .max(20)
      .optional()
      .default([]),
    /** Optional own resume media:id or http(s) URL; defaults to candidate profile resume. */
    resume: z.string().trim().max(500).optional(),
    /** Optional own video resume media:id; defaults to candidate profile video resume when feature enabled. */
    videoResume: z.string().trim().max(500).optional(),
    /** Optional voice intro media:id; omit → profile voice; empty string → no voice. */
    voiceIntro: z.string().trim().max(500).optional(),
  })
  .strict();

export const applicationStatusUpdateSchema = z
  .object({
    status: z.enum(APPLICATION_STATUSES),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === 'applied' || value.status === 'withdrawn') {
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Employers cannot set this status through this endpoint',
      });
    }
  });

/** Employer sources a database/unlocked candidate into the Applicants pipeline. */
export const employerSourceApplicationSchema = z
  .object({
    candidateId: objectIdSchema,
    jobId: objectIdSchema,
    status: z.enum(APPLICATION_STATUSES).optional().default('shortlisted'),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === 'applied' || value.status === 'withdrawn') {
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Use a pipeline stage such as shortlisted, interview, hired, or rejected',
      });
    }
  });

export const applicationNotesUpdateSchema = z
  .object({
    text: z.string().trim().min(1).max(5000),
  })
  .strict();

/** Internal recruiter rating 1–5 (sheet 332). */
export const applicationInternalRatingSchema = z
  .object({
    rating: z.union([z.number().int().min(1).max(5), z.null()]),
  })
  .strict();

export const applicationNoteIdParamSchema = z.object({
  id: objectIdSchema,
  noteId: z.union([objectIdSchema, z.literal('server-note')]),
});

export const applicationBulkStatusSchema = z
  .object({
    ids: z.array(objectIdSchema).min(1).max(50),
    status: z.enum(APPLICATION_STATUSES),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === 'applied' || value.status === 'withdrawn') {
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Employers cannot set this status through this endpoint',
      });
    }
  });

export const applicationBulkMessageSchema = z
  .object({
    ids: z.array(objectIdSchema).min(1).max(50),
    body: z.string().trim().min(1).max(4000),
  })
  .strict();

export const employerApplicationStatsQuerySchema = z
  .object({
    jobId: objectIdSchema.optional(),
  })
  .strict();

export const employerApplicationExportQuerySchema = z
  .object({
    status: z.enum(APPLICATION_STATUSES).optional(),
    jobId: objectIdSchema.optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict();

export const candidateApplicationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    status: z.enum(APPLICATION_STATUSES).optional(),
    jobId: objectIdSchema.optional(),
  })
  .strict();

export const employerApplicationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    status: z.enum(APPLICATION_STATUSES).optional(),
    jobId: objectIdSchema.optional(),
    /** Keyword search across candidate name, headline, skills, job title. */
    q: z.string().trim().max(120).optional(),
  })
  .strict();

export const applicationIdParamSchema = z.object({
  id: objectIdSchema,
});

export const jobIdParamSchema = z.object({
  jobId: objectIdSchema,
});

export type ApplicationApplyInput = z.infer<typeof applicationApplySchema>;
export type ApplicationStatusUpdateInput = z.infer<typeof applicationStatusUpdateSchema>;
export type EmployerSourceApplicationInput = z.infer<typeof employerSourceApplicationSchema>;
export type ApplicationNotesUpdateInput = z.infer<typeof applicationNotesUpdateSchema>;
export type ApplicationInternalRatingInput = z.infer<typeof applicationInternalRatingSchema>;
export type ApplicationBulkStatusInput = z.infer<typeof applicationBulkStatusSchema>;
export type ApplicationBulkMessageInput = z.infer<typeof applicationBulkMessageSchema>;
export type EmployerApplicationStatsQuery = z.infer<typeof employerApplicationStatsQuerySchema>;
export type EmployerApplicationExportQuery = z.infer<typeof employerApplicationExportQuerySchema>;
export type CandidateApplicationQuery = z.infer<typeof candidateApplicationQuerySchema>;
export type EmployerApplicationQuery = z.infer<typeof employerApplicationQuerySchema>;

export const APPLICATION_FORBIDDEN_FIELDS = [
  'candidateId',
  'jobId',
  'employerId',
  'companyId',
  'status',
  'appliedAt',
  'viewedAt',
  'shortlistedAt',
  'interviewAt',
  'rejectedAt',
  'hiredAt',
  'notes',
  'internalNotes',
  'statusHistory',
  'source',
  'createdAt',
  'updatedAt',
  '_id',
  'id',
] as const;
