import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { parseRequestSchema } from '../utils/validation';
import {
  sarkariFormLeadCreateSchema,
  sarkariFormLeadListQuerySchema,
} from '../validators/sarkariFormLead.validator';

function validateWithSchema<T>(
  schema: ZodSchema<T>,
  payload: unknown,
  next: NextFunction,
  root: 'body' | 'query' | 'params' = 'body',
): T | null {
  return parseRequestSchema(schema, payload, next, root);
}

export function validateSarkariFormLeadCreate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const data = validateWithSchema(sarkariFormLeadCreateSchema, req.body, next, 'body');
  if (!data) return;
  (req as Request & { validatedBody?: unknown }).validatedBody = data;
  next();
}

export function validateSarkariFormLeadListQuery(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const data = validateWithSchema(sarkariFormLeadListQuerySchema, req.query, next, 'query');
  if (!data) return;
  (req as Request & { validatedQuery?: unknown }).validatedQuery = data;
  next();
}
