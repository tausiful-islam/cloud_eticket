import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors.js';
import { log } from '../logger.js';

export function notFoundApi(_req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, 'not_found', 'Resource not found.'));
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'invalid_json', message: 'Request body is not valid JSON.' } });
  }
  log.error('unhandled error', { err: err?.stack ?? String(err) });
  res.status(500).json({ error: { code: 'internal_error', message: 'Something went wrong. Please try again.' } });
}
