import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { Company } from '../models/Company';
import { Employer } from '../models/Employer';
import { User } from '../models/User';
import { HTTP_STATUS } from '../constants';
import type { EmployerTeamRole } from '../constants/enums';
import { permissionsForTeamRole } from '../constants/employerPermissions';
import { AppError } from '../utils/AppError';
import { comparePassword, hashPassword } from '../utils/password';
import { createUniqueSlug } from '../utils/slug';
import type {
  EmployerLoginInput,
  EmployerLoginOtpSendInput,
  EmployerPhoneStatusInput,
  EmployerPasswordForgotInput,
  EmployerPasswordResetInput,
  EmployerLoginOtpVerifyInput,
  EmployerRegisterInput,
  EmployerVerifyOtpInput,
} from '../validators/employerAuth.validator';
import { getFeatureFlags, type FeatureFlags } from '../utils/featureFlags';
import { trackSafely } from './analytics.service';
import { authSessionService, type SessionDeviceMeta } from './authSession.service';
import { otpService } from './otp.service';
import { emailService } from './email.service';
import { referralService } from './referral.service';

const INVALID_CREDENTIALS = 'Invalid email or password';

const RESET_TTL_MS = 30 * 60 * 1000;
const resetTokens = new Map<string, { userId: string; phone: string; expiresAt: number }>();

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'your email';
  const visible = local.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(1, local.length - 1))}@${domain}`;
}

export interface EmployerAuthResult {
  accessToken: string;
  sessionId?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: 'employer';
    phoneVerified: boolean;
    emailVerified: boolean;
  };
  employer: {
    id: string;
    companyId: string;
    teamRole: EmployerTeamRole;
    designation?: string;
    permissions: string[];
    verified: boolean;
  };
  company: {
    id: string;
    name: string;
    slug: string;
    verificationStatus: string;
    status?: string;
  };
  features: FeatureFlags;
}

async function withFeatures<T extends object>(
  payload: T,
): Promise<T & { features: FeatureFlags }> {
  return { ...payload, features: await getFeatureFlags() };
}

function resolveTeamRole(input: EmployerRegisterInput): EmployerTeamRole {
  const raw = (input.teamRole ?? '').trim().toLowerCase();
  if (raw === 'hr') return 'hr';
  if (raw === 'recruiter') return 'recruiter';
  return 'owner';
}

function designationFor(role: EmployerTeamRole, explicit?: string): string {
  if (explicit?.trim()) return explicit.trim().slice(0, 120);
  if (role === 'owner') return 'Owner';
  if (role === 'hr') return 'HR';
  return 'Recruiter';
}

function mapAuthPayload(
  user: {
    _id: { toString(): string };
    name: string;
    email: string;
    phone?: string | null;
    phoneVerified?: boolean;
    emailVerified?: boolean;
  },
  employer: {
    _id: { toString(): string };
    companyId?: { toString(): string } | null;
    teamRole?: string | null;
    designation?: string | null;
    verified?: boolean;
  },
  company: {
    _id: { toString(): string };
    name: string;
    slug: string;
    verificationStatus: string;
    status?: string;
  },
  accessToken: string,
  sessionId?: string,
): Promise<EmployerAuthResult> {
  const teamRole = (employer.teamRole as EmployerTeamRole) || 'owner';
  return withFeatures({
    accessToken,
    sessionId,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      role: 'employer',
      phoneVerified: Boolean(user.phoneVerified),
      emailVerified: Boolean(user.emailVerified),
    },
    employer: {
      id: employer._id.toString(),
      companyId: (employer.companyId ?? company._id).toString(),
      teamRole,
      designation: employer.designation || undefined,
      permissions: permissionsForTeamRole(teamRole),
      verified: Boolean(employer.verified),
    },
    company: {
      id: company._id.toString(),
      name: company.name,
      slug: company.slug,
      verificationStatus: company.verificationStatus,
      status: company.status,
    },
  });
}

export class EmployerAuthService {
  async register(
    input: EmployerRegisterInput,
    meta: SessionDeviceMeta = {},
  ): Promise<EmployerAuthResult> {
    const existingByEmail = await User.findOne({ email: input.email }).select('_id');
    if (existingByEmail) {
      throw new AppError('An account with this email already exists', HTTP_STATUS.CONFLICT);
    }

    // Same phone may already be a candidate — only block a second employer.
    const existingByPhone = await User.findOne({
      phone: input.phone,
      role: 'employer',
    }).select('_id');
    if (existingByPhone) {
      throw new AppError(
        'An employer account with this phone already exists',
        HTTP_STATUS.CONFLICT,
      );
    }

    const passwordless = !input.password?.trim();
    if (passwordless) {
      // Same OTP key as login/send — Create account flow must verify mobile first.
      otpService.verify(`employer:login:${input.phone}`, input.otp);
    }

    // OTP-first signup may omit password — store a random hash so password login stays locked.
    const rawPassword = passwordless
      ? randomBytes(32).toString('hex')
      : input.password;
    const passwordHash = await hashPassword(rawPassword);
    const slug = await createUniqueSlug(input.companyName, async (value) => {
      const existing = await Company.findOne({ slug: value }).select('_id');
      return Boolean(existing);
    });

    const teamRole = resolveTeamRole(input);
    // First account for a new company is always owner (join existing via invite).
    const effectiveRole: EmployerTeamRole = 'owner';

    let createdUserId: mongoose.Types.ObjectId | null = null;
    let createdCompanyId: mongoose.Types.ObjectId | null = null;

    try {
      const user = await User.create({
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        passwordSet: !passwordless,
        role: 'employer',
        status: 'active',
        phoneVerified: passwordless,
      });
      createdUserId = user._id;

      const company = await Company.create({
        name: input.companyName,
        slug,
        verificationStatus: 'pending',
        status: 'active',
        contactEmail: input.email,
        contactPhone: input.phone,
      });
      createdCompanyId = company._id;

      const employer = await Employer.create({
        userId: user._id,
        companyId: company._id,
        teamRole: effectiveRole,
        designation: designationFor(effectiveRole, input.designation ?? teamRole),
        verified: false,
        status: 'active',
      });

      try {
        await referralService.ensureCode(user._id, 'employer');
        await referralService.creditOnSignup({
          newUserId: user._id,
          newUserRole: 'employer',
          referralCode: input.referralCode,
        });
      } catch (referralError) {
        console.error('[referral] employer signup attribution failed', referralError);
      }

      const { accessToken, sessionId } = await authSessionService.createAccessToken(
        user._id.toString(),
        'employer',
        meta,
        { maxSessions: env.employerMaxSessions },
      );

      return await mapAuthPayload(user, employer, company, accessToken, sessionId);
    } catch (error) {
      if (createdUserId) {
        await Employer.deleteOne({ userId: createdUserId }).catch(() => undefined);
        await User.deleteOne({ _id: createdUserId }).catch(() => undefined);
      }
      if (createdCompanyId) {
        await Company.deleteOne({ _id: createdCompanyId }).catch(() => undefined);
      }

      if (error instanceof AppError) {
        throw error;
      }

      if (isDuplicateKeyError(error)) {
        throw new AppError('An account with these details already exists', HTTP_STATUS.CONFLICT);
      }

      throw error;
    }
  }

  async login(
    input: EmployerLoginInput,
    meta: SessionDeviceMeta = {},
  ): Promise<EmployerAuthResult> {
    const invalid = input.phone ? 'Invalid mobile number or password' : INVALID_CREDENTIALS;
    const user = input.phone
      ? await User.findOne({ phone: input.phone, role: 'employer' }).select('+passwordHash')
      : await User.findOne({ email: input.email }).select('+passwordHash');

    if (!user || user.role !== 'employer' || user.deletedAt) {
      throw new AppError(invalid, HTTP_STATUS.UNAUTHORIZED);
    }

    if (user.status !== 'active') {
      throw new AppError(invalid, HTTP_STATUS.UNAUTHORIZED);
    }

    const employer = await Employer.findOne({ userId: user._id });
    if (!employer || employer.status !== 'active' || !employer.companyId) {
      throw new AppError(invalid, HTTP_STATUS.UNAUTHORIZED);
    }

    const company = await Company.findById(employer.companyId);
    if (!company || company.status === 'suspended') {
      throw new AppError(invalid, HTTP_STATUS.UNAUTHORIZED);
    }

    const passwordMatches = await comparePassword(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError(invalid, HTTP_STATUS.UNAUTHORIZED);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const { accessToken, sessionId } = await authSessionService.createAccessToken(
      user._id.toString(),
      'employer',
      meta,
      { maxSessions: env.employerMaxSessions },
    );

    await trackSafely({
      eventType: 'employer_login',
      userId: user._id,
      actorRole: 'employer',
      entityType: 'employer',
      entityId: employer._id,
      employerId: employer._id,
      companyId: company._id,
    });

    return await mapAuthPayload(user, employer, company, accessToken, sessionId);
  }

  async forgotPassword(
    input: EmployerPasswordForgotInput,
  ): Promise<{ sent: boolean; emailHint: string }> {
    const user = await User.findOne({
      phone: input.phone,
      role: 'employer',
    }).select('_id email status deletedAt');

    if (!user || user.deletedAt || user.status !== 'active' || !user.email) {
      throw new AppError(
        'No employer email is saved for this mobile number',
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    const token = randomBytes(24).toString('hex');
    resetTokens.set(token, {
      userId: user._id.toString(),
      phone: input.phone,
      expiresAt: Date.now() + RESET_TTL_MS,
    });

    const link = `${env.clientUrl}/?employerReset=${encodeURIComponent(token)}`;
    const hint = maskEmail(user.email);
    const subject = 'Reset your JobEver employer password';
    const text = [
      'We received a request to reset the password for your JobEver employer account.',
      '',
      'Create a new password here:',
      link,
      '',
      'This link expires in 30 minutes. If you did not ask for this, you can ignore the email.',
    ].join('\n');
    const html = `
      <div style="margin:0;padding:32px 16px;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="padding:28px 28px 8px;">
              <p style="margin:0;font-size:13px;letter-spacing:0.14em;font-weight:700;color:#3d4cc4;">JOBEVER</p>
              <h1 style="margin:12px 0 0;font-size:24px;line-height:1.3;">Create a new password</h1>
              <p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#475569;">
                Someone asked to reset the password for the employer account linked to this email.
                The link opens the same hiring sign-in, with a field to create your new password.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 8px;">
              <a href="${link}" style="display:inline-block;background:#3d4cc4;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:10px;">
                Create password
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 28px;">
              <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                This link expires in 30 minutes. If you did not request a reset, you can ignore this email and your password will stay the same.
              </p>
              <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#94a3b8;word-break:break-all;">${link}</p>
            </td>
          </tr>
        </table>
      </div>
    `;

    await emailService.sendEmail({ to: user.email, subject, text, html });
    return { sent: true, emailHint: hint };
  }

  async resetPassword(
    input: EmployerPasswordResetInput,
    meta: SessionDeviceMeta = {},
  ): Promise<EmployerAuthResult> {
    const saved = resetTokens.get(input.token);
    if (!saved || saved.expiresAt < Date.now()) {
      resetTokens.delete(input.token);
      throw new AppError('This reset link has expired. Request a new one.', HTTP_STATUS.BAD_REQUEST);
    }

    const user = await User.findById(saved.userId).select('+passwordHash role status deletedAt');
    if (!user || user.role !== 'employer' || user.deletedAt || user.status !== 'active') {
      throw new AppError('Account not found for password reset', HTTP_STATUS.BAD_REQUEST);
    }

    user.passwordHash = await hashPassword(input.password);
    user.passwordSet = true;
    await user.save();
    resetTokens.delete(input.token);

    return this.login({ email: '', phone: saved.phone, password: input.password }, meta);
  }

  async phoneStatus(
    input: EmployerPhoneStatusInput,
  ): Promise<{ registered: boolean; hasPassword: boolean }> {
    const existingEmployer = await User.findOne({
      phone: input.phone,
      role: 'employer',
    }).select('_id deletedAt status passwordSet');
    const registered = Boolean(
      existingEmployer && !existingEmployer.deletedAt && existingEmployer.status === 'active',
    );
    return {
      registered,
      hasPassword: registered && existingEmployer?.passwordSet === true,
    };
  }

  async setChosenPassword(userId: string, password: string): Promise<{ saved: true }> {
    const user = await User.findById(userId).select('+passwordHash role deletedAt status');
    if (!user || user.role !== 'employer' || user.deletedAt || user.status !== 'active') {
      throw new AppError('Employer not found', HTTP_STATUS.NOT_FOUND);
    }
    user.passwordHash = await hashPassword(password);
    user.passwordSet = true;
    await user.save();
    return { saved: true };
  }

  async sendLoginOtp(input: EmployerLoginOtpSendInput): Promise<{
    phone: string;
    expiresIn: number;
    dummy: boolean;
    channel: 'sms' | 'email' | 'none';
    isNewUser: boolean;
    /** Employer account for this phone, if any. Candidate-only numbers still get employer OTP. */
    accountRole?: 'employer' | 'candidate' | null;
  }> {
    const existingEmployer = await User.findOne({
      phone: input.phone,
      role: 'employer',
    }).select('_id status deletedAt');

    if (existingEmployer && !existingEmployer.deletedAt) {
      // Validates employer + company are active; throws 403 if blocked.
      await this.lookupPhoneForEmployerOtp(input.phone);
      const result = otpService.send(`employer:login:${input.phone}`, {
        destination: input.phone,
        channel: 'sms',
        purpose: 'employer_login',
      });
      return {
        phone: input.phone,
        expiresIn: result.expiresIn,
        dummy: result.dummy,
        channel: result.channel,
        isNewUser: false,
        accountRole: 'employer',
      };
    }

    // No employer yet (phone may still be a candidate) → hiring register after OTP.
    const result = otpService.send(`employer:login:${input.phone}`, {
      destination: input.phone,
      channel: 'sms',
      purpose: 'employer_login',
    });
    return {
      phone: input.phone,
      expiresIn: result.expiresIn,
      dummy: result.dummy,
      channel: result.channel,
      isNewUser: true,
      accountRole: null,
    };
  }

  async verifyLoginOtp(
    input: EmployerLoginOtpVerifyInput,
    meta: SessionDeviceMeta = {},
  ): Promise<EmployerAuthResult> {
    const existing = await this.lookupPhoneForEmployerOtp(input.phone);
    const name = input.name?.trim() ?? '';

    if (!existing && name.length < 2) {
      throw new AppError(
        'Name is required for first-time mobile signup',
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    otpService.verify(`employer:login:${input.phone}`, input.otp);

    if (existing) {
      const { user, employer, company } = existing;
      user.phoneVerified = true;
      user.lastLoginAt = new Date();
      await user.save();

      const { accessToken, sessionId } = await authSessionService.createAccessToken(
        user._id.toString(),
        'employer',
        meta,
        { maxSessions: env.employerMaxSessions },
      );

      await trackSafely({
        eventType: 'employer_login',
        userId: user._id,
        actorRole: 'employer',
        entityType: 'employer',
        entityId: employer._id,
        employerId: employer._id,
        companyId: company._id,
      });

      return await mapAuthPayload(user, employer, company, accessToken, sessionId);
    }

    return this.createEmployerFromPhoneOtp(input.phone, name, meta);
  }

  private async lookupPhoneForEmployerOtp(phone: string) {
    const user = await User.findOne({ phone, role: 'employer' });
    if (!user || user.deletedAt) return null;

    if (user.status !== 'active') {
      throw new AppError('Employer access denied', HTTP_STATUS.FORBIDDEN);
    }

    const employer = await Employer.findOne({ userId: user._id });
    if (!employer || employer.status !== 'active' || !employer.companyId) {
      throw new AppError('Employer access denied', HTTP_STATUS.FORBIDDEN);
    }

    const company = await Company.findById(employer.companyId);
    if (!company || company.status === 'suspended') {
      throw new AppError('Employer access denied', HTTP_STATUS.FORBIDDEN);
    }

    return { user, employer, company };
  }

  private async createEmployerFromPhoneOtp(
    phone: string,
    name: string,
    meta: SessionDeviceMeta,
  ): Promise<EmployerAuthResult> {
    const email = `employer.otp.${phone}@workindia.local`;
    const passwordHash = await hashPassword(randomBytes(32).toString('hex'));
    const slug = await createUniqueSlug(name, async (value) => {
      const found = await Company.findOne({ slug: value }).select('_id');
      return Boolean(found);
    });

    let createdUserId: mongoose.Types.ObjectId | null = null;
    let createdCompanyId: mongoose.Types.ObjectId | null = null;

    try {
      const user = await User.create({
        name,
        email,
        phone,
        passwordHash,
        role: 'employer',
        status: 'active',
        phoneVerified: true,
        lastLoginAt: new Date(),
      });
      createdUserId = user._id;

      const company = await Company.create({
        name,
        slug,
        verificationStatus: 'pending',
        status: 'active',
        contactPhone: phone,
      });
      createdCompanyId = company._id;

      const employer = await Employer.create({
        userId: user._id,
        companyId: company._id,
        teamRole: 'owner',
        designation: designationFor('owner'),
        verified: true,
        status: 'active',
      });

      try {
        await referralService.ensureCode(user._id, 'employer');
      } catch (referralError) {
        console.error('[referral] employer OTP signup code failed', referralError);
      }

      const { accessToken, sessionId } = await authSessionService.createAccessToken(
        user._id.toString(),
        'employer',
        meta,
        { maxSessions: env.employerMaxSessions },
      );

      await trackSafely({
        eventType: 'employer_login',
        userId: user._id,
        actorRole: 'employer',
        entityType: 'employer',
        entityId: employer._id,
        employerId: employer._id,
        companyId: company._id,
      });

      return await mapAuthPayload(user, employer, company, accessToken, sessionId);
    } catch (error) {
      if (createdUserId) {
        await Employer.deleteOne({ userId: createdUserId }).catch(() => undefined);
        await User.deleteOne({ _id: createdUserId }).catch(() => undefined);
      }
      if (createdCompanyId) {
        await Company.deleteOne({ _id: createdCompanyId }).catch(() => undefined);
      }

      if (error instanceof AppError) throw error;
      if (isDuplicateKeyError(error)) {
        throw new AppError('An account with this phone already exists', HTTP_STATUS.CONFLICT);
      }
      throw error;
    }
  }

  async getProfile(userId: string): Promise<Omit<EmployerAuthResult, 'accessToken' | 'sessionId'>> {
    const [user, employer] = await Promise.all([
      User.findById(userId).select('name email phone role status deletedAt phoneVerified emailVerified'),
      Employer.findOne({ userId }),
    ]);

    if (!user || user.role !== 'employer' || user.deletedAt || !employer || !employer.companyId) {
      throw new AppError('Employer not found', HTTP_STATUS.NOT_FOUND);
    }

    if (user.status !== 'active' || employer.status !== 'active') {
      throw new AppError('Employer access denied', HTTP_STATUS.FORBIDDEN);
    }

    const company = await Company.findById(employer.companyId);
    if (!company) {
      throw new AppError('Employer not found', HTTP_STATUS.NOT_FOUND);
    }

    const mapped = await mapAuthPayload(user, employer, company, '');
    const { accessToken: _token, sessionId: _sid, ...rest } = mapped;
    return rest;
  }

  async sendVerificationOtp(userId: string, channel: 'phone' | 'email') {
    const user = await User.findById(userId).select('phone email role status');
    if (!user || user.role !== 'employer' || user.status !== 'active') {
      throw new AppError('Employer not found', HTTP_STATUS.NOT_FOUND);
    }

    if (channel === 'phone') {
      const phone = (user.phone ?? '').trim();
      if (!phone) {
        throw new AppError('Add a phone number to your profile first', HTTP_STATUS.BAD_REQUEST);
      }
      const result = otpService.send(`employer:phone:${phone}`, {
        destination: phone,
        channel: 'sms',
        purpose: 'employer_phone_verify',
      });
      return { destination: phone.replace(/.(?=.{4})/g, '•'), ...result, channel };
    }

    const email = (user.email ?? '').trim().toLowerCase();
    if (!email) {
      throw new AppError('Add an email to your profile first', HTTP_STATUS.BAD_REQUEST);
    }
    const result = otpService.send(`employer:email:${email}`, {
      destination: email,
      channel: 'email',
      purpose: 'employer_email_verify',
    });
    return { destination: email.replace(/(?<=.).(?=[^@]*?@)/g, '•'), ...result, channel };
  }

  async verifyContact(
    userId: string,
    input: EmployerVerifyOtpInput,
  ): Promise<{ phoneVerified: boolean; emailVerified: boolean; verified: boolean }> {
    const user = await User.findById(userId).select('phone email role status phoneVerified emailVerified');
    if (!user || user.role !== 'employer' || user.status !== 'active') {
      throw new AppError('Employer not found', HTTP_STATUS.NOT_FOUND);
    }

    if (input.channel === 'phone') {
      const phone = (user.phone ?? '').trim();
      otpService.verify(`employer:phone:${phone}`, input.otp);
      user.phoneVerified = true;
    } else {
      const email = (user.email ?? '').trim().toLowerCase();
      otpService.verify(`employer:email:${email}`, input.otp);
      user.emailVerified = true;
    }
    await user.save();

    const employer = await Employer.findOne({ userId: user._id });
    if (employer) {
      employer.verified = Boolean(user.phoneVerified || user.emailVerified);
      await employer.save();
    }

    return {
      phoneVerified: Boolean(user.phoneVerified),
      emailVerified: Boolean(user.emailVerified),
      verified: Boolean(employer?.verified),
    };
  }

  async logout(userId: string, sessionId?: string) {
    if (sessionId) {
      return authSessionService.revoke(sessionId, userId);
    }
    return { revoked: false };
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

export const employerAuthService = new EmployerAuthService();
