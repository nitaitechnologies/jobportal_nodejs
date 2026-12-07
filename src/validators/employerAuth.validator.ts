import { z } from 'zod';
import { optionalReferralCode } from './referral.validator';
import { isValidPhone, normalizePhone } from '../utils/phone';

export const employerRegisterSchema = z.object({
  name: z
    .union([z.string(), z.undefined(), z.null()])
    .transform((value) => (typeof value === 'string' ? value.trim() : ''))
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Name is required' });
        return;
      }
      if (value.length < 2) {
        ctx.addIssue({ code: 'custom', message: 'Name must be at least 2 characters' });
      }
      if (value.length > 120) {
        ctx.addIssue({ code: 'custom', message: 'Name must be at most 120 characters' });
      }
    }),
  email: z
    .union([z.string(), z.undefined(), z.null()])
    .transform((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Email is required' });
        return;
      }
      if (!z.string().email().safeParse(value).success) {
        ctx.addIssue({ code: 'custom', message: 'Invalid email format' });
      }
    }),
  phone: z
    .union([z.string(), z.undefined(), z.null()])
    .transform((value) => (typeof value === 'string' ? normalizePhone(value) : ''))
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Phone is required' });
        return;
      }
      if (!isValidPhone(value)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Phone must be a valid 10-digit mobile number',
        });
      }
    }),
  /**
   * Optional when the employer signed up via mobile OTP.
   * Empty / omitted → server stores a random unusable password hash.
   * `.optional()` must come before transform so Zod 4 allows a missing key.
   */
  password: z
    .union([z.string(), z.undefined(), z.null()])
    .optional()
    .transform((value) => (typeof value === 'string' ? value : ''))
    .superRefine((value, ctx) => {
      if (!value) return;
      if (value.length < 8) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must be at least 8 characters',
        });
      }
      if (value.length > 128) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must be at most 128 characters',
        });
      }
      if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must include at least one letter and one number',
        });
      }
    }),
  companyName: z
    .union([z.string(), z.undefined(), z.null()])
    .transform((value) => (typeof value === 'string' ? value.trim() : ''))
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Company name is required' });
        return;
      }
      if (value.length < 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'Company name must be at least 2 characters',
        });
      }
      if (value.length > 200) {
        ctx.addIssue({
          code: 'custom',
          message: 'Company name must be at most 200 characters',
        });
      }
    }),
  /**
   * Required for passwordless (OTP) signup. Verified against the login OTP
   * sent to this phone before the account is created.
   */
  otp: z
    .union([z.string(), z.undefined(), z.null()])
    .optional()
    .transform((value) => (typeof value === 'string' ? value.trim() : '')),
  /** Optional UI job role → mapped to designation; new companies always start as owner. */
  teamRole: z.enum(['owner', 'hr', 'recruiter']).optional(),
  designation: z.string().trim().max(120).optional(),
  referralCode: optionalReferralCode,
}).superRefine((value, ctx) => {
  // Passwordless signup must prove phone ownership via OTP.
  if (!value.password && !value.otp) {
    ctx.addIssue({
      code: 'custom',
      path: ['otp'],
      message: 'OTP is required to create an employer account',
    });
  }
  if (value.otp && (value.otp.length < 4 || value.otp.length > 8)) {
    ctx.addIssue({
      code: 'custom',
      path: ['otp'],
      message: 'OTP must be 4–8 digits',
    });
  }
});

export const employerLoginSchema = z.object({
  email: z
    .union([z.string(), z.undefined(), z.null()])
    .optional()
    .transform((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
    .superRefine((value, ctx) => {
      if (!value) return;
      if (!z.string().email().safeParse(value).success) {
        ctx.addIssue({ code: 'custom', message: 'Invalid email format' });
      }
    }),
  phone: z
    .union([z.string(), z.undefined(), z.null()])
    .optional()
    .transform((value) => (typeof value === 'string' ? normalizePhone(value) : ''))
    .superRefine((value, ctx) => {
      if (!value) return;
      if (!isValidPhone(value)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Phone must be a valid 10-digit mobile number',
        });
      }
    }),
  password: z
    .union([z.string(), z.undefined(), z.null()])
    .transform((value) => (typeof value === 'string' ? value : ''))
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Password is required' });
        return;
      }
      if (value.length < 8) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must be at least 8 characters',
        });
      }
      if (value.length > 128) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must be at most 128 characters',
        });
      }
    }),
}).superRefine((value, ctx) => {
  if (!value.email && !value.phone) {
    ctx.addIssue({
      code: 'custom',
      path: ['email'],
      message: 'Email or phone is required',
    });
  }
});

const employerLoginPhone = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (typeof value === 'string' ? normalizePhone(value) : ''))
  .superRefine((value, ctx) => {
    if (!value) {
      ctx.addIssue({ code: 'custom', message: 'Phone is required' });
      return;
    }
    if (!isValidPhone(value)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Phone must be a valid 10-digit mobile number',
      });
    }
  });

/** Public phone OTP sign-in. Separate from authenticated contact verification. */
export const employerLoginOtpSendSchema = z
  .object({
    phone: employerLoginPhone,
  })
  .strict();

export const employerPasswordForgotSchema = z
  .object({
    phone: employerLoginPhone,
  })
  .strict();

export const employerSetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
  })
  .strict();

export const employerPasswordResetSchema = z
  .object({
    token: z.string().trim().min(20).max(200),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
  })
  .strict();

/** Lookup only — does not send an OTP. */
export const employerPhoneStatusSchema = z
  .object({
    phone: employerLoginPhone,
  })
  .strict();

export const employerLoginOtpVerifySchema = z
  .object({
    phone: employerLoginPhone,
    otp: z.string().trim().min(4).max(8),
    name: z
      .union([z.string(), z.undefined(), z.null()])
      .optional()
      .transform((value) => (typeof value === 'string' ? value.trim() : ''))
      .superRefine((value, ctx) => {
        if (!value) return;
        if (value.length < 2) {
          ctx.addIssue({ code: 'custom', message: 'Name must be at least 2 characters' });
        }
        if (value.length > 120) {
          ctx.addIssue({ code: 'custom', message: 'Name must be at most 120 characters' });
        }
      }),
  })
  .strict();

export const employerOtpSendSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
  })
  .strict();

export const employerOtpVerifySchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    otp: z.string().trim().min(4).max(8),
  })
  .strict();

export type EmployerRegisterInput = z.infer<typeof employerRegisterSchema>;
export type EmployerLoginInput = z.infer<typeof employerLoginSchema>;
export type EmployerLoginOtpSendInput = z.infer<typeof employerLoginOtpSendSchema>;
export type EmployerPhoneStatusInput = z.infer<typeof employerPhoneStatusSchema>;
export type EmployerPasswordForgotInput = z.infer<typeof employerPasswordForgotSchema>;
export type EmployerPasswordResetInput = z.infer<typeof employerPasswordResetSchema>;
export type EmployerSetPasswordInput = z.infer<typeof employerSetPasswordSchema>;
export type EmployerLoginOtpVerifyInput = z.infer<typeof employerLoginOtpVerifySchema>;
export type EmployerOtpSendInput = z.infer<typeof employerOtpSendSchema>;
export type EmployerVerifyOtpInput = z.infer<typeof employerOtpVerifySchema>;
