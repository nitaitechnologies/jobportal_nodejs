import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { HTTP_STATUS } from '../constants';
import { AppError } from '../utils/AppError';
import {
  masterCreateSchema,
  masterIdParamSchema,
  masterListQuerySchema,
  masterMergeSchema,
  masterResolveSchema,
  masterUpdateSchema,
} from '../validators/master.validator';

function validateWithSchema<T>(
  schema: ZodSchema<T>,
  payload: unknown,
  next: NextFunction,
  root: 'body' | 'query' | 'params',
): T | null {
  const result = schema.safeParse(payload);
  if (!result.success) {
    next(
      new AppError(
        'Validation failed',
        HTTP_STATUS.BAD_REQUEST,
        result.error.issues.map((issue) => ({
          path: issue.path.join('.') || root,
          message: issue.message,
        })),
      ),
    );
    return null;
  }
  return result.data;
}

function makeQueryValidator(schema: ZodSchema<unknown>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const data = validateWithSchema(schema, req.query, next, 'query');
    if (data) {
      (req as Request & { validatedQuery?: unknown }).validatedQuery = data;
      next();
    }
  };
}

function makeBodyValidator(schema: ZodSchema<unknown>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const data = validateWithSchema(schema, req.body, next, 'body');
    if (data) {
      req.body = data;
      next();
    }
  };
}

function makeParamValidator(schema: ZodSchema<{ id: string }>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const data = validateWithSchema(schema, req.params, next, 'params');
    if (data) {
      req.params.id = data.id;
      next();
    }
  };
}

export const validateMasterListQuery = makeQueryValidator(masterListQuerySchema);
export const validateMasterResolve = makeBodyValidator(masterResolveSchema);
export const validateMasterCreate = makeBodyValidator(masterCreateSchema);
export const validateMasterUpdate = makeBodyValidator(masterUpdateSchema);
export const validateMasterMerge = makeBodyValidator(masterMergeSchema);
export const validateMasterIdParam = makeParamValidator(masterIdParamSchema);
