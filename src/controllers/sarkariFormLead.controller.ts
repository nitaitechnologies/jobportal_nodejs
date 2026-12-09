import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../constants';
import { sarkariFormLeadService } from '../services/sarkariFormLead.service';
import { sendSuccess } from '../utils/apiResponse';
import type {
  SarkariFormLeadCreate,
  SarkariFormLeadListQuery,
} from '../validators/sarkariFormLead.validator';

type RequestWithValidated = Request & {
  validatedBody?: SarkariFormLeadCreate;
  validatedQuery?: SarkariFormLeadListQuery;
};

export class SarkariFormLeadController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = (req as RequestWithValidated).validatedBody as SarkariFormLeadCreate;
      const data = await sarkariFormLeadService.create(body);
      sendSuccess(res, data, 'Form help request submitted', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as RequestWithValidated).validatedQuery as SarkariFormLeadListQuery;
      const data = await sarkariFormLeadService.list(query);
      sendSuccess(res, data, 'Sarkari form leads fetched successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const sarkariFormLeadController = new SarkariFormLeadController();
