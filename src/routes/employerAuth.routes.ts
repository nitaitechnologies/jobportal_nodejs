import { Router } from 'express';
import { employerAuthController } from '../controllers/employerAuth.controller';
import { employerTeamController } from '../controllers/employerTeam.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireEmployer } from '../middlewares/employerAuth.middleware';
import { authRateLimiter } from '../middlewares/rateLimit.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateObjectIdParam } from '../middlewares/objectIdParam.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  employerLoginOtpSendSchema,
  employerPhoneStatusSchema,
  employerPasswordForgotSchema,
  employerPasswordResetSchema,
  employerSetPasswordSchema,
  employerLoginOtpVerifySchema,
  employerLoginSchema,
  employerOtpSendSchema,
  employerOtpVerifySchema,
  employerRegisterSchema,
} from '../validators/employerAuth.validator';
import { employerTeamAcceptSchema } from '../validators/employerTeam.validator';

const employerAuthRouter = Router();

employerAuthRouter.post(
  '/register',
  authRateLimiter,
  validateBody(employerRegisterSchema),
  (req, res, next) => {
    void employerAuthController.register(req, res, next);
  },
);

employerAuthRouter.post(
  '/login',
  authRateLimiter,
  validateBody(employerLoginSchema),
  (req, res, next) => {
    void employerAuthController.login(req, res, next);
  },
);

employerAuthRouter.post(
  '/password/forgot',
  authRateLimiter,
  validateBody(employerPasswordForgotSchema),
  (req, res, next) => {
    void employerAuthController.forgotPassword(req, res, next);
  },
);

employerAuthRouter.post(
  '/password/reset',
  authRateLimiter,
  validateBody(employerPasswordResetSchema),
  (req, res, next) => {
    void employerAuthController.resetPassword(req, res, next);
  },
);

employerAuthRouter.post(
  '/password/set',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  authRateLimiter,
  validateBody(employerSetPasswordSchema),
  (req, res, next) => {
    void employerAuthController.setPassword(req, res, next);
  },
);

employerAuthRouter.post(
  '/login/phone-status',
  authRateLimiter,
  validateBody(employerPhoneStatusSchema),
  (req, res, next) => {
    void employerAuthController.phoneStatus(req, res, next);
  },
);

employerAuthRouter.post(
  '/login/otp/send',
  authRateLimiter,
  validateBody(employerLoginOtpSendSchema),
  (req, res, next) => {
    void employerAuthController.sendLoginOtp(req, res, next);
  },
);

employerAuthRouter.post(
  '/login/otp/verify',
  authRateLimiter,
  validateBody(employerLoginOtpVerifySchema),
  (req, res, next) => {
    void employerAuthController.verifyLoginOtp(req, res, next);
  },
);

employerAuthRouter.post(
  '/team/accept',
  authRateLimiter,
  validateBody(employerTeamAcceptSchema),
  (req, res, next) => {
    void employerTeamController.accept(req, res, next);
  },
);

employerAuthRouter.post(
  '/logout',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  (req, res, next) => {
    void employerAuthController.logout(req, res, next);
  },
);

employerAuthRouter.get(
  '/me',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  (req, res, next) => {
    void employerAuthController.me(req, res, next);
  },
);

employerAuthRouter.post(
  '/otp/send',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  authRateLimiter,
  validateBody(employerOtpSendSchema),
  (req, res, next) => {
    void employerAuthController.sendOtp(req, res, next);
  },
);

employerAuthRouter.post(
  '/otp/verify',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  authRateLimiter,
  validateBody(employerOtpVerifySchema),
  (req, res, next) => {
    void employerAuthController.verifyOtp(req, res, next);
  },
);

employerAuthRouter.get(
  '/sessions',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  (req, res, next) => {
    void employerAuthController.listSessions(req, res, next);
  },
);

employerAuthRouter.post(
  '/sessions/revoke-others',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  (req, res, next) => {
    void employerAuthController.revokeOtherSessions(req, res, next);
  },
);

employerAuthRouter.delete(
  '/sessions/:id',
  authenticate,
  requireRole('employer'),
  requireEmployer,
  validateObjectIdParam('id'),
  (req, res, next) => {
    void employerAuthController.revokeSession(req, res, next);
  },
);

export default employerAuthRouter;
