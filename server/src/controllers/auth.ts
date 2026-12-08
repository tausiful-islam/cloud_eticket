import type { Request, Response } from 'express';
import { pool } from '../database/pool.js';
import { config } from '../config.js';
import { HttpError } from '../errors.js';
import { toId } from '../validate.js';
import { COOKIE_MAX_AGE_MS, COOKIE_NAME, signToken } from '../services/tokens.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: config.cookieSecure,
  sameSite: 'lax' as const,
  path: '/',
});

export async function listDemoUsers(_req: Request, res: Response) {
  const { rows } = await pool.query('SELECT id, display_name FROM demo_users ORDER BY id');
  res.json({ users: rows.map((r) => ({ id: r.id, displayName: r.display_name })) });
}

// DEMO ONLY: no password or identity verification. Selects one of the seeded users.
export async function demoSignIn(req: Request, res: Response) {
  const userId = toId(req.body?.userId, 'userId');
  const { rows } = await pool.query('SELECT id, display_name FROM demo_users WHERE id = $1', [userId]);
  if (rows.length === 0) throw new HttpError(404, 'user_not_found', 'That demo user does not exist.');
  res.cookie(COOKIE_NAME, signToken(rows[0].id), { ...cookieOptions(), maxAge: COOKIE_MAX_AGE_MS });
  res.json({ user: { id: rows[0].id, displayName: rows[0].display_name } });
}

export async function currentUser(req: Request, res: Response) {
  const { rows } = await pool.query('SELECT id, display_name FROM demo_users WHERE id = $1', [req.userId]);
  if (rows.length === 0) throw new HttpError(401, 'unauthenticated', 'Please sign in to continue.');
  res.json({ user: { id: rows[0].id, displayName: rows[0].display_name } });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ ok: true });
}
