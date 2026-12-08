import type { NextFunction, Request, Response } from 'express';
import { COOKIE_NAME, verifyToken } from '../services/tokens.js';
import { HttpError } from '../errors.js';

declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readCookie(req.headers.cookie, COOKIE_NAME);
  const userId = token ? verifyToken(token) : null;
  if (userId === null) throw new HttpError(401, 'unauthenticated', 'Please sign in to continue.');
  req.userId = userId;
  next();
}
