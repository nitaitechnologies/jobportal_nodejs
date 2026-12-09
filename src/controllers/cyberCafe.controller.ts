import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../constants';
import { cyberCafeService } from '../services/cyberCafe.service';
import { sendSuccess } from '../utils/apiResponse';
import type { CyberCafeCreate, CyberCafeUpdate, PartnerClick } from '../validators/cyberCafe.validator';

type RequestWithValidated = Request & {
  validatedBody?: CyberCafeCreate | CyberCafeUpdate | PartnerClick;
  validatedParams?: { id: string };
};

export class CyberCafeController {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cyberCafeService.list();
      sendSuccess(res, data, 'Cyber cafes fetched');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = (req as RequestWithValidated).validatedBody as CyberCafeCreate;
      const data = await cyberCafeService.create(body);
      sendSuccess(res, data, 'Cyber cafe added', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = (req as RequestWithValidated).validatedParams as { id: string };
      const body = (req as RequestWithValidated).validatedBody as CyberCafeUpdate;
      const data = await cyberCafeService.update(id, body);
      sendSuccess(res, data, 'Cyber cafe updated');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = (req as RequestWithValidated).validatedParams as { id: string };
      const data = await cyberCafeService.remove(id);
      sendSuccess(res, data, 'Cyber cafe removed');
    } catch (error) {
      next(error);
    }
  }

  async current(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cyberCafeService.current();
      sendSuccess(res, data, 'Current form-fill partner');
    } catch (error) {
      next(error);
    }
  }

  async click(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = (req as RequestWithValidated).validatedBody as PartnerClick;
      const data = await cyberCafeService.recordClick(body);
      sendSuccess(res, data, 'Form-fill partner assigned', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }
}

export const cyberCafeController = new CyberCafeController();
