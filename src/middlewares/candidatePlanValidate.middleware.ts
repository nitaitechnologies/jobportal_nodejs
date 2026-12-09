import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { parseRequestSchema } from '../utils/validation';
import { candidatePlanCheckoutSchema } from '../validators/candidatePlan.validator';

function validateWithSchema<T>(
  schema: ZodSchema<T>,
  payload: unknown,
  next: NextFunction,
  root: 'body' | 'query' | 'params' = 'body',
): T | null {
  return parseRequestSchema(schema, payload, next, root);
}

export function validateCandidatePlanCheckout(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const data = validateWithSchema(candidatePlanCheckoutSchema, req.body, next, 'body');
  if (!data) return;
  (req as Request & { validatedBody?: unknown }).validatedBody = data;
  next();
}
