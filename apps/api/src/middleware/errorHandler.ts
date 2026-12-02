import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, sendError } from '../utils/errors.js';

interface PgLikeError {
  code?: string;
  detail?: string;
  constraint?: string;
  cause?: PgLikeError;
}

function extractPgError(err: unknown): PgLikeError | null {
  if (!err || typeof err !== 'object') return null;
  const candidate = err as PgLikeError;
  if (typeof candidate.code === 'string') return candidate;
  if (candidate.cause && typeof candidate.cause.code === 'string') {
    return candidate.cause;
  }
  return null;
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed', details);
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 400, 'INVALID_JSON', 'Request body contains malformed JSON');
    return;
  }

  const pgErr = extractPgError(err);
  if (pgErr?.code) {
    if (pgErr.code === '22P02') {
      sendError(res, 400, 'INVALID_INPUT', 'Invalid identifier or input syntax');
      return;
    }
    if (pgErr.code === '23503') {
      sendError(res, 400, 'FOREIGN_KEY_VIOLATION', 'Referenced resource does not exist');
      return;
    }
    if (pgErr.code === '23505') {
      sendError(res, 409, 'DUPLICATE_RESOURCE', 'A resource with that unique value already exists');
      return;
    }
    if (pgErr.code === 'ECONNREFUSED' || pgErr.code === '57P01') {
      sendError(res, 503, 'DATABASE_UNAVAILABLE', 'Database connection is unavailable');
      return;
    }
    console.error('Database error:', err);
    sendError(res, 500, 'DATABASE_ERROR', 'An unexpected database error occurred');
    return;
  }

  console.error('Unhandled error:', err);
  sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'An unexpected internal error occurred');
}
