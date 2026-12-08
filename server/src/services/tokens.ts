import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const COOKIE_NAME = 'ticket_session';
const TTL_SECONDS = 2 * 60 * 60; // short-lived: 2 hours
export const COOKIE_MAX_AGE_MS = TTL_SECONDS * 1000;

// Stateless: tokens are verified with the shared JWT_SECRET, so any instance can do it.
export function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { algorithm: 'HS256', expiresIn: TTL_SECONDS });
}

export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    const id = Number(typeof payload === 'object' ? payload.sub : NaN);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}
