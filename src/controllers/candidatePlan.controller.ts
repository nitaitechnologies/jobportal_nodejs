import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../constants';
import { candidatePlanService } from '../services/candidatePlan.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import type { CandidatePlanCheckoutInput } from '../validators/candidatePlan.validator';

type RequestWithValidated = Request & {
  validatedBody?: CandidatePlanCheckoutInput;
};

export class CandidatePlanController {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = candidatePlanService.listPublic();
      sendSuccess(res, data, 'Candidate plans fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  async checkout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.auth?.userId) {
        throw new AppError('Authentication required', HTTP_STATUS.UNAUTHORIZED);
      }
      const body = (req as RequestWithValidated).validatedBody as CandidatePlanCheckoutInput;
      const data = await candidatePlanService.checkout(req.auth.userId, body);
      sendSuccess(res, data, 'Checkout completed', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }
}

export const candidatePlanController = new CandidatePlanController();
