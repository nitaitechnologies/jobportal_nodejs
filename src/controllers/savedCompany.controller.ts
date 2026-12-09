import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../constants';
import { savedCompanyService } from '../services/savedCompany.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import type { SavedCompanyListQuery } from '../validators/savedCompany.validator';

type RequestWithValidatedQuery = Request & {
  validatedQuery?: SavedCompanyListQuery;
};

function requireCandidateContext(req: Request) {
  if (!req.candidate) {
    throw new AppError('Candidate access required', HTTP_STATUS.FORBIDDEN);
  }
  return req.candidate;
}

export class SavedCompanyController {
  async save(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = typeof req.params.companyId === 'string' ? req.params.companyId : '';
      const data = await savedCompanyService.save(requireCandidateContext(req), companyId);
      const message = data.alreadySaved ? 'Company already saved' : 'Company saved successfully';
      const status = data.alreadySaved ? HTTP_STATUS.OK : HTTP_STATUS.CREATED;
      sendSuccess(res, data, message, status);
    } catch (error) {
      next(error);
    }
  }

  async unsave(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = typeof req.params.companyId === 'string' ? req.params.companyId : '';
      const data = await savedCompanyService.unsave(requireCandidateContext(req), companyId);
      sendSuccess(res, data, 'Company removed from saved companies');
    } catch (error) {
      next(error);
    }
  }

  async toggle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = typeof req.params.companyId === 'string' ? req.params.companyId : '';
      const data = await savedCompanyService.toggle(requireCandidateContext(req), companyId);
      const message = data.saved
        ? 'Company saved successfully'
        : 'Company removed from saved companies';
      sendSuccess(res, data, message);
    } catch (error) {
      next(error);
    }
  }

  async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = typeof req.params.companyId === 'string' ? req.params.companyId : '';
      const data = await savedCompanyService.getStatus(requireCandidateContext(req), companyId);
      sendSuccess(res, data, 'Saved company status fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as RequestWithValidatedQuery).validatedQuery as SavedCompanyListQuery;
      const data = await savedCompanyService.list(requireCandidateContext(req), query);
      sendSuccess(res, data, 'Saved companies fetched successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const savedCompanyController = new SavedCompanyController();
