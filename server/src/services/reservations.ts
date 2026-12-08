import crypto from 'node:crypto';
import { pool } from '../database/pool.js';
import { HttpError } from '../errors.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no look-alike characters
function generateCode(): string {
  let s = '';
  for (const b of crypto.randomBytes(8)) s += ALPHABET[b % ALPHABET.length];
  return `TKT-${s.slice(0, 4)}-${s.slice(4)}`;
}

const SELECT_DETAILS = `
  SELECT r.id, r.confirmation_code, r.status, r.created_at,
         e.id AS event_id, e.title AS event_title, e.venue, e.location, e.starts_at,
         s.seat_label, u.display_name AS user_name
  FROM reservations r
  JOIN events e ON e.id = r.event_id
  JOIN seats s ON s.id = r.seat_id
  JOIN demo_users u ON u.id = r.user_id`;

export async function reserveSeat(userId: number, eventId: number, seatId: number) {
  // Retry only on the (astronomically unlikely) confirmation-code collision.
  for (let attempt = 0; attempt < 3; attempt++) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const seat = await client.query('SELECT id FROM seats WHERE id = $1 AND event_id = $2', [seatId, eventId]);
      if (seat.rowCount === 0) throw new HttpError(404, 'seat_not_found', 'That seat does not exist for this event.');

      // The UNIQUE (event_id, seat_id) constraint is the final authority. If a concurrent
      // transaction inserted the same seat, this INSERT waits for it, then fails with 23505.
      const ins = await client.query(
        `INSERT INTO reservations (event_id, seat_id, user_id, confirmation_code, status)
         VALUES ($1, $2, $3, $4, 'CONFIRMED') RETURNING id`,
        [eventId, seatId, userId, generateCode()],
      );
      const { rows } = await client.query(`${SELECT_DETAILS} WHERE r.id = $1`, [ins.rows[0].id]);
      await client.query('COMMIT');
      return rows[0];
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      if (err?.code === '23505') {
        if (err.constraint === 'reservations_event_seat_key') {
          throw new HttpError(409, 'seat_unavailable', 'Sorry, that seat has just been reserved by someone else.');
        }
        if (err.constraint === 'reservations_confirmation_code_key') continue;
      }
      throw err;
    } finally {
      client.release();
    }
  }
  throw new HttpError(500, 'code_generation_failed', 'Could not generate a confirmation code. Please retry.');
}

export async function listUserReservations(userId: number) {
  const { rows } = await pool.query(
    `${SELECT_DETAILS} WHERE r.user_id = $1 ORDER BY r.created_at DESC, r.id DESC`,
    [userId],
  );
  return rows;
}
