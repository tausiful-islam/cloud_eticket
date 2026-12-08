import type { Request, Response } from 'express';
import { pool } from '../database/pool.js';
import { config } from '../config.js';

// Shallow check for the ALB target group: the process is up. It does not touch the DB, so a
// brief database blip does not mark every instance unhealthy at once.
export function health(_req: Request, res: Response) {
  res.json({ status: 'ok' });
}

// Optional deep check that also verifies the database connection.
export async function healthDb(_req: Request, res: Response) {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'down' });
  }
}

// Shows which instance served the request (useful behind the ALB).
export function instance(_req: Request, res: Response) {
  res.json({ instance: config.instanceLabel, pid: process.pid, uptimeSeconds: Math.round(process.uptime()) });
}
