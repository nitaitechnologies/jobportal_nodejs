import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../constants';
import { masterService } from '../services/master.service';
import { sendSuccess } from '../utils/apiResponse';
import type {
  MasterCreateInput,
  MasterListQuery,
  MasterMergeInput,
  MasterResolveInput,
  MasterUpdateInput,
} from '../validators/master.validator';

type ReqQ<T> = Request & { validatedQuery?: T };

function idParam(req: Request): string {
  return typeof req.params.id === 'string' ? req.params.id : '';
}

export class MasterController {
  async listPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as ReqQ<MasterListQuery>).validatedQuery!;
      const data = await masterService.listPublic(query);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      sendSuccess(res, data, 'Master items fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  async resolve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.resolve(req.body as MasterResolveInput);
      sendSuccess(res, data, 'Master item resolved', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }

  async listAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as ReqQ<MasterListQuery>).validatedQuery!;
      const data = await masterService.listAdmin(query);
      sendSuccess(res, data, 'Admin master items fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.getById(idParam(req));
      sendSuccess(res, data, 'Master item fetched');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.create(req.body as MasterCreateInput);
      sendSuccess(res, data, 'Master item created', HTTP_STATUS.CREATED);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.update(idParam(req), req.body as MasterUpdateInput);
      sendSuccess(res, data, 'Master item updated');
    } catch (error) {
      next(error);
    }
  }

  async archive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.archive(idParam(req));
      sendSuccess(res, data, 'Master item archived');
    } catch (error) {
      next(error);
    }
  }

  async merge(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await masterService.merge(idParam(req), req.body as MasterMergeInput);
      sendSuccess(res, data, 'Master items merged');
    } catch (error) {
      next(error);
    }
  }
}

export const masterController = new MasterController();
