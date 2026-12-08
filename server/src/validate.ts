import { HttpError } from './errors.js';

// Accepts a positive 32-bit integer (number or digit string); anything else is rejected before SQL.
export function toId(value: unknown, field: string): number {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 2_147_483_647) {
    throw new HttpError(400, 'invalid_input', `${field} must be a positive integer.`);
  }
  return n;
}
