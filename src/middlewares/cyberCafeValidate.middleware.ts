import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { parseRequestSchema } from '../utils/validation';
import {
  cyberCafeCreateSchema,
  cyberCafeIdParamsSchema,
  cyberCafeUpdateSchema,
  partnerClickSchema,
} from '../validators/cyberCafe.validator';

function validateWithSchema<T>(
  schema: ZodSchema<T>,
  payload: unknown,
  next: NextFunction,
  root: 'body' | 'query' | 'params' = 'body',
): T | null {
  return parseRequestSchema(schema, payload, next, root);
}

export function validateCyberCafeCreate(req: Request, _res: Response, next: NextFunction): void {
  const data = validateWithSchema(cyberCafeCreateSchema, req.body, next, 'body');
  if (!data) return;
  (req as Request & { validatedBody?: unknown }).validatedBody = data;
  next();
}

export function validateCyberCafeUpdate(req: Request, _res: Response, next: NextFunction): void {
  const data = validateWithSchema(cyberCafeUpdateSchema, req.body, next, 'body');
  if (!data) return;
  (req as Request & { validatedBody?: unknown }).validatedBody = data;
  next();
}

export function validateCyberCafeId(req: Request, _res: Response, next: NextFunction): void {
  const data = validateWithSchema(cyberCafeIdParamsSchema, req.params, next, 'params');
  if (!data) return;
  (req as Request & { validatedParams?: unknown }).validatedParams = data;
  next();
}

export function validatePartnerClick(req: Request, _res: Response, next: NextFunction): void {
  const data = validateWithSchema(partnerClickSchema, req.body, next, 'body');
  if (!data) return;
  (req as Request & { validatedBody?: unknown }).validatedBody = data;
  next();
}
